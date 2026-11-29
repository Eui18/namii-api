import { test } from "node:test";
import assert from "node:assert/strict";
import { CloudinaryService } from "../src/services/cloudinaryService";

test("CloudinaryService: una URL que no es de Ñamii no se intenta borrar", async () => {
  const service = new CloudinaryService();

  assert.equal(await service.deleteByUrl("https://example.com/foto.jpg"), "not_managed");
  assert.equal(
    await service.deleteByUrl("https://res.cloudinary.com/nube/image/upload/v1/otra/carpeta/a.jpg"),
    "not_managed"
  );
});