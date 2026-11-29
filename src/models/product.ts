export const PRODUCT_CATEGORIES = [
  "BEBIDAS",
  "ALIMENTOS",
  "POSTRES",
  "ANTOJITOS"
] as const;

export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];

export interface Product {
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