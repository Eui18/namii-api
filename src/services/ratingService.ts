import { RatingSummary } from "../models/rating";
import { EstablishmentRepository } from "../repositories/establishmentRepository";
import { RatingRepository } from "../repositories/ratingRepository";
import { AppError } from "../utils/appError";

const PRIOR_RATING_COUNT = 5;

export class RatingService {
  constructor(
    private readonly ratingRepository: RatingRepository,
    private readonly establishmentRepository: EstablishmentRepository
  ) {}

  async rate(
    userId: number,
    establishmentId: number,
    stars: unknown
  ): Promise<void> {
    const establishment =
      await this.establishmentRepository.findById(establishmentId);

    if (!establishment) {
      throw new AppError(404, "Establecimiento no encontrado");
    }

    if (
      typeof stars !== "number" ||
      !Number.isInteger(stars) ||
      stars < 1 ||
      stars > 5
    ) {
      throw new AppError(400, "La calificación debe ser un número entero entre 1 y 5");
    }

    await this.ratingRepository.save(userId, establishmentId, stars);
  }

  async getMyRating(
    userId: number,
    establishmentId: number
  ): Promise<{ stars: number | null }> {
    const establishment =
      await this.establishmentRepository.findById(establishmentId);

    if (!establishment) {
      throw new AppError(404, "Establecimiento no encontrado");
    }

    const stars =
      await this.ratingRepository.findByUserAndEstablishment(
        userId,
        establishmentId
      );

    return { stars };
  }

  async getSummary(establishmentId: number): Promise<RatingSummary> {
    const establishment =
      await this.establishmentRepository.findById(establishmentId);

    if (!establishment) {
      throw new AppError(404, "Establecimiento no encontrado");
    }

    const statistics =
      await this.ratingRepository.getStatistics(establishmentId);

    if (
      statistics.establishmentCount === 0 ||
      statistics.establishmentAverage === null ||
      statistics.globalAverage === null
    ) {
      return {
        rating: null,
        ratingCount: 0
      };
    }

    const count = statistics.establishmentCount;
    const average = statistics.establishmentAverage;
    const globalAverage = statistics.globalAverage;

    const adjustedRating =
      (count / (count + PRIOR_RATING_COUNT)) * average +
      (PRIOR_RATING_COUNT / (count + PRIOR_RATING_COUNT)) * globalAverage;

    return {
      rating: Math.round(adjustedRating * 100) / 100,
      ratingCount: count
    };
  }
}