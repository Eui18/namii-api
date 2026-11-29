
import { Pool, ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { Product, ProductCategory } from "../models/product";
import { UpdateProductInput } from "../dtos/productDto";
import {
  CreateProductRepositoryInput,
  ProductRepository
} from "./productRepository";

interface ProductRow extends RowDataPacket {
  id: number;
  establishment_id: number;
  name: string;
  description: string | null;
  price: string | number;
  category: ProductCategory;
  is_available: number | boolean;
  photo_url: string;
  created_at: Date;
  updated_at: Date;
}

const PRODUCT_COLUMNS = `
  id,
  establishment_id,
  name,
  description,
  price,
  category,
  is_available,
  photo_url,
  created_at,
  updated_at
`;

function mapProduct(row: ProductRow): Product {
  return {
    id: row.id,
    establishmentId: row.establishment_id,
    name: row.name,
    description: row.description,
    price: Number(row.price),
    category: row.category,
    isAvailable: Boolean(row.is_available),
    photoUrl: row.photo_url,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

export class ProductRepositoryImpl implements ProductRepository {
  constructor(private readonly pool: Pool) {}

  async create(input: CreateProductRepositoryInput): Promise<Product> {
    const [result] = await this.pool.execute<ResultSetHeader>(
      `INSERT INTO products (
        establishment_id,
        name,
        description,
        price,
        category,
        is_available,
        photo_url
      ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        input.establishmentId,
        input.name,
        input.description ?? null,
        input.price,
        input.category,
        input.isAvailable,
        input.photoUrl
      ]
    );

    const created = await this.findById(result.insertId);

    if (created === null) {
      throw new Error("No se pudo recuperar el producto creado");
    }

    return created;
  }

  async findById(id: number): Promise<Product | null> {
    const [rows] = await this.pool.execute<ProductRow[]>(
      `SELECT ${PRODUCT_COLUMNS}
       FROM products
       WHERE id = ?
       LIMIT 1`,
      [id]
    );

    return rows.length > 0 ? mapProduct(rows[0]) : null;
  }

  async findByEstablishmentId(establishmentId: number): Promise<Product[]> {
    const [rows] = await this.pool.execute<ProductRow[]>(
      `SELECT ${PRODUCT_COLUMNS}
       FROM products
       WHERE establishment_id = ?
       ORDER BY created_at DESC, id DESC`,
      [establishmentId]
    );

    return rows.map(mapProduct);
  }

  async update(
    id: number,
    input: UpdateProductInput & { photoUrl?: string }
  ): Promise<Product | null> {
    const fields: string[] = [];
    const values: (string | number | boolean | null)[] = [];

    if (input.name !== undefined) {
      fields.push("name = ?");
      values.push(input.name);
    }

    if (input.description !== undefined) {
      fields.push("description = ?");
      values.push(input.description);
    }

    if (input.price !== undefined) {
      fields.push("price = ?");
      values.push(input.price);
    }

    if (input.category !== undefined) {
      fields.push("category = ?");
      values.push(input.category);
    }

    if (input.isAvailable !== undefined) {
      fields.push("is_available = ?");
      values.push(input.isAvailable);
    }

    if (input.photoUrl !== undefined) {
      fields.push("photo_url = ?");
      values.push(input.photoUrl);
    }

    if (fields.length === 0) {
      return this.findById(id);
    }

    values.push(id);

    await this.pool.execute<ResultSetHeader>(
      `UPDATE products
       SET ${fields.join(", ")}
       WHERE id = ?`,
      values
    );

    return this.findById(id);
  }

  async delete(id: number): Promise<boolean> {
    const [result] = await this.pool.execute<ResultSetHeader>(
      "DELETE FROM products WHERE id = ?",
      [id]
    );

    return result.affectedRows > 0;
  }
}