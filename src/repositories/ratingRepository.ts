import { RatingStatistics } from "../models/rating";

export interface RatingRepository {
  save(userId: number, establishmentId: number, stars: number): Promise<void>;

  findByUserAndEstablishment(
    userId: number,
    establishmentId: number
  ): Promise<number | null>;

  getStatistics(establishmentId: number): Promise<RatingStatistics>;
}