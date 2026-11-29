import { test } from "node:test";
import assert from "node:assert/strict";
import { ProductService } from "../src/services/productService";
import { MockEstablishmentRepository } from "./mocks";
import { MockImageStorage, MockProductRepository } from "./productMocks";
import { AppError } from "../src/utils/appError";

const photo = Buffer.from("foto-de-prueba");

const taco = {
  name: "Taco de pastor",
  category: "ANTOJITOS" as const,
  description: "Con piña",
  price: 18.5,
  isAvailable: true
};

async function createService() {
  const productRepo = new MockProductRepository();
  const estRepo = new MockEstablishmentRepository();
  const storage = new MockImageStorage();
  const service = new ProductService(productRepo, estRepo, storage);

  const baseEstablishment = {
    category: "TAQUERIAS" as const,
    description: null,
    coverPhotoUrl: null,
    phone: "9611234567",
    address: "Calle 1",
    latitude: 16.75,
    longitude: -93.11
  };
  const first = await estRepo.create({ ...baseEstablishment, ownerId: 1, name: "Tacos Uno" });
  await estRepo.create({ ...baseEstablishment, ownerId: 2, name: "Tacos Dos" });

  return { service, productRepo, storage, first };
}

async function assertAppError(promise: Promise<unknown>, status: number, message: string): Promise<void> {
  await assert.rejects(promise, (error: unknown) => {
    assert.ok(error instanceof AppError);
    assert.equal(error.statusCode, status);
    assert.equal(error.message, message);
    return true;
  });
}

test("ProductService: un vendedor sin establecimiento no puede crear productos", async () => {
  const { service, storage } = await createService();

  await assertAppError(
    service.create(99, taco, photo),
    404,
    "El vendedor aún no tiene un establecimiento registrado"
  );
  assert.equal(storage.uploadedUrls.length, 0);
});

test("ProductService: la foto es obligatoria y no se sube nada sin ella", async () => {
  const { service, storage } = await createService();

  await assertAppError(service.create(1, taco, undefined), 400, "La foto del producto es obligatoria");
  assert.equal(storage.uploadedUrls.length, 0);
});

test("ProductService: crea el producto en el establecimiento del vendedor con la URL de la foto", async () => {
  const { service, first, storage } = await createService();

  const created = await service.create(1, taco, photo);

  assert.equal(created.establishmentId, first.id);
  assert.equal(created.name, "Taco de pastor");
  assert.equal(created.price, 18.5);
  assert.equal(created.isAvailable, true);
  assert.equal(created.photoUrl, storage.uploadedUrls[0]);
});

test("ProductService: si MySQL falla al crear, borra la foto recién subida", async () => {
  const { service, productRepo, storage } = await createService();
  productRepo.failOnCreate = true;

  await assert.rejects(service.create(1, taco, photo), /Falla simulada de MySQL/);

  assert.equal(storage.uploadedUrls.length, 1);
  assert.deepEqual(storage.deletedUrls, storage.uploadedUrls);
});

test("ProductService: si MySQL y el borrado fallan al crear, llega el error original", async () => {
  const { service, productRepo, storage } = await createService();
  productRepo.failOnCreate = true;
  storage.failOnDelete = true;

  await assert.rejects(service.create(1, taco, photo), /Falla simulada de MySQL/);

  assert.deepEqual(storage.deletedUrls, []);
});

test("ProductService: si la subida a Cloudinary falla no se guarda nada", async () => {
  const { service, storage } = await createService();
  storage.failOnUpload = true;

  await assert.rejects(service.create(1, taco, photo), /Falla simulada de Cloudinary/);

  assert.deepEqual(await service.getMyProducts(1), []);
});

test("ProductService: un vendedor no puede ver, editar, cambiar ni borrar un producto ajeno", async () => {
  const { service } = await createService();
  const product = await service.create(1, taco, photo);

  await assertAppError(service.getMyProduct(2, product.id), 404, "Producto no encontrado");
  await assertAppError(service.update(2, product.id, { name: "Hackeado" }, undefined), 404, "Producto no encontrado");
  await assertAppError(service.setAvailability(2, product.id, false), 404, "Producto no encontrado");
  await assertAppError(service.delete(2, product.id), 404, "Producto no encontrado");

  assert.equal((await service.getMyProduct(1, product.id)).name, "Taco de pastor");
});

test("ProductService: actualiza solo los campos enviados y no trae advertencia", async () => {
  const { service } = await createService();
  const product = await service.create(1, taco, photo);

  const result = await service.update(1, product.id, { price: 20 }, undefined);

  assert.equal(result.product.price, 20);
  assert.equal(result.product.name, "Taco de pastor");
  assert.equal(result.product.photoUrl, product.photoUrl);
  assert.equal(result.warning, null);
});

test("ProductService: al cambiar la foto sube la nueva y borra la anterior", async () => {
  const { service, storage } = await createService();
  const product = await service.create(1, taco, photo);

  const result = await service.update(1, product.id, {}, photo);

  assert.notEqual(result.product.photoUrl, product.photoUrl);
  assert.deepEqual(storage.deletedUrls, [product.photoUrl]);
  assert.equal(result.warning, null);
});

test("ProductService: si no se puede borrar la foto anterior, el producto se actualiza y hay advertencia", async () => {
  const { service, storage } = await createService();
  const product = await service.create(1, taco, photo);
  storage.failOnDelete = true;

  const result = await service.update(1, product.id, { name: "Gringa" }, photo);

  assert.equal(result.product.name, "Gringa");
  assert.notEqual(result.product.photoUrl, product.photoUrl);
  assert.match(result.warning ?? "", /foto anterior/i);
});

test("ProductService: si MySQL falla al actualizar con foto nueva, borra la nueva y conserva la anterior", async () => {
  const { service, productRepo, storage } = await createService();
  const product = await service.create(1, taco, photo);
  productRepo.failOnUpdate = true;

  await assert.rejects(service.update(1, product.id, { name: "Otro" }, photo), /Falla simulada de MySQL/);

  assert.deepEqual(storage.deletedUrls, [storage.uploadedUrls[1]]);
  assert.equal((await service.getMyProduct(1, product.id)).photoUrl, product.photoUrl);
});

test("ProductService: cambia la disponibilidad", async () => {
  const { service } = await createService();
  const product = await service.create(1, taco, photo);

  const updated = await service.setAvailability(1, product.id, false);

  assert.equal(updated.isAvailable, false);
});

test("ProductService: al eliminar borra el registro y su foto", async () => {
  const { service, storage } = await createService();
  const product = await service.create(1, taco, photo);

  const result = await service.delete(1, product.id);

  assert.deepEqual(result, { deleted: true, warning: null });
  await assertAppError(service.getMyProduct(1, product.id), 404, "Producto no encontrado");
  assert.deepEqual(storage.deletedUrls, [product.photoUrl]);
});

test("ProductService: si no se puede borrar la foto, el producto se elimina y hay advertencia", async () => {
  const { service, storage } = await createService();
  const product = await service.create(1, taco, photo);
  storage.failOnDelete = true;

  const result = await service.delete(1, product.id);

  assert.equal(result.deleted, true);
  assert.match(result.warning ?? "", /foto/i);
  await assertAppError(service.getMyProduct(1, product.id), 404, "Producto no encontrado");
});

test("ProductService: al eliminar un producto con una foto que no es de Ñamii no hay error ni advertencia", async () => {
  const { service, productRepo, storage, first } = await createService();
  const foreign = await productRepo.create({
    establishmentId: first.id,
    name: "Viejo",
    description: null,
    price: 10,
    category: "BEBIDAS",
    isAvailable: true,
    photoUrl: "https://example.com/viejo.jpg"
  });

  const result = await service.delete(1, foreign.id);

  assert.deepEqual(result, { deleted: true, warning: null });
  assert.deepEqual(storage.deletedUrls, []);
});

test("ProductService: el menú público incluye productos agotados y es de solo ese establecimiento", async () => {
  const { service, first } = await createService();
  const available = await service.create(1, taco, photo);
  const soldOut = await service.create(1, { ...taco, name: "Gringa" }, photo);
  await service.create(2, { ...taco, name: "De otro local" }, photo);
  await service.setAvailability(1, soldOut.id, false);

  const menu = await service.getPublicMenu(first.id);

  assert.deepEqual(menu.map((p) => p.id).sort(), [available.id, soldOut.id].sort());
  assert.equal(menu.find((p) => p.id === soldOut.id)?.isAvailable, false);
});

test("ProductService: el menú de un establecimiento inexistente responde 404", async () => {
  const { service } = await createService();

  await assertAppError(service.getPublicMenu(999), 404, "Establecimiento no encontrado");
});