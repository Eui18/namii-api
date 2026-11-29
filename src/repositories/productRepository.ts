import { CreateProductInput, UpdateProductInput } from "../dtos/productDto";
import { Product } from "../models/product";

export interface CreateProductRepositoryInput extends CreateProductInput {
  establishmentId: number;
  photoUrl: string;
}

export interface ProductRepository {
  create(input: CreateProductRepositoryInput): Promise<Product>;

  findById(id: number): Promise<Product | null>;

  findByEstablishmentId(establishmentId: number): Promise<Product[]>;

  update(
    id: number,
    input: UpdateProductInput & { photoUrl?: string }
  ): Promise<Product | null>;

  delete(id: number): Promise<boolean>;
}