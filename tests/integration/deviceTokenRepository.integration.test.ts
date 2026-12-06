import { test } from "node:test";
import assert from "node:assert/strict";
import mysql from "mysql2/promise";

import { DeviceTokenRepositoryImpl } from "../../src/repositories/deviceTokenRepositoryImpl";

// PRUEBAS DE INTEGRACIÓN (MySQL real)
// Variables requeridas:
//   INTEGRATION_DB_HOST, INTEGRATION_DB_USER, INTEGRATION_DB_PASSWORD,
//   INTEGRATION_DB_NAME, INTEGRATION_USER_ID (id de un usuario existente)
// Opcional: INTEGRATION_DB_PORT (por defecto 3306)

const userId = Number(process.env.INTEGRATION_USER_ID);
const configured =
  Boolean(process.env.INTEGRATION_DB_HOST) &&
  Boolean(process.env.INTEGRATION_DB_USER) &&
  Boolean(process.env.INTEGRATION_DB_NAME) &&
  Number.isInteger(userId) &&
  userId > 0;

const skip = configured
  ? false
  : "Define INTEGRATION_DB_* e INTEGRATION_USER_ID para correr las pruebas de integración";

const TOKEN_PREFIX = "itest_device_token_";

function makeToken(n: number): string {
  return TOKEN_PREFIX + String(n).padStart(6, "0");
}

function createPool() {
  return mysql.createPool({
    host: process.env.INTEGRATION_DB_HOST,
    port: Number(process.env.INTEGRATION_DB_PORT ?? 3306),
    user: process.env.INTEGRATION_DB_USER,
    password: process.env.INTEGRATION_DB_PASSWORD,
    database: process.env.INTEGRATION_DB_NAME,
    connectionLimit: 30
  });
}

async function cleanup(pool: mysql.Pool) {
  await pool.execute("DELETE FROM device_tokens WHERE token LIKE ?", [
    TOKEN_PREFIX + "%"
  ]);
}

test("MySQL: 20 registros concurrentes del mismo vendedor nunca superan 5 dispositivos", { skip }, async () => {
  const pool = createPool();
  const repo = new DeviceTokenRepositoryImpl(pool);

  try {
    await cleanup(pool);

    await Promise.all(
      Array.from({ length: 20 }, (_, i) =>
        repo.upsert(userId, makeToken(i + 1), "ANDROID")
      )
    );

    const stored = await repo.findTokensByUserId(userId);
    assert.equal(stored.length, 5);
  } finally {
    await cleanup(pool);
    await pool.end();
  }
});

test("MySQL: registros secuenciales conservan los 5 más recientes", { skip }, async () => {
  const pool = createPool();
  const repo = new DeviceTokenRepositoryImpl(pool);

  try {
    await cleanup(pool);

    for (let i = 1; i <= 7; i++) {
      await repo.upsert(userId, makeToken(i), "ANDROID");
    }

    const stored = await repo.findTokensByUserId(userId);
    assert.equal(stored.length, 5);
    assert.equal(stored[0], makeToken(7));
    assert.equal(stored.includes(makeToken(1)), false);
    assert.equal(stored.includes(makeToken(2)), false);
  } finally {
    await cleanup(pool);
    await pool.end();
  }
});

test("MySQL: el mismo token repetido no se duplica", { skip }, async () => {
  const pool = createPool();
  const repo = new DeviceTokenRepositoryImpl(pool);

  try {
    await cleanup(pool);

    await Promise.all(
      Array.from({ length: 10 }, () =>
        repo.upsert(userId, makeToken(1), "ANDROID")
      )
    );

    assert.deepEqual(await repo.findTokensByUserId(userId), [makeToken(1)]);
  } finally {
    await cleanup(pool);
    await pool.end();
  }
});

test("MySQL: usuario inexistente responde 404 y no guarda nada", { skip }, async () => {
  const pool = createPool();
  const repo = new DeviceTokenRepositoryImpl(pool);

  try {
    await cleanup(pool);

    await assert.rejects(
      () => repo.upsert(2147483000, makeToken(1), "ANDROID"),
      (err: unknown) =>
        typeof err === "object" &&
        err !== null &&
        (err as { statusCode?: number }).statusCode === 404
    );
  } finally {
    await cleanup(pool);
    await pool.end();
  }
});