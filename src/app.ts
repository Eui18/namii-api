import express, { NextFunction, Request, Response } from "express";
import { env } from "./config/env";
import { createAppContainer } from "./container/appContainer";
import { errorHandler } from "./middlewares/errorHandler";
import { createAuthRoutes } from "./routes/authRoutes";
import { createUserRoutes } from "./routes/userRoutes";
import { createEstablishmentRoutes } from "./routes/establishmentRoutes";
import { createProductRoutes } from "./routes/productRoutes";
import { createFavoriteRoutes } from "./routes/favoriteRoutes";
import { createDeviceRoutes } from "./routes/deviceRoutes";

import { AppError } from "./utils/appError";

export function createApp() {
  const app = express();
  const container = createAppContainer();

  if (env.trustProxy) {
    app.set("trust proxy", 1);
  }
  app.disable("x-powered-by");
  app.use(express.json({ limit: "50kb" }));

  app.get("/api/health", (_req: Request, res: Response) => {
    res.status(200).json({
      status: "ok",
      timestamp: new Date().toISOString()
    });
  });

  app.use(
    "/api/auth",
    createAuthRoutes(container.authController)
  );

  app.use(
    "/api/users",
    createUserRoutes(container.userController)
  );

  app.use(
    "/api/establishments",
    createEstablishmentRoutes(
      container.establishmentController,
      container.businessHoursController,
      container.productController,
      container.ratingController,
      container.contactMessageController
    )
  );

  app.use(
    "/api/products",
    createProductRoutes(container.productController)
  );

  app.use(
    "/api/favorites",
    createFavoriteRoutes(container.favoriteController)
  );

  app.use(
    "/api/devices",
    createDeviceRoutes(container.deviceController)
  );

  app.use((_req: Request, _res: Response, next: NextFunction) => {
    next(new AppError(404, "Ruta no encontrada"));
  });

  app.use(errorHandler);

  return app;
}

export default createApp();