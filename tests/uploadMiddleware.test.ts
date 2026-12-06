import { test } from "node:test";
import assert from "node:assert/strict";
import { AddressInfo } from "node:net";
import { Server } from "node:http";
import express, { Request, Response } from "express";
import { uploadSinglePhoto } from "../src/middlewares/uploadMiddleware";
import { errorHandler } from "../src/middlewares/errorHandler";

const JPEG_HEADER = [0xff, 0xd8, 0xff, 0xe0];
const PNG_HEADER = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const FIVE_MB = 5 * 1024 * 1024;

async function startServer(): Promise<{ server: Server; url: string }> {
  const app = express();

  app.post("/upload", uploadSinglePhoto, (req: Request, res: Response) => {
    res.status(200).json({ received: req.file !== undefined, size: req.file ? req.file.size : 0 });
  });
  app.use(errorHandler);

  const server = await new Promise<Server>((resolve) => {
    const listening = app.listen(0, () => resolve(listening));
  });

  const port = (server.address() as AddressInfo).port;

  return { server, url: "http://127.0.0.1:" + port + "/upload" };
}

function bytesWithHeader(header: number[], totalSize: number): Buffer {
  const bytes = Buffer.alloc(totalSize, 0x41);
  Buffer.from(header).copy(bytes);
  return bytes;
}

function webpBytes(totalSize: number): Buffer {
  const start = Buffer.concat([Buffer.from("RIFF"), Buffer.from([0, 0, 0, 0]), Buffer.from("WEBPVP8 ")]);
  const bytes = Buffer.alloc(totalSize, 0x41);
  start.copy(bytes);
  return bytes;
}

async function postFile(field: string, bytes: Buffer, mimeType: string): Promise<number> {
  const { server, url } = await startServer();

  try {
    const form = new FormData();
    const safeBytes = new Uint8Array(bytes);
    form.append(field, new Blob([safeBytes], { type: mimeType }), "archivo");

    const response = await fetch(url, { method: "POST", body: form });
    await response.text();

    return response.status;
  } finally {
    server.closeAllConnections();
    server.close();
  }
}

test("uploadSinglePhoto: acepta un archivo con firma JPEG", async () => {
  assert.equal(await postFile("photo", bytesWithHeader(JPEG_HEADER, 2048), "image/jpeg"), 200);
});

test("uploadSinglePhoto: acepta un archivo con firma PNG", async () => {
  assert.equal(await postFile("photo", bytesWithHeader(PNG_HEADER, 2048), "image/png"), 200);
});

test("uploadSinglePhoto: acepta un archivo con firma WEBP", async () => {
  assert.equal(await postFile("photo", webpBytes(2048), "image/webp"), 200);
});

test("uploadSinglePhoto: acepta un archivo de exactamente 5 MB", async () => {
  assert.equal(await postFile("photo", bytesWithHeader(JPEG_HEADER, FIVE_MB), "image/jpeg"), 200);
});

test("uploadSinglePhoto: rechaza un archivo de más de 5 MB con 413", async () => {
  assert.equal(await postFile("photo", bytesWithHeader(JPEG_HEADER, FIVE_MB + 1), "image/jpeg"), 413);
});

test("uploadSinglePhoto: rechaza un tipo MIME no permitido", async () => {
  assert.equal(await postFile("photo", bytesWithHeader(JPEG_HEADER, 2048), "image/gif"), 400);
});

test("uploadSinglePhoto: rechaza un archivo que dice ser JPEG pero no tiene firma de imagen", async () => {
  assert.equal(await postFile("photo", Buffer.from("<?php echo 1; ?>"), "image/jpeg"), 400);
});

test("uploadSinglePhoto: rechaza un archivo con firma WEBP incompleta", async () => {
  assert.equal(await postFile("photo", Buffer.from("RIFF0000WEB"), "image/webp"), 400);
});

test("uploadSinglePhoto: rechaza un campo con otro nombre que photo", async () => {
  assert.equal(await postFile("file", bytesWithHeader(JPEG_HEADER, 2048), "image/jpeg"), 400);
});

test("uploadSinglePhoto: limitación conocida, un archivo con firma JPEG y cuerpo corrupto pasa el middleware", async () => {
  assert.equal(await postFile("photo", bytesWithHeader(JPEG_HEADER, 2048), "image/jpeg"), 200);
});