import { RatingSummary } from "../models/rating";

export interface RatingResponseDto {
  rating: number | null;
  ratingCount: number;
}

export interface MyRatingResponseDto {
  stars: number | null;
}

export interface SaveRatingResponseDto extends RatingResponseDto {
  message: string;
}

export function toRatingResponse(
  summary: RatingSummary
): RatingResponseDto {
  return {
    rating: summary.rating,
    ratingCount: summary.ratingCount
  };
}

export function toMyRatingResponse(
  stars: number | null
): MyRatingResponseDto {
  return { stars };
}

export function toSaveRatingResponse(
  summary: RatingSummary
): SaveRatingResponseDto {
  return {
    message: "Calificación guardada correctamente",
    ...toRatingResponse(summary)
  };
}