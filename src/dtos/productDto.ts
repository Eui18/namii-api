import { Product, ProductCategory } from "../models/product";

export interface CreateProductInput {
  name: string;
  description?: string | null;
  price: number;
  category: ProductCategory;
  isAvailable: boolean;
}

export interface UpdateProductInput {
  name?: string;
  description?: string | null;
  price?: number;
  category?: ProductCategory;
  isAvailable?: boolean;
}

export interface ProductResponse {
  id: number;
  establishmentId: number;
  name: string;
  description: string | null;
  price: number;
  category: ProductCategory;
  isAvailable: boolean;
  photoUrl: string;
  createdAt: Date;
  updatedAt: Date;
}

export function toProductResponse(product: Product): ProductResponse {
  return {
    id: product.id,
    establishmentId: product.establishmentId,
    name: product.name,
    description: product.description,
    price: Number(product.price),
    category: product.category,
    isAvailable: product.isAvailable,
    photoUrl: product.photoUrl,
    createdAt: product.createdAt,
    updatedAt: product.updatedAt
  };
}