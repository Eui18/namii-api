import { Router } from "express";
import { BusinessHoursController } from "../controllers/businessHoursController";
import { EstablishmentController } from "../controllers/establishmentController";
import { ProductController } from "../controllers/productController";
import { RatingController } from "../controllers/ratingController";
import { authenticate, requireRole } from "../middlewares/authMiddleware";

export function createEstablishmentRoutes(
  establishmentController: EstablishmentController,
  businessHoursController: BusinessHoursController,
  productController: ProductController,
  ratingController: RatingController
): Router {
  const router = Router();

  router.post(
    "/",
    authenticate,
    requireRole("VENDEDOR"),
    establishmentController.create
  );

  router.get(
    "/my-establishment",
    authenticate,
    requireRole("VENDEDOR"),
    establishmentController.getMyEstablishment
  );

  router.put(
    "/my-establishment",
    authenticate,
    requireRole("VENDEDOR"),
    establishmentController.updateMyEstablishment
  );

  router.put(
    "/my-establishment/hours",
    authenticate,
    requireRole("VENDEDOR"),
    businessHoursController.setMyEstablishmentHours
  );

  router.get("/", establishmentController.getPublicEstablishments);

  router.get(
    "/:id/rating",
    ratingController.getSummary
  );

  router.get(
    "/:id/my-rating",
    authenticate,
    requireRole("CLIENTE"),
    ratingController.getMyRating
  );

  router.put(
    "/:id/rating",
    authenticate,
    requireRole("CLIENTE"),
    ratingController.rate
  );

  router.get(
    "/:id/business-hours",
    businessHoursController.getByEstablishmentId
  );

  router.get(
    "/:id/products",
    productController.getPublicMenu
  );

  router.get(
    "/:id",
    establishmentController.getPublicDetail
  );

  return router;
}