export interface StoredImage {
  url: string;
}

export type ImageDeleteResult = "deleted" | "not_found" | "not_managed";

export interface ImageStorage {
  upload(buffer: Buffer): Promise<StoredImage>;
  deleteByUrl(url: string): Promise<ImageDeleteResult>;
}