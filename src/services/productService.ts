import {
  CreateProductInput,
  ProductResponse,
  toProductResponse,
  UpdateProductInput
} from "../dtos/productDto";
import { Product } from "../models/product";
import { EstablishmentRepository } from "../repositories/establishmentRepository";
import { ProductRepository } from "../repositories/productRepository";
import { AppError } from "../utils/appError";
import { ImageStorage } from "./imageStorage";

export interface ProductWithWarning {
  product: ProductResponse;
  warning: string | null;
}

export interface DeleteProductResult {
  deleted: true;
  warning: string | null;
}

const OLD_PHOTO_WARNING =
  "El producto se actualizó, pero no se pudo borrar la foto anterior de Cloudinary. Avisa al administrador";
const DELETED_PHOTO_WARNING =
  "El producto se eliminó, pero no se pudo borrar su foto de Cloudinary. Avisa al administrador";

export class ProductService {
  constructor(
    private readonly productRepository: ProductRepository,
    private readonly establishmentRepository: EstablishmentRepository,
    private readonly imageStorage: ImageStorage
  ) {}

  async create(
    sellerId: number,
    input: CreateProductInput,
    photo: Buffer | undefined
  ): Promise<ProductResponse> {
    const establishmentId = await this.getSellerEstablishmentId(sellerId);

    if (photo === undefined) {
      throw new AppError(400, "La foto del producto es obligatoria");
    }

    const image = await this.imageStorage.upload(photo);

    try {
      const created = await this.productRepository.create({
        establishmentId,
        name: input.name,
        description: input.description,
        price: input.price,
        category: input.category,
        isAvailable: input.isAvailable,
        photoUrl: image.url
      });

      return toProductResponse(created);
    } catch (error: unknown) {
      await this.tryRemoveImage(image.url);
      throw error;
    }
  }

  async getMyProducts(sellerId: number): Promise<ProductResponse[]> {
    const establishmentId = await this.getSellerEstablishmentId(sellerId);
    const products = await this.productRepository.findByEstablishmentId(establishmentId);

    return products.map(toProductResponse);
  }

  async getMyProduct(sellerId: number, productId: number): Promise<ProductResponse> {
    const product = await this.getOwnedProduct(sellerId, productId);

    return toProductResponse(product);
  }

  async update(
    sellerId: number,
    productId: number,
    input: UpdateProductInput,
    newPhoto: Buffer | undefined
  ): Promise<ProductWithWarning> {
    const product = await this.getOwnedProduct(sellerId, productId);

    const newImage = newPhoto !== undefined ? await this.imageStorage.upload(newPhoto) : null;

    let updated: Product | null;

    try {
      updated = await this.productRepository.update(productId, {
        name: input.name,
        description: input.description,
        price: input.price,
        category: input.category,
        isAvailable: input.isAvailable,
        photoUrl: newImage !== null ? newImage.url : undefined
      });
    } catch (error: unknown) {
      if (newImage !== null) {
        await this.tryRemoveImage(newImage.url);
      }
      throw error;
    }

    if (updated === null) {
      if (newImage !== null) {
        await this.tryRemoveImage(newImage.url);
      }
      throw new AppError(404, "Producto no encontrado");
    }

    let warning: string | null = null;

    if (newImage !== null) {
      const removed = await this.tryRemoveImage(product.photoUrl);
      warning = removed ? null : OLD_PHOTO_WARNING;
    }

    return { product: toProductResponse(updated), warning };
  }

  async setAvailability(
    sellerId: number,
    productId: number,
    isAvailable: boolean
  ): Promise<ProductResponse> {
    await this.getOwnedProduct(sellerId, productId);

    const updated = await this.productRepository.update(productId, { isAvailable });

    if (updated === null) {
      throw new AppError(404, "Producto no encontrado");
    }

    return toProductResponse(updated);
  }

  async delete(sellerId: number, productId: number): Promise<DeleteProductResult> {
    const product = await this.getOwnedProduct(sellerId, productId);

    const deleted = await this.productRepository.delete(productId);

    if (!deleted) {
      throw new AppError(404, "Producto no encontrado");
    }

    const removed = await this.tryRemoveImage(product.photoUrl);

    return { deleted: true, warning: removed ? null : DELETED_PHOTO_WARNING };
  }

  async getPublicMenu(establishmentId: number): Promise<ProductResponse[]> {
    const establishment = await this.establishmentRepository.findById(establishmentId);

    if (establishment === null) {
      throw new AppError(404, "Establecimiento no encontrado");
    }

    const products = await this.productRepository.findByEstablishmentId(establishmentId);

    return products.map(toProductResponse);
  }

  // Borra una foto sin lanzar error. Devuelve false si falló, y deja en el log la URL huérfana.
  private async tryRemoveImage(url: string): Promise<boolean> {
    try {
      await this.imageStorage.deleteByUrl(url);
      return true;
    } catch (error: unknown) {
      console.error("IMAGEN HUERFANA en Cloudinary, borrar a mano: " + url, error);
      return false;
    }
  }

  private async getSellerEstablishmentId(sellerId: number): Promise<number> {
    const establishment = await this.establishmentRepository.findByOwnerId(sellerId);

    if (establishment === null) {
      throw new AppError(404, "El vendedor aún no tiene un establecimiento registrado");
    }

    return establishment.id;
  }

  private async getOwnedProduct(sellerId: number, productId: number): Promise<Product> {
    const establishmentId = await this.getSellerEstablishmentId(sellerId);
    const product = await this.productRepository.findById(productId);

    if (product === null || product.establishmentId !== establishmentId) {
      throw new AppError(404, "Producto no encontrado");
    }

    return product;
  }
}