import { Request, Response } from "express";
import { RatingService } from "../services/ratingService";
import { getUserId } from "../middlewares/authMiddleware";
import { readPositiveInteger } from "../utils/validators";
import {
  toRatingResponse,
  toMyRatingResponse,
  toSaveRatingResponse
} from "../dtos/ratingDto";

export function createRatingController(ratingService: RatingService) {
  async function getSummary(
    req: Request,
    res: Response
  ): Promise<void> {
    const establishmentId = readPositiveInteger(
      req.params.id,
      "El identificador del establecimiento"
    );

    const summary = await ratingService.getSummary(establishmentId);

    res.status(200).json(toRatingResponse(summary));
  }

  async function getMyRating(
    req: Request,
    res: Response
  ): Promise<void> {
    const userId = getUserId(res);
    const establishmentId = readPositiveInteger(
      req.params.id,
      "El identificador del establecimiento"
    );

    const rating = await ratingService.getMyRating(
      userId,
      establishmentId
    );

    res.status(200).json(toMyRatingResponse(rating.stars));
  }

  async function rate(
    req: Request,
    res: Response
  ): Promise<void> {
    const userId = getUserId(res);
    const establishmentId = readPositiveInteger(
      req.params.id,
      "El identificador del establecimiento"
    );

    await ratingService.rate(
      userId,
      establishmentId,
      req.body?.stars
    );

    const summary = await ratingService.getSummary(establishmentId);

    res.status(200).json(toSaveRatingResponse(summary));
  }

  return {
    getSummary,
    getMyRating,
    rate
  };
}

export type RatingController = ReturnType<typeof createRatingController>;