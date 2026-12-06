import { test } from "node:test";
import assert from "node:assert/strict";
import express from "express";

import { UserService } from "../src/services/userService";
import { createUserController } from "../src/controllers/userController";
import { createUserRoutes } from "../src/routes/userRoutes";
import { errorHandler } from "../src/middlewares/errorHandler";
import { AppError } from "../src/utils/appError";
import { generateToken } from "../src/utils/token";
import { MockUserRepository } from "./mocks";
import { withServer } from "./helpers";

function createTestApp(userRepository: MockUserRepository) {
  const app = express();
  const userController = createUserController(new UserService(userRepository));

  app.use("/api/users", createUserRoutes(userController));
  app.use(errorHandler);

  return app;
}

test("UserService.getMe: devuelve el usuario sin passwordHash", async () => {
  const repo = new MockUserRepository();
  const created = await repo.create({
    name: "Ana López",
    email: "ana@correo.com",
    passwordHash: "hash_secreto",
    role: "CLIENTE"
  });

  const result = await new UserService(repo).getMe(created.id);

  assert.deepEqual(result, {
    id: created.id,
    name: "Ana López",
    email: "ana@correo.com",
    role: "CLIENTE"
  });
  assert.equal("passwordHash" in result, false);
});

test("UserService.getMe: lanza 404 si el usuario no existe", async () => {
  const service = new UserService(new MockUserRepository());

  await assert.rejects(
    function () {
      return service.getMe(999);
    },
    function (error: unknown) {
      return error instanceof AppError && error.statusCode === 404;
    }
  );
});

test("GET /api/users/me: devuelve 200 con token válido", async () => {
  const repo = new MockUserRepository();
  const created = await repo.create({
    name: "Carlos Ruiz",
    email: "carlos@correo.com",
    passwordHash: "hash_secreto",
    role: "VENDEDOR"
  });

  await withServer(createTestApp(repo), async function (baseUrl) {
    const token = generateToken(created.id, created.role);
    const res = await fetch(baseUrl + "/api/users/me", {
      headers: { Authorization: "Bearer " + token }
    });

    assert.equal(res.status, 200);

    const body = (await res.json()) as Record<string, unknown>;

    assert.deepEqual(body, {
      id: created.id,
      name: "Carlos Ruiz",
      email: "carlos@correo.com",
      role: "VENDEDOR"
    });
    assert.equal("passwordHash" in body, false);
  });
});

test("GET /api/users/me: devuelve 401 sin token", async () => {
  await withServer(createTestApp(new MockUserRepository()), async function (baseUrl) {
    const res = await fetch(baseUrl + "/api/users/me");

    assert.equal(res.status, 401);
  });
});

test("GET /api/users/me: devuelve 404 si el usuario del token no existe", async () => {
  await withServer(createTestApp(new MockUserRepository()), async function (baseUrl) {
    const token = generateToken(999, "CLIENTE");
    const res = await fetch(baseUrl + "/api/users/me", {
      headers: { Authorization: "Bearer " + token }
    });

    assert.equal(res.status, 404);
  });
});
