import { Request, Response } from "express";
import { getUserId } from "../middlewares/authMiddleware";
import { ProductService } from "../services/productService";
import { readOptionalText, readPositiveInteger, readRequiredText } from "../utils/validators";
import { readBoolean, readProductCategory, readProductPrice } from "../utils/productValidators";

export function createProductController(productService: ProductService) {
  async function create(req: Request, res: Response): Promise<void> {
    const sellerId = getUserId(res);
    const body: Record<string, unknown> = req.body ?? {};

    const created = await productService.create(
      sellerId,
      {
        name: readRequiredText(body.name, "el nombre del producto", 100),
        category: readProductCategory(body.category),
        description: readOptionalText(body.description, "la descripción", 255),
        price: readProductPrice(body.price),
        isAvailable: body.isAvailable === undefined ? true : readBoolean(body.isAvailable, "isAvailable")
      },
      req.file?.buffer
    );

    res.status(201).json(created);
  }

  async function getMyProducts(_req: Request, res: Response): Promise<void> {
    const sellerId = getUserId(res);
    const products = await productService.getMyProducts(sellerId);
    res.status(200).json(products);
  }

  async function getMyProduct(req: Request, res: Response): Promise<void> {
    const sellerId = getUserId(res);
    const productId = readPositiveInteger(req.params.id, "El identificador del producto");
    const product = await productService.getMyProduct(sellerId, productId);
    res.status(200).json(product);
  }

  async function update(req: Request, res: Response): Promise<void> {
    const sellerId = getUserId(res);
    const productId = readPositiveInteger(req.params.id, "El identificador del producto");
    const body: Record<string, unknown> = req.body ?? {};

    const result = await productService.update(
      sellerId,
      productId,
      {
        name:
          body.name !== undefined
            ? readRequiredText(body.name, "el nombre del producto", 100)
            : undefined,
        category: body.category !== undefined ? readProductCategory(body.category) : undefined,
        description:
          body.description !== undefined
            ? readOptionalText(body.description, "la descripción", 255)
            : undefined,
        price: body.price !== undefined ? readProductPrice(body.price) : undefined,
        isAvailable:
          body.isAvailable !== undefined ? readBoolean(body.isAvailable, "isAvailable") : undefined
      },
      req.file?.buffer
    );

    res.status(200).json({ ...result.product, warning: result.warning });
  }

  async function setAvailability(req: Request, res: Response): Promise<void> {
    const sellerId = getUserId(res);
    const productId = readPositiveInteger(req.params.id, "El identificador del producto");
    const body: Record<string, unknown> = req.body ?? {};

    const updated = await productService.setAvailability(
      sellerId,
      productId,
      readBoolean(body.isAvailable, "isAvailable")
    );

    res.status(200).json(updated);
  }

  async function remove(req: Request, res: Response): Promise<void> {
    const sellerId = getUserId(res);
    const productId = readPositiveInteger(req.params.id, "El identificador del producto");

    const result = await productService.delete(sellerId, productId);
    res.status(200).json(result);
  }

  async function getPublicMenu(req: Request, res: Response): Promise<void> {
    const establishmentId = readPositiveInteger(req.params.id, "El identificador del establecimiento");
    const products = await productService.getPublicMenu(establishmentId);
    res.status(200).json(products);
  }

  return { create, getMyProducts, getMyProduct, update, setAvailability, remove, getPublicMenu };
}

export type ProductController = ReturnType<typeof createProductController>;