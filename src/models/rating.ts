export interface RatingSummary {
  rating: number | null;
  ratingCount: number;
}

export interface RatingStatistics {
  establishmentAverage: number | null;
  establishmentCount: number;
  globalAverage: number | null;
  globalCount: number;
}