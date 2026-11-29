import { Router } from "express";
import { ProductController } from "../controllers/productController";
import { authenticate, requireRole } from "../middlewares/authMiddleware";
import { uploadSinglePhoto } from "../middlewares/uploadMiddleware";

export function createProductRoutes(productController: ProductController): Router {
  const router = Router();

  router.post(
    "/",
    authenticate,
    requireRole("VENDEDOR"),
    uploadSinglePhoto,
    productController.create
  );

  router.get(
    "/my-products",
    authenticate,
    requireRole("VENDEDOR"),
    productController.getMyProducts
  );

  router.get(
    "/:id",
    authenticate,
    requireRole("VENDEDOR"),
    productController.getMyProduct
  );

  router.put(
    "/:id",
    authenticate,
    requireRole("VENDEDOR"),
    uploadSinglePhoto,
    productController.update
  );

  router.patch(
    "/:id/availability",
    authenticate,
    requireRole("VENDEDOR"),
    productController.setAvailability
  );

  router.delete(
    "/:id",
    authenticate,
    requireRole("VENDEDOR"),
    productController.remove
  );

  return router;
}