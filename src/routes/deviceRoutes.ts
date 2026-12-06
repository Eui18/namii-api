import { Router } from "express";
import { DeviceController } from "../controllers/deviceController";
import { authenticate, requireRole } from "../middlewares/authMiddleware";

export function createDeviceRoutes(controller: DeviceController): Router {
  const router = Router();

  router.use(authenticate, requireRole("VENDEDOR"));
  router.put("/token", controller.register);
  router.delete("/token", controller.unregister);

  return router;
}