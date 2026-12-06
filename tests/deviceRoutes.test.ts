import { test } from "node:test";
import assert from "node:assert/strict";
import express from "express";

import { createDeviceController } from "../src/controllers/deviceController";
import { errorHandler } from "../src/middlewares/errorHandler";
import { createDeviceRoutes } from "../src/routes/deviceRoutes";
import { DeviceTokenService } from "../src/services/deviceTokenService";
import { generateToken } from "../src/utils/token";
import { withServer } from "./helpers";
import { MockDeviceTokenRepository } from "./mocks";

// PRUEBAS UNITARIAS DE RUTAS (repositorio simulado, sin MySQL)

function createTestApp(repo: MockDeviceTokenRepository) {
  const app = express();
  app.use(express.json({ limit: "50kb" }));

  const service = new DeviceTokenService(repo);
  const controller = createDeviceController(service);

  app.use("/api/devices", createDeviceRoutes(controller));
  app.use(errorHandler);

  return app;
}

const VALID_TOKEN = "fcm_valid_device_token_123456";

function sendJson(
  baseUrl: string,
  method: "PUT" | "DELETE",
  body: unknown,
  authorization?: string
) {
  const headers: Record<string, string> = {
    "Content-Type": "application/json"
  };
  if (authorization) {
    headers.Authorization = authorization;
  }
  return fetch(baseUrl + "/api/devices/token", {
    method,
    headers,
    body: JSON.stringify(body)
  });
}

test("PUT /api/devices/token: VENDEDOR registra dispositivo y responde 200", async () => {
  const repo = new MockDeviceTokenRepository();

  await withServer(createTestApp(repo), async (baseUrl) => {
    const jwt = generateToken(1, "VENDEDOR");
    const res = await sendJson(
      baseUrl,
      "PUT",
      { token: VALID_TOKEN, platform: "ANDROID" },
      "Bearer " + jwt
    );

    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), {
      message: "Dispositivo registrado correctamente"
    });
    assert.deepEqual(await repo.findTokensByUserId(1), [VALID_TOKEN]);
  });
});

test("PUT /api/devices/token: sin JWT responde 401", async () => {
  const repo = new MockDeviceTokenRepository();

  await withServer(createTestApp(repo), async (baseUrl) => {
    const res = await sendJson(baseUrl, "PUT", { token: VALID_TOKEN });
    assert.equal(res.status, 401);
  });
});

test("PUT /api/devices/token: JWT inválido responde 401", async () => {
  const repo = new MockDeviceTokenRepository();

  await withServer(createTestApp(repo), async (baseUrl) => {
    const res = await sendJson(
      baseUrl,
      "PUT",
      { token: VALID_TOKEN },
      "Bearer esto.no.es.un.jwt"
    );

    assert.equal(res.status, 401);
    assert.deepEqual(await repo.findTokensByUserId(1), []);
  });
});

test("PUT /api/devices/token: JWT de CLIENTE responde 403", async () => {
  const repo = new MockDeviceTokenRepository();

  await withServer(createTestApp(repo), async (baseUrl) => {
    const jwt = generateToken(2, "CLIENTE");
    const res = await sendJson(
      baseUrl,
      "PUT",
      { token: VALID_TOKEN },
      "Bearer " + jwt
    );

    assert.equal(res.status, 403);
    assert.deepEqual(await repo.findTokensByUserId(2), []);
  });
});

test("PUT /api/devices/token: cuerpo inválido responde 400", async () => {
  const repo = new MockDeviceTokenRepository();

  await withServer(createTestApp(repo), async (baseUrl) => {
    const jwt = generateToken(1, "VENDEDOR");
    const res = await sendJson(
      baseUrl,
      "PUT",
      { token: "corto" },
      "Bearer " + jwt
    );

    assert.equal(res.status, 400);
  });
});

test("PUT /api/devices/token: token con espacios al inicio responde 400 y no se guarda", async () => {
  const repo = new MockDeviceTokenRepository();

  await withServer(createTestApp(repo), async (baseUrl) => {
    const jwt = generateToken(1, "VENDEDOR");
    const res = await sendJson(
      baseUrl,
      "PUT",
      { token: " " + VALID_TOKEN },
      "Bearer " + jwt
    );

    assert.equal(res.status, 400);
    assert.deepEqual(await repo.findTokensByUserId(1), []);
  });
});

test("DELETE /api/devices/token: acepta cuerpo JSON, responde 200 y elimina el token", async () => {
  const repo = new MockDeviceTokenRepository();
  await repo.upsert(1, VALID_TOKEN, "ANDROID");

  await withServer(createTestApp(repo), async (baseUrl) => {
    const jwt = generateToken(1, "VENDEDOR");
    const res = await sendJson(
      baseUrl,
      "DELETE",
      { token: VALID_TOKEN },
      "Bearer " + jwt
    );

    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), {
      message: "Dispositivo desvinculado correctamente"
    });
    assert.deepEqual(await repo.findTokensByUserId(1), []);
  });
});

test("DELETE /api/devices/token: sin JWT responde 401", async () => {
  const repo = new MockDeviceTokenRepository();
  await repo.upsert(1, VALID_TOKEN, "ANDROID");

  await withServer(createTestApp(repo), async (baseUrl) => {
    const res = await sendJson(baseUrl, "DELETE", { token: VALID_TOKEN });

    assert.equal(res.status, 401);
    assert.deepEqual(await repo.findTokensByUserId(1), [VALID_TOKEN]);
  });
});

test("DELETE /api/devices/token: JWT inválido responde 401", async () => {
  const repo = new MockDeviceTokenRepository();
  await repo.upsert(1, VALID_TOKEN, "ANDROID");

  await withServer(createTestApp(repo), async (baseUrl) => {
    const res = await sendJson(
      baseUrl,
      "DELETE",
      { token: VALID_TOKEN },
      "Bearer esto.no.es.un.jwt"
    );

    assert.equal(res.status, 401);
    assert.deepEqual(await repo.findTokensByUserId(1), [VALID_TOKEN]);
  });
});

test("DELETE /api/devices/token: JWT de CLIENTE responde 403 y no borra nada", async () => {
  const repo = new MockDeviceTokenRepository();
  await repo.upsert(2, VALID_TOKEN, "ANDROID");

  await withServer(createTestApp(repo), async (baseUrl) => {
    const jwt = generateToken(2, "CLIENTE");
    const res = await sendJson(
      baseUrl,
      "DELETE",
      { token: VALID_TOKEN },
      "Bearer " + jwt
    );

    assert.equal(res.status, 403);
    assert.deepEqual(await repo.findTokensByUserId(2), [VALID_TOKEN]);
  });
});