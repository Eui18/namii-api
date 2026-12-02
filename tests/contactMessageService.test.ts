import { test } from "node:test";
import assert from "node:assert/strict";

import { ContactMessageService } from "../src/services/contactMessageService";
import {
  ContactMessageRepository,
  CreateContactMessageData
} from "../src/repositories/contactMessageRepository";
import { ContactMessage } from "../src/models/contactMessage";
import { MockEstablishmentRepository } from "./mocks";
import { AppError } from "../src/utils/appError";

class MockContactMessageRepository implements ContactMessageRepository {
  readonly saved: ContactMessage[] = [];

  async create(data: CreateContactMessageData): Promise<ContactMessage> {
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

async function createContactService() {
  const establishmentRepository = new MockEstablishmentRepository();
  const contactRepository = new MockContactMessageRepository();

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
    establishmentRepository
  );

  return { service, contactRepository, establishment };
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

test("ContactMessageService: rechaza un mensaje demasiado corto", async () => {
  const { service, establishment } = await createContactService();

  await assert.rejects(
    () => service.send(7, establishment.id, { ...validBody, message: "Hola" }),
    (error: unknown) => error instanceof AppError && error.statusCode === 400
  );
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