import { ImageFolder } from "../utils/cloudinaryUrl";

export interface StoredImage {
  url: string;
}

export type ImageDeleteResult = "deleted" | "not_found" | "not_managed";

export interface ImageStorage {
  upload(buffer: Buffer, folder?: ImageFolder): Promise<StoredImage>;
  deleteByUrl(url: string): Promise<ImageDeleteResult>;
}
