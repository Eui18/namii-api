import { pool } from "../config/database";

import { UserRepositoryImpl } from "../repositories/userRepositoryImpl";
import { EstablishmentRepositoryImpl } from "../repositories/establishmentRepositoryImpl";
import { BusinessHoursRepositoryImpl } from "../repositories/businessHoursRepositoryImpl";
import { ProductRepositoryImpl } from "../repositories/productRepositoryImpl";
import { FavoriteRepositoryImpl } from "../repositories/favoriteRepositoryImpl";
import { RatingRepositoryImpl } from "../repositories/ratingRepositoryImpl";
import { ContactMessageRepositoryImpl } from "../repositories/contactMessageRepositoryImpl";

import { ScheduleService } from "../services/scheduleService";
import { AuthService } from "../services/authService";
import { UserService } from "../services/userService";
import { EstablishmentService } from "../services/establishmentService";
import { BusinessHoursService } from "../services/businessHoursService";
import { ProductService } from "../services/productService";
import { CloudinaryService } from "../services/cloudinaryService";
import { FavoriteService } from "../services/favoriteService";
import { RatingService } from "../services/ratingService";
import { ContactMessageService } from "../services/contactMessageService";

import { createAuthController } from "../controllers/authController";
import { createUserController } from "../controllers/userController";
import { createEstablishmentController } from "../controllers/establishmentController";
import { createBusinessHoursController } from "../controllers/businessHoursController";
import { createProductController } from "../controllers/productController";
import { createFavoriteController } from "../controllers/favoriteController";
import { createRatingController } from "../controllers/ratingController";
import { createContactMessageController } from "../controllers/contactMessageController";

export function createAppContainer() {
  const userRepository = new UserRepositoryImpl(pool);
  const establishmentRepository = new EstablishmentRepositoryImpl(pool);
  const businessHoursRepository = new BusinessHoursRepositoryImpl(pool);
  const productRepository = new ProductRepositoryImpl(pool);
  const favoriteRepository = new FavoriteRepositoryImpl(pool);
  const ratingRepository = new RatingRepositoryImpl(pool);
  const contactMessageRepository = new ContactMessageRepositoryImpl(pool);

  const scheduleService = new ScheduleService();
  const imageStorage = new CloudinaryService();

  const authService = new AuthService(userRepository);
  const userService = new UserService(userRepository);

  const establishmentService = new EstablishmentService(
    establishmentRepository,
    businessHoursRepository,
    scheduleService,
    productRepository,
    imageStorage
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

  const favoriteService = new FavoriteService(
    favoriteRepository,
    establishmentRepository
  );

  const ratingService = new RatingService(
    ratingRepository,
    establishmentRepository
  );

  const contactMessageService = new ContactMessageService(
    contactMessageRepository,
    establishmentRepository
  );

  const authController = createAuthController(authService);
  const userController = createUserController(userService);
  const establishmentController = createEstablishmentController(establishmentService);
  const businessHoursController = createBusinessHoursController(businessHoursService);
  const productController = createProductController(productService);
  const favoriteController = createFavoriteController(favoriteService);
  const ratingController = createRatingController(ratingService);
  const contactMessageController = createContactMessageController(contactMessageService);

  return {
    authController,
    userController,
    establishmentController,
    businessHoursController,
    productController,
    favoriteController,
    ratingController,
    contactMessageController
  };
}

export type AppContainer = ReturnType<typeof createAppContainer>;