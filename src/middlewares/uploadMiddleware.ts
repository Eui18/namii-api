import multer, { MulterError } from "multer";
import { Request, Response, NextFunction } from "express";
import { AppError } from "../utils/appError";

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp"
];

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 1
  },
  fileFilter: (_req, file, callback) => {
    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      callback(
        new AppError(
          400,
          "Formato de imagen no permitido. Usa JPEG, PNG o WEBP"
        )
      );
      return;
    }

    callback(null, true);
  }
});

function hasValidImageSignature(buffer: Buffer, mimeType: string): boolean {
  if (mimeType === "image/jpeg") {
    return (
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff
    );
  }

  if (mimeType === "image/png") {
    return (
      buffer.length >= 8 &&
      buffer.subarray(0, 8).equals(
        Buffer.from([
          0x89, 0x50, 0x4e, 0x47,
          0x0d, 0x0a, 0x1a, 0x0a
        ])
      )
    );
  }

  if (mimeType === "image/webp") {
    return (
      buffer.length >= 12 &&
      buffer.toString("ascii", 0, 4) === "RIFF" &&
      buffer.toString("ascii", 8, 12) === "WEBP"
    );
  }

  return false;
}

export function uploadSinglePhoto(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  upload.single("photo")(req, _res, (error: unknown) => {
    if (error !== undefined && error !== null) {
      if (error instanceof MulterError) {
        if (error.code === "LIMIT_FILE_SIZE") {
          next(new AppError(413, "La imagen no puede superar los 5 MB"));
          return;
        }

        next(
          new AppError(
            400,
            "No se pudo procesar la imagen: " + error.message
          )
        );
        return;
      }

      next(error);
      return;
    }

    if (req.file === undefined) {
      next();
      return;
    }

    if (!hasValidImageSignature(req.file.buffer, req.file.mimetype)) {
      next(
        new AppError(
          400,
          "El contenido del archivo no corresponde a una imagen JPEG, PNG o WEBP válida"
        )
      );
      return;
    }

    next();
  });
}