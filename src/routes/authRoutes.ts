import { Router } from "express";
import { AuthController } from "../controllers/authController";
import { loginRateLimit } from "../middlewares/authRateLimit";

export function createAuthRoutes(
  controller: AuthController
): Router {
  const router = Router();

  router.post("/client/register", controller.registerClient);
  router.post("/client/login", loginRateLimit, controller.loginClient);

  router.post("/seller/register", controller.registerSeller);
  router.post("/seller/login", loginRateLimit, controller.loginSeller);

  return router;
}