import { rateLimit } from "express-rate-limit";

export const contactRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: "Has enviado demasiados mensajes. Inténtalo de nuevo en 15 minutos."
  }
});