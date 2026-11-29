import { pool } from "../config/database";

import { UserRepositoryImpl } from "../repositories/userRepositoryImpl";
import { EstablishmentRepositoryImpl } from "../repositories/establishmentRepositoryImpl";
import { BusinessHoursRepositoryImpl } from "../repositories/businessHoursRepositoryImpl";
import { ProductRepositoryImpl } from "../repositories/productRepositoryImpl";

import { ScheduleService } from "../services/scheduleService";
import { AuthService } from "../services/authService";
import { EstablishmentService } from "../services/establishmentService";
import { BusinessHoursService } from "../services/businessHoursService";
import { ProductService } from "../services/productService";
import { CloudinaryService } from "../services/cloudinaryService";

import { createAuthController } from "../controllers/authController";
import { createEstablishmentController } from "../controllers/establishmentController";
import { createBusinessHoursController } from "../controllers/businessHoursController";
import { createProductController } from "../controllers/productController";

export function createAppContainer() {
  const userRepository = new UserRepositoryImpl(pool);
  const establishmentRepository = new EstablishmentRepositoryImpl(pool);
  const businessHoursRepository = new BusinessHoursRepositoryImpl(pool);
  const productRepository = new ProductRepositoryImpl(pool);

  const scheduleService = new ScheduleService();
  const imageStorage = new CloudinaryService();

  const authService = new AuthService(userRepository);

  const establishmentService = new EstablishmentService(
    establishmentRepository,
    businessHoursRepository,
    scheduleService,
    productRepository
  );

  const businessHoursService = new BusinessHoursService(
    businessHoursRepository,
    establishmentRepository
  );

  const productService = new ProductService(
    productRepository,
    establishmentRepository,
    imageStorage
  );

  const authController = createAuthController(authService);
  const establishmentController = createEstablishmentController(establishmentService);
  const businessHoursController = createBusinessHoursController(businessHoursService);
  const productController = createProductController(productService);

  return {
    authController,
    establishmentController,
    businessHoursController,
    productController
  };
}

export type AppContainer = ReturnType<typeof createAppContainer>;