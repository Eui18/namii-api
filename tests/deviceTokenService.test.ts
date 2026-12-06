import { test } from "node:test";
import assert from "node:assert/strict";

import { DeviceTokenService } from "../src/services/deviceTokenService";
import { AppError } from "../src/utils/appError";
import { MockDeviceTokenRepository } from "./mocks";

// PRUEBAS UNITARIAS (repositorio simulado, sin MySQL)

function makeToken(suffix: string): string {
  return ("fcm_token_" + suffix).padEnd(24, "0");
}

function isBadRequest(err: unknown): boolean {
  return err instanceof AppError && err.statusCode === 400;
}

test("DeviceTokenService: registra un token válido", async () => {
  const repo = new MockDeviceTokenRepository();
  const service = new DeviceTokenService(repo);
  const token = makeToken("uno");

  await service.register(10, { token, platform: "ANDROID" });

  assert.deepEqual(await repo.findTokensByUserId(10), [token]);
});

test("DeviceTokenService: repetir el mismo token no duplica y renueva su antigüedad", async () => {
  const repo = new MockDeviceTokenRepository();
  const service = new DeviceTokenService(repo);

  const t1 = makeToken("t1");
  const t2 = makeToken("t2");
  const t3 = makeToken("t3");

  await service.register(10, { token: t1 });
  await service.register(10, { token: t2 });
  await service.register(10, { token: t3 });
  await service.register(10, { token: t1 });

  assert.deepEqual(await repo.findTokensByUserId(10), [t1, t3, t2]);
});

test("DeviceTokenService: el mismo token registrado por otro usuario cambia de dueño", async () => {
  const repo = new MockDeviceTokenRepository();
  const service = new DeviceTokenService(repo);
  const token = makeToken("shared");

  await service.register(10, { token });
  await service.register(20, { token });

  assert.deepEqual(await repo.findTokensByUserId(10), []);
  assert.deepEqual(await repo.findTokensByUserId(20), [token]);
});

test("DeviceTokenService: conserva máximo 5 tokens y siempre el recién registrado", async () => {
  const repo = new MockDeviceTokenRepository();
  const service = new DeviceTokenService(repo);

  const tokens = ["1", "2", "3", "4", "5", "6"].map(makeToken);

  for (const token of tokens) {
    await service.register(10, { token });
  }

  const stored = await repo.findTokensByUserId(10);
  assert.equal(stored.length, 5);
  assert.equal(stored[0], tokens[5]);
  assert.equal(stored.includes(tokens[0]), false);
});

test("DeviceTokenService: re-registrar el token más antiguo lo vuelve el más reciente y desplaza a otro", async () => {
  const repo = new MockDeviceTokenRepository();
  const service = new DeviceTokenService(repo);

  const t1 = makeToken("1");
  const t2 = makeToken("2");
  const t3 = makeToken("3");
  const t4 = makeToken("4");
  const t5 = makeToken("5");
  const t6 = makeToken("6");

  await service.register(10, { token: t1 });
  await service.register(10, { token: t2 });
  await service.register(10, { token: t3 });
  await service.register(10, { token: t4 });
  await service.register(10, { token: t5 });

  await service.register(10, { token: t1 });
  await service.register(10, { token: t6 });

  const stored = await repo.findTokensByUserId(10);
  assert.deepEqual(stored, [t6, t1, t5, t4, t3]);
  assert.equal(stored.includes(t2), false);
});

test("DeviceTokenService: rechaza tokens inválidos con 400", async () => {
  const repo = new MockDeviceTokenRepository();
  const service = new DeviceTokenService(repo);

  const valid = makeToken("valido");

  const invalidTokens: unknown[] = [
    "",
    "   ",
    "token con espacios largos",
    " " + valid,
    valid + " ",
    "\t" + valid,
    valid + "\n",
    "a".repeat(19),
    "a".repeat(513),
    123,
    null,
    undefined
  ];

  for (const token of invalidTokens) {
    await assert.rejects(() => service.register(10, { token }), isBadRequest);
  }

  assert.deepEqual(await repo.findTokensByUserId(10), []);
});

test("DeviceTokenService: no normaliza el token (no lo recorta)", async () => {
  const repo = new MockDeviceTokenRepository();
  const service = new DeviceTokenService(repo);

  await assert.rejects(
    () => service.register(10, { token: " " + makeToken("x") }),
    isBadRequest
  );
  assert.deepEqual(await repo.findTokensByUserId(10), []);
});

test("DeviceTokenService: rechaza platform distinto de ANDROID con 400", async () => {
  const repo = new MockDeviceTokenRepository();
  const service = new DeviceTokenService(repo);

  await assert.rejects(
    () => service.register(10, { token: makeToken("ios"), platform: "IOS" }),
    isBadRequest
  );
});

test("DeviceTokenService: unregister borra solo el token propio y es idempotente", async () => {
  const repo = new MockDeviceTokenRepository();
  const service = new DeviceTokenService(repo);

  const myToken = makeToken("mine");
  const otherToken = makeToken("other");
  const missingToken = makeToken("missing");

  await service.register(10, { token: myToken });
  await service.register(20, { token: otherToken });

  await service.unregister(10, { token: otherToken });
  await service.unregister(10, { token: missingToken });
  assert.deepEqual(await repo.findTokensByUserId(20), [otherToken]);
  assert.deepEqual(await repo.findTokensByUserId(10), [myToken]);

  await service.unregister(10, { token: myToken });
  assert.deepEqual(await repo.findTokensByUserId(10), []);
});