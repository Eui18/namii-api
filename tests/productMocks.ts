
import { Product } from "../src/models/product";
import {
  CreateProductRepositoryInput,
  ProductRepository
} from "../src/repositories/productRepository";
import { UpdateProductInput } from "../src/dtos/productDto";
import {
  ImageDeleteResult,
  ImageStorage,
  StoredImage
} from "../src/services/imageStorage";

export class MockProductRepository implements ProductRepository {
  private products: Product[] = [];
  private nextId = 1;
  failOnCreate = false;
  failOnUpdate = false;

  async findById(id: number): Promise<Product | null> {
    const product = this.products.find((p) => p.id === id);
    return product ? { ...product } : null;
  }

  async findByEstablishmentId(establishmentId: number): Promise<Product[]> {
    return this.products
      .filter((p) => p.establishmentId === establishmentId)
      .map((p) => ({ ...p }));
  }

  async create(data: CreateProductRepositoryInput): Promise<Product> {
    if (this.failOnCreate) {
      throw new Error("Falla simulada de MySQL");
    }

    const now = new Date();

    const product: Product = {
      id: this.nextId++,
      establishmentId: data.establishmentId,
      name: data.name,
      description: data.description ?? null,
      price: data.price,
      category: data.category,
      isAvailable: data.isAvailable,
      photoUrl: data.photoUrl,
      createdAt: now,
      updatedAt: now
    };

    this.products.push(product);
    return { ...product };
  }

  async update(
    id: number,
    data: UpdateProductInput & { photoUrl?: string }
  ): Promise<Product | null> {
    if (this.failOnUpdate) {
      throw new Error("Falla simulada de MySQL");
    }

    const index = this.products.findIndex((p) => p.id === id);

    if (index === -1) {
      return null;
    }

    const current = this.products[index];

    this.products[index] = {
      ...current,
      name: data.name !== undefined ? data.name : current.name,
      description: data.description !== undefined ? data.description : current.description,
      price: data.price !== undefined ? data.price : current.price,
      category: data.category !== undefined ? data.category : current.category,
      isAvailable: data.isAvailable !== undefined ? data.isAvailable : current.isAvailable,
      photoUrl: data.photoUrl !== undefined ? data.photoUrl : current.photoUrl,
      updatedAt: new Date()
    };

    return { ...this.products[index] };
  }

  async delete(id: number): Promise<boolean> {
    const before = this.products.length;
    this.products = this.products.filter((p) => p.id !== id);
    return this.products.length < before;
  }
}

export class MockImageStorage implements ImageStorage {
  uploadedUrls: string[] = [];
  deletedUrls: string[] = [];
  failOnUpload = false;
  failOnDelete = false;

  async upload(_buffer: Buffer): Promise<StoredImage> {
    if (this.failOnUpload) {
      throw new Error("Falla simulada de Cloudinary");
    }

    const url =
      "https://res.cloudinary.com/demo/image/upload/v1/namii/products/foto" +
      (this.uploadedUrls.length + 1) +
      ".jpg";

    this.uploadedUrls.push(url);
    return { url };
  }

  async deleteByUrl(url: string): Promise<ImageDeleteResult> {
    if (this.failOnDelete) {
      throw new Error("Falla simulada al borrar en Cloudinary");
    }

    if (url.indexOf("res.cloudinary.com") === -1) {
      return "not_managed";
    }

    this.deletedUrls.push(url);
    return "deleted";
  }
}
