
import { ProductCategory } from "../models/product";
import { AppError } from "./appError";

const PRODUCT_CATEGORIES: ProductCategory[] = [
  "BEBIDAS",
  "ALIMENTOS",
  "POSTRES",
  "ANTOJITOS"
];

export function readProductCategory(value: unknown): ProductCategory {
  if (
    typeof value !== "string" ||
    !PRODUCT_CATEGORIES.includes(value as ProductCategory)
  ) {
    throw new AppError(400, "La categoría del producto no es válida");
  }

  return value as ProductCategory;
}

export function readProductPrice(value: unknown): number {
  const price =
    typeof value === "number"
      ? value
      : typeof value === "string" && value.trim() !== ""
        ? Number(value)
        : NaN;

  if (!Number.isFinite(price) || price <= 0 || price > 999999.99) {
    throw new AppError(400, "El precio debe ser un número mayor que cero y no superar 999999.99");
  }

  return Math.round(price * 100) / 100;
}

export function readBoolean(value: unknown, fieldName: string): boolean {
  if (typeof value === "boolean") {
    return value;
  }

  if (value === "true") {
    return true;
  }

  if (value === "false") {
    return false;
  }

  throw new AppError(400, `${fieldName} debe ser un valor booleano`);
}