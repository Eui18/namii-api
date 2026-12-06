import { test } from "node:test";
import assert from "node:assert/strict";
import type { BatchResponse, MulticastMessage } from "firebase-admin/messaging";

import {
  FcmMulticastClient,
  FcmNotificationSender
} from "../src/services/fcmNotificationSender";

// PRUEBAS UNITARIAS (cliente de Firebase simulado, sin credenciales reales)

const data = {
  establishmentId: 12,
  messageId: 45,
  customerName: "Ana",
  message: "Hola, ¿tienen pasteles para mañana?"
};

function fakeResponse(codes: Array<string | null>): BatchResponse {
  const responses = codes.map((code) =>
    code === null
      ? { success: true, messageId: "ok" }
      : { success: false, error: { code, message: "error simulado" } }
  );
  const failureCount = codes.filter((code) => code !== null).length;

  return {
    responses,
    successCount: codes.length - failureCount,
    failureCount
  } as unknown as BatchResponse;
}

test("FcmNotificationSender: sin tokens no llama a Firebase", async () => {
  let calls = 0;
  const client: FcmMulticastClient = {
    async sendEachForMulticast() {
      calls += 1;
      return fakeResponse([]);
    }
  };

  const result = await new FcmNotificationSender(() => client).sendContactMessage([], data);

  assert.equal(calls, 0);
  assert.deepEqual(result.invalidTokens, []);
});

test("FcmNotificationSender: sin Firebase configurado no lanza error", async () => {
  const result = await new FcmNotificationSender(() => null).sendContactMessage(
    ["token_cualquiera_000000001"],
    data
  );

  assert.deepEqual(result.invalidTokens, []);
});

test("FcmNotificationSender: envía un solo multicast con el payload del contrato", async () => {
  const sent: MulticastMessage[] = [];
  const client: FcmMulticastClient = {
    async sendEachForMulticast(message) {
      sent.push(message);
      return fakeResponse([null, null]);
    }
  };
  const tokens = ["token_uno_000000000001", "token_dos_000000000002"];

  await new FcmNotificationSender(() => client).sendContactMessage(tokens, data);

  assert.equal(sent.length, 1);
  assert.deepEqual(sent[0].tokens, tokens);
  assert.equal(sent[0].notification?.title, "Nuevo mensaje en tu negocio");
  assert.equal(sent[0].notification?.body, "Ana: Hola, ¿tienen pasteles para mañana?");
  assert.deepEqual(sent[0].data, {
    type: "CONTACT_MESSAGE",
    establishmentId: "12",
    messageId: "45"
  });
  assert.equal(sent[0].android?.priority, "high");
  assert.equal(sent[0].android?.notification?.channelId, "contact_messages");
});

test("FcmNotificationSender: devuelve solo los tokens inválidos o no registrados", async () => {
  const tokens = [
    "token_bueno_00000000001",
    "token_no_registrado_002",
    "token_invalido_00000003",
    "token_error_temporal_04"
  ];
  const client: FcmMulticastClient = {
    async sendEachForMulticast() {
      return fakeResponse([
        null,
        "messaging/registration-token-not-registered",
        "messaging/invalid-registration-token",
        "messaging/server-unavailable"
      ]);
    }
  };

  const result = await new FcmNotificationSender(() => client).sendContactMessage(tokens, data);

  assert.deepEqual(result.invalidTokens, [tokens[1], tokens[2]]);
});

test("FcmNotificationSender: si Firebase lanza un error no lo propaga", async () => {
  const client: FcmMulticastClient = {
    async sendEachForMulticast() {
      throw new Error("Firebase caído");
    }
  };

  const result = await new FcmNotificationSender(() => client).sendContactMessage(
    ["token_uno_000000000001"],
    data
  );

  assert.deepEqual(result.invalidTokens, []);
});