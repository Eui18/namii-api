import { Pool, ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { RatingStatistics } from "../models/rating";
import { RatingRepository } from "./ratingRepository";

interface RatingRow extends RowDataPacket {
  stars: number;
}

interface RatingStatisticsRow extends RowDataPacket {
  establishment_average: number | string | null;
  establishment_count: number;
  global_average: number | string | null;
  global_count: number;
}

export class RatingRepositoryImpl implements RatingRepository {
  constructor(private readonly pool: Pool) {}

  async save(
    userId: number,
    establishmentId: number,
    stars: number
  ): Promise<void> {
    await this.pool.execute<ResultSetHeader>(
      `INSERT INTO ratings (user_id, establishment_id, stars)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE
         stars = VALUES(stars),
         updated_at = CURRENT_TIMESTAMP`,
      [userId, establishmentId, stars]
    );
  }

  async findByUserAndEstablishment(
    userId: number,
    establishmentId: number
  ): Promise<number | null> {
    const [rows] = await this.pool.query<RatingRow[]>(
      `SELECT stars
       FROM ratings
       WHERE user_id = ? AND establishment_id = ?
       LIMIT 1`,
      [userId, establishmentId]
    );

    return rows.length === 0 ? null : Number(rows[0].stars);
  }

  async getStatistics(establishmentId: number): Promise<RatingStatistics> {
    const [rows] = await this.pool.query<RatingStatisticsRow[]>(
      `SELECT
         (
           SELECT AVG(stars)
           FROM ratings
           WHERE establishment_id = ?
         ) AS establishment_average,
         (
           SELECT COUNT(*)
           FROM ratings
           WHERE establishment_id = ?
         ) AS establishment_count,
         (
           SELECT AVG(stars)
           FROM ratings
         ) AS global_average,
         (
           SELECT COUNT(*)
           FROM ratings
         ) AS global_count`,
      [establishmentId, establishmentId]
    );

    const row = rows[0];

    return {
      establishmentAverage:
        row.establishment_average === null
          ? null
          : Number(row.establishment_average),
      establishmentCount: Number(row.establishment_count),
      globalAverage:
        row.global_average === null
          ? null
          : Number(row.global_average),
      globalCount: Number(row.global_count)
    };
  }
}