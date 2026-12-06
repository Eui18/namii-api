import { createServer } from "node:http";
import type { Express } from "express";

export async function withServer(
  app: Express,
  callback: (baseUrl: string) => Promise<void>
): Promise<void> {
  const server = createServer(app);

  await new Promise<void>(function (resolve) {
    server.listen(0, "127.0.0.1", resolve);
  });

  try {
    const address = server.address();

    if (!address || typeof address === "string") {
      throw new Error("Puerto de prueba no disponible");
    }

    await callback("http://127.0.0.1:" + address.port);
  } finally {
    await new Promise<void>(function (resolve, reject) {
      server.close(function (error) {
        if (error) {
          reject(error);
          return;
        }

        resolve();
      });
    });
  }
}
