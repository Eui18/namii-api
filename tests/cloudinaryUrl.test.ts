import { test } from "node:test";
import assert from "node:assert/strict";
import { extractCloudinaryPublicId } from "../src/utils/cloudinaryUrl";

const base = "https://res.cloudinary.com/nube/image/upload/";

test("extractCloudinaryPublicId: URL con versión", () => {
  assert.equal(
    extractCloudinaryPublicId(base + "v1712345678/namii/products/abc123.jpg", "nube"),
    "namii/products/abc123"
  );
});

test("extractCloudinaryPublicId: URL sin versión", () => {
  assert.equal(extractCloudinaryPublicId(base + "namii/products/abc123.png", "nube"), "namii/products/abc123");
});

test("extractCloudinaryPublicId: ignora transformaciones en la URL", () => {
  assert.equal(
    extractCloudinaryPublicId(base + "w_300,c_fill/v1/namii/products/abc123.webp", "nube"),
    "namii/products/abc123"
  );
  assert.equal(
    extractCloudinaryPublicId(base + "c_limit,w_1000/f_auto,q_auto/namii/products/abc123.jpg", "nube"),
    "namii/products/abc123"
  );
});

test("extractCloudinaryPublicId: ignora el query string", () => {
  assert.equal(
    extractCloudinaryPublicId(base + "v1/namii/products/abc123.jpg?_a=xyz", "nube"),
    "namii/products/abc123"
  );
});

test("extractCloudinaryPublicId: rechaza otra cuenta de Cloudinary", () => {
  assert.equal(extractCloudinaryPublicId(base + "v1/namii/products/abc123.jpg", "otra"), null);
});

test("extractCloudinaryPublicId: rechaza carpetas que no son de productos", () => {
  assert.equal(extractCloudinaryPublicId(base + "v1/namii/avatars/abc123.jpg", "nube"), null);
  assert.equal(extractCloudinaryPublicId(base + "v1/otra/carpeta/abc123.jpg", "nube"), null);
  assert.equal(extractCloudinaryPublicId(base + "v1/abc123.jpg", "nube"), null);
});

test("extractCloudinaryPublicId: rechaza URLs que no son nuestras o están mal formadas", () => {
  assert.equal(extractCloudinaryPublicId("https://example.com/namii/products/a.jpg", "nube"), null);
  assert.equal(extractCloudinaryPublicId("http://res.cloudinary.com/nube/image/upload/namii/products/a.jpg", "nube"), null);
  assert.equal(extractCloudinaryPublicId("https://res.cloudinary.com/nube/video/upload/namii/products/a.mp4", "nube"), null);
  assert.equal(extractCloudinaryPublicId("https://res.cloudinary.com/nube/image/upload/namii/products/sin-extension", "nube"), null);
  assert.equal(extractCloudinaryPublicId("https://res.cloudinary.com/nube/image/upload/namii/products/a%E0%A4%A.jpg", "nube"), null);
  assert.equal(extractCloudinaryPublicId("no es una url", "nube"), null);
});