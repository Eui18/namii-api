import { Router } from "express";
import { FavoriteController } from "../controllers/favoriteController";
import { authenticate, requireRole } from "../middlewares/authMiddleware";

export function createFavoriteRoutes(
  favoriteController: FavoriteController
): Router {
  const router = Router();

  router.use(authenticate, requireRole("CLIENTE"));

  router.get("/", favoriteController.getMyFavorites);

  router.post("/:establishmentId", favoriteController.add);

  router.delete("/:establishmentId", favoriteController.remove);

  return router;
}