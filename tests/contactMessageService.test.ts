import { test } from "node:test";
import assert from "node:assert/strict";
import express from "express";

import { ContactMessageService } from "../src/services/contactMessageService";
import {
  ContactMessageRepository,
  CreateContactMessageData
} from "../src/repositories/contactMessageRepository";
import { ContactMessage } from "../src/models/contactMessage";
import { createContactMessageController } from "../src/controllers/contactMessageController";
import { authenticate, requireRole } from "../src/middlewares/authMiddleware";
import { errorHandler } from "../src/middlewares/errorHandler";
import { AppError } from "../src/utils/appError";
import { generateToken } from "../src/utils/token";
import { withServer } from "./helpers";
import {
  MockDeviceTokenRepository,
  MockEstablishmentRepository,
  MockNotificationSender
} from "./mocks";

class MockContactMessageRepository implements ContactMessageRepository {
  readonly saved: ContactMessage[] = [];
  errorToThrow: Error | null = null;

  async create(data: CreateContactMessageData): Promise<ContactMessage> {
    if (this.errorToThrow !== null) {
      throw this.errorToThrow;
    }

    const message: ContactMessage = {
      id: this.saved.length + 1,
      ...data,
      createdAt: new Date()
    };

    this.saved.push(message);
    return message;
  }

  async findByEstablishmentId(
    establishmentId: number,
    limit: number,
    offset: number
  ): Promise<ContactMessage[]> {
    return this.saved
      .filter((message) => message.establishmentId === establishmentId)
      .slice(offset, offset + limit);
  }

  async countByEstablishmentId(
    establishmentId: number
  ): Promise<number> {
    return this.saved.filter(
      (message) => message.establishmentId === establishmentId
    ).length;
  }
}

async function flushAsyncNotifications(): Promise<void> {
  await new Promise<void>(function (resolve) {
    setImmediate(resolve);
  });
}

async function createContactService() {
  const establishmentRepository = new MockEstablishmentRepository();
  const contactRepository = new MockContactMessageRepository();
  const deviceTokenRepository = new MockDeviceTokenRepository();
  const notificationSender = new MockNotificationSender();

  const establishment = await establishmentRepository.create({
    ownerId: 1,
    name: "Café de prueba",
    category: "CAFETERIAS",
    description: null,
    phone: "9611234567",
    address: "Centro",
    latitude: 16.75,
    longitude: -93.11,
    coverPhotoUrl: null
  });

  const service = new ContactMessageService(
    contactRepository,
    establishmentRepository,
    deviceTokenRepository,
    notificationSender
  );

  return {
    service,
    contactRepository,
    deviceTokenRepository,
    notificationSender,
    establishment
  };
}

const validBody = {
  name: "Violeta",
  email: "Violeta@Correo.com",
  message: "Hola, ¿tienen servicio a domicilio?"
};

test("ContactMessageService: guarda un mensaje válido y normaliza el correo", async () => {
  const { service, contactRepository, establishment } = await createContactService();

  const saved = await service.send(7, establishment.id, validBody);

  assert.equal(saved.id, 1);
  assert.equal(saved.userId, 7);
  assert.equal(contactRepository.saved[0].email, "violeta@correo.com");
});

test("ContactMessageService: rechaza un mensaje demasiado corto y no notifica", async () => {
  const { service, notificationSender, establishment } = await createContactService();

  await assert.rejects(
    () => service.send(7, establishment.id, { ...validBody, message: "Hola" }),
    (error: unknown) => error instanceof AppError && error.statusCode === 400
  );

  await flushAsyncNotifications();
  assert.equal(notificationSender.calls.length, 0);
});

test("ContactMessageService: rechaza un correo inválido", async () => {
  const { service, establishment } = await createContactService();

  await assert.rejects(
    () => service.send(7, establishment.id, { ...validBody, email: "no-es-correo" }),
    (error: unknown) => error instanceof AppError && error.statusCode === 400
  );
});

test("ContactMessageService: rechaza un cuerpo vacío", async () => {
  const { service, establishment } = await createContactService();

  await assert.rejects(
    () => service.send(7, establishment.id, undefined),
    (error: unknown) => error instanceof AppError && error.statusCode === 400
  );
});

test("ContactMessageService: responde 404 si el establecimiento no existe", async () => {
  const { service } = await createContactService();

  await assert.rejects(
    () => service.send(7, 999, validBody),
    (error: unknown) => error instanceof AppError && error.statusCode === 404
  );
});

test("ContactMessageService: notifica solo a los tokens del dueño del establecimiento", async () => {
  const { service, deviceTokenRepository, notificationSender, establishment } =
    await createContactService();

  const ownerToken = "token_dueno_establecimiento_01";
  const otherSellerToken = "token_otro_vendedor_00000002";

  await deviceTokenRepository.upsert(establishment.ownerId, ownerToken, "ANDROID");
  await deviceTokenRepository.upsert(99, otherSellerToken, "ANDROID");

  const saved = await service.send(7, establishment.id, validBody);
  await flushAsyncNotifications();

  assert.equal(notificationSender.calls.length, 1);
  assert.deepEqual(notificationSender.calls[0].tokens, [ownerToken]);
  assert.deepEqual(notificationSender.calls[0].data, {
    establishmentId: establishment.id,
    messageId: saved.id,
    customerName: "Violeta",
    message: validBody.message
  });
});

test("ContactMessageService: sin dispositivos registrados no llama al sender", async () => {
  const { service, notificationSender, establishment } = await createContactService();

  const saved = await service.send(7, establishment.id, validBody);
  await flushAsyncNotifications();

  assert.equal(saved.id, 1);
  assert.equal(notificationSender.calls.length, 0);
});

test("ContactMessageService: si Firebase falla, el mensaje sigue guardado y no propaga error", async () => {
  const { service, deviceTokenRepository, notificationSender, establishment } =
    await createContactService();

  await deviceTokenRepository.upsert(
    establishment.ownerId,
    "token_dueno_establecimiento_01",
    "ANDROID"
  );
  notificationSender.errorToThrow = new Error("FCM no disponible");

  const saved = await service.send(7, establishment.id, validBody);
  await flushAsyncNotifications();

  assert.equal(saved.id, 1);
  assert.equal(notificationSender.calls.length, 1);
});

test("ContactMessageService: elimina los tokens inválidos devueltos por el sender", async () => {
  const { service, deviceTokenRepository, notificationSender, establishment } =
    await createContactService();

  const validToken = "token_valido_vendedor_000001";
  const invalidToken = "token_invalido_vendedor_0002";

  await deviceTokenRepository.upsert(establishment.ownerId, validToken, "ANDROID");
  await deviceTokenRepository.upsert(establishment.ownerId, invalidToken, "ANDROID");
  notificationSender.invalidTokensToReturn = [invalidToken];

  await service.send(7, establishment.id, validBody);
  await flushAsyncNotifications();

  assert.deepEqual(
    await deviceTokenRepository.findTokensByUserId(establishment.ownerId),
    [validToken]
  );
});

test("ContactMessageService: si falla el guardado en base de datos, no envía notificación", async () => {
  const {
    service,
    contactRepository,
    deviceTokenRepository,
    notificationSender,
    establishment
  } = await createContactService();

  await deviceTokenRepository.upsert(
    establishment.ownerId,
    "token_valido_vendedor_000001",
    "ANDROID"
  );
  contactRepository.errorToThrow = new Error("Fallo de MySQL");

  await assert.rejects(
    () => service.send(7, establishment.id, validBody),
    (error: unknown) => error instanceof Error && error.message === "Fallo de MySQL"
  );

  await flushAsyncNotifications();
  assert.equal(notificationSender.calls.length, 0);
});

test("POST /api/establishments/:id/contact-messages: conserva HTTP 201 y DTO incluso si FCM falla", async () => {
  const { service, deviceTokenRepository, notificationSender, establishment } =
    await createContactService();

  await deviceTokenRepository.upsert(
    establishment.ownerId,
    "token_valido_vendedor_000001",
    "ANDROID"
  );
  notificationSender.errorToThrow = new Error("Fallo de Firebase");

  const app = express();
  app.use(express.json({ limit: "50kb" }));
  const controller = createContactMessageController(service);
  app.post(
    "/api/establishments/:id/contact-messages",
    authenticate,
    requireRole("CLIENTE"),
    controller.create
  );
  app.use(errorHandler);

  await withServer(app, async (baseUrl) => {
    const token = generateToken(7, "CLIENTE");
    const res = await fetch(
      baseUrl + "/api/establishments/" + establishment.id + "/contact-messages",
      {
        method: "POST",
        headers: {
          Authorization: "Bearer " + token,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(validBody)
      }
    );

    assert.equal(res.status, 201);
    const body = (await res.json()) as Record<string, unknown>;
    assert.equal(body.message, "Mensaje enviado correctamente");
    assert.equal(body.id, 1);
    assert.equal(body.establishmentId, establishment.id);
    assert.equal(typeof body.createdAt, "string");
  });

  await flushAsyncNotifications();
  assert.equal(notificationSender.calls.length, 1);
});