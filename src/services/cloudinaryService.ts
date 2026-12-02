import { v2 as cloudinary } from "cloudinary";
import { env } from "../config/env";
import { AppError } from "../utils/appError";
import {
  COVERS_FOLDER,
  extractCloudinaryPublicId,
  ImageFolder,
  PRODUCTS_FOLDER
} from "../utils/cloudinaryUrl";
import { ImageDeleteResult, ImageStorage, StoredImage } from "./imageStorage";

const MAX_SIDE_BY_FOLDER: Record<ImageFolder, number> = {
  [PRODUCTS_FOLDER]: 1000,
  [COVERS_FOLDER]: 1600
};

export class CloudinaryService implements ImageStorage {
  private isConfigured = false;

  private configure(): void {
    if (this.isConfigured) {
      return;
    }

    const { cloudName, apiKey, apiSecret } = env.cloudinary;

    if (cloudName === null || apiKey === null || apiSecret === null) {
      throw new AppError(503, "El almacenamiento de imágenes no está configurado");
    }

    cloudinary.config({
      cloud_name: cloudName,
      api_key: apiKey,
      api_secret: apiSecret,
      secure: true
    });

    this.isConfigured = true;
  }

  async upload(buffer: Buffer, folder: ImageFolder = PRODUCTS_FOLDER): Promise<StoredImage> {
    this.configure();

    const maxSide = MAX_SIDE_BY_FOLDER[folder];

    return new Promise<StoredImage>((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder,
          resource_type: "image",
          transformation: [{ width: maxSide, height: maxSide, crop: "limit" }]
        },
        (error, result) => {
          if (error || !result) {
            console.error("Cloudinary: error al subir la imagen:", error);
            reject(new AppError(502, "No se pudo subir la imagen. Intenta de nuevo"));
            return;
          }

          resolve({ url: result.secure_url });
        }
      );

      stream.end(buffer);
    });
  }

  async deleteByUrl(url: string): Promise<ImageDeleteResult> {
    const publicId = extractCloudinaryPublicId(url, env.cloudinary.cloudName);

    if (publicId === null) {
      return "not_managed";
    }

    this.configure();

    const response = await cloudinary.uploader.destroy(publicId, { resource_type: "image" });

    if (response.result === "ok") {
      return "deleted";
    }

    if (response.result === "not found") {
      return "not_found";
    }

    throw new Error("Cloudinary respondió '" + String(response.result) + "' al borrar " + publicId);
  }
}