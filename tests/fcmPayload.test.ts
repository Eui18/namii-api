import { test } from "node:test";
import assert from "node:assert/strict";

import {
  buildContactMessagePayload,
  formatNotificationBody
} from "../src/services/fcmNotificationSender";

test("buildContactMessagePayload: produce la estructura exacta del contrato", () => {
  const payload = buildContactMessagePayload({
    establishmentId: 12,
    messageId: 45,
    customerName: "Ana López",
    message: "Hola, ¿tienen pasteles para mañana?"
  });

  assert.deepEqual(payload, {
    notification: {
      title: "Nuevo mensaje en tu negocio",
      body: "Ana López: Hola, ¿tienen pasteles para mañana?"
    },
    data: {
      type: "CONTACT_MESSAGE",
      establishmentId: "12",
      messageId: "45"
    },
    android: {
      priority: "high",
      notification: {
        channelId: "contact_messages"
      }
    }
  });
});

test("buildContactMessagePayload: todos los valores de data son cadenas y no incluye correo", () => {
  const payload = buildContactMessagePayload({
    establishmentId: 3,
    messageId: 99,
    customerName: "Luis",
    message: "Mensaje de prueba"
  });

  for (const value of Object.values(payload.data)) {
    assert.equal(typeof value, "string");
  }
  assert.equal("email" in payload.data, false);
});

test("formatNotificationBody: exactamente 100 puntos de código Unicode no se trunca", () => {
  const name = "Ana";
  const prefix = name + ": ";
  const message = "a".repeat(100 - Array.from(prefix).length);
  const body = formatNotificationBody(name, message);

  assert.equal(Array.from(body).length, 100);
  assert.equal(body.endsWith("…"), false);
});

test("formatNotificationBody: 101 puntos de código Unicode se trunca a 99 más '…'", () => {
  const name = "Ana";
  const prefix = name + ": ";
  const message = "a".repeat(101 - Array.from(prefix).length);
  const body = formatNotificationBody(name, message);

  assert.equal(Array.from(body).length, 100);
  assert.equal(body.endsWith("…"), true);
});

test("formatNotificationBody: no corta emojis ni caracteres Unicode en el punto de corte", () => {
  const name = "Ana";
  const prefix = name + ": ";
  const filler = "a".repeat(98 - Array.from(prefix).length);
  const message = filler + "🍰🌮!";
  const body = formatNotificationBody(name, message);

  const codePoints = Array.from(body);
  assert.equal(codePoints.length, 100);
  assert.equal(codePoints[98], "🍰");
  assert.equal(codePoints[99], "…");
  assert.equal(body.includes("\uFFFD"), false);
});