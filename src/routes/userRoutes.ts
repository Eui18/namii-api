import { Router } from "express";
import { UserController } from "../controllers/userController";
import { authenticate } from "../middlewares/authMiddleware";

export function createUserRoutes(controller: UserController): Router {
  const router = Router();

  router.get("/me", authenticate, controller.getMe);

  return router;
}
