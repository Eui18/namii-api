import { Router } from "express";
import { ContactMessageController } from "../controllers/contactMessageController";
import { BusinessHoursController } from "../controllers/businessHoursController";
import { EstablishmentController } from "../controllers/establishmentController";
import { ProductController } from "../controllers/productController";
import { RatingController } from "../controllers/ratingController";
import { authenticate, requireRole } from "../middlewares/authMiddleware";
import { contactRateLimit } from "../middlewares/contactRateLimit";
import { uploadSinglePhoto } from "../middlewares/uploadMiddleware";

export function createEstablishmentRoutes(
  establishmentController: EstablishmentController,
  businessHoursController: BusinessHoursController,
  productController: ProductController,
  ratingController: RatingController,
  contactMessageController: ContactMessageController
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
    "/my-establishment/cover-photo",
    authenticate,
    requireRole("VENDEDOR"),
    uploadSinglePhoto,
    establishmentController.uploadCoverPhoto
  );

  router.delete(
    "/my-establishment/cover-photo",
    authenticate,
    requireRole("VENDEDOR"),
    establishmentController.removeCoverPhoto
  );

  router.get(
    "/my-establishment/contact-messages",
    authenticate,
    requireRole("VENDEDOR"),
    contactMessageController.listMine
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

  router.post(
    "/:id/contact-messages",
    authenticate,
    requireRole("CLIENTE"),
    contactRateLimit,
    contactMessageController.create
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