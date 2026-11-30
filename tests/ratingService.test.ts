import { test } from "node:test";
import assert from "node:assert/strict";

import { RatingService } from "../src/services/ratingService";
import { RatingRepository } from "../src/repositories/ratingRepository";
import { RatingStatistics } from "../src/models/rating";
import { MockEstablishmentRepository } from "./mocks";
import { AppError } from "../src/utils/appError";

class MockRatingRepository implements RatingRepository {
  private ratings = new Map<string, number>();

  statistics: RatingStatistics = {
    establishmentAverage: 5,
    establishmentCount: 1,
    globalAverage: 4,
    globalCount: 1
  };

  async save(
    userId: number,
    establishmentId: number,
    stars: number
  ): Promise<void> {
    this.ratings.set(`${userId}-${establishmentId}`, stars);
  }

  async findByUserAndEstablishment(
    userId: number,
    establishmentId: number
  ): Promise<number | null> {
    return this.ratings.get(`${userId}-${establishmentId}`) ?? null;
  }

  async getStatistics(): Promise<RatingStatistics> {
    return { ...this.statistics };
  }
}

async function createRatingService() {
  const establishmentRepository = new MockEstablishmentRepository();
  const ratingRepository = new MockRatingRepository();

  const establishment = await establishmentRepository.create({
    ownerId: 1,
    name: "Café de prueba",
    category: "CAFETERIAS",
    description: null,
    phone: "9611234567",
    address: "Centro",
    latitude: 16.75,
    longitude: -93.11,
    coverPhotoUrl: null
  });

  const service = new RatingService(
    ratingRepository,
    establishmentRepository
  );

  return {
    service,
    ratingRepository,
    establishment
  };
}

test("RatingService: guarda una calificación válida", async () => {
  const { service, establishment } = await createRatingService();

  await service.rate(10, establishment.id, 5);

  const result = await service.getMyRating(10, establishment.id);

  assert.equal(result.stars, 5);
});

test("RatingService: actualiza la calificación del mismo usuario", async () => {
  const { service, establishment } = await createRatingService();

  await service.rate(10, establishment.id, 5);
  await service.rate(10, establishment.id, 3);

  const result = await service.getMyRating(10, establishment.id);

  assert.equal(result.stars, 3);
});

test("RatingService: rechaza calificaciones fuera del rango de 1 a 5", async () => {
  const { service, establishment } = await createRatingService();

  await assert.rejects(
    service.rate(10, establishment.id, 6),
    (error: unknown) => {
      assert.ok(error instanceof AppError);
      assert.equal(error.statusCode, 400);
      return true;
    }
  );

  await assert.rejects(
    service.rate(10, establishment.id, 0),
    (error: unknown) => {
      assert.ok(error instanceof AppError);
      assert.equal(error.statusCode, 400);
      return true;
    }
  );
});

test("RatingService: rechaza calificaciones que no sean enteros", async () => {
  const { service, establishment } = await createRatingService();

  await assert.rejects(
    service.rate(10, establishment.id, 4.5),
    (error: unknown) => {
      assert.ok(error instanceof AppError);
      assert.equal(error.statusCode, 400);
      return true;
    }
  );
});

test("RatingService: calcula el promedio bayesiano", async () => {
  const { service, establishment } = await createRatingService();

  const result = await service.getSummary(establishment.id);

  // (1 / 6) * 5 + (5 / 6) * 4 = 4.1666...
  assert.equal(result.rating, 4.17);
  assert.equal(result.ratingCount, 1);
});

test("RatingService: devuelve null cuando no existen calificaciones", async () => {
  const { service, ratingRepository, establishment } =
    await createRatingService();

  ratingRepository.statistics = {
    establishmentAverage: null,
    establishmentCount: 0,
    globalAverage: null,
    globalCount: 0
  };

  const result = await service.getSummary(establishment.id);

  assert.equal(result.rating, null);
  assert.equal(result.ratingCount, 0);
});

test("RatingService: devuelve 404 para un establecimiento inexistente", async () => {
  const { service } = await createRatingService();

  await assert.rejects(
    service.getSummary(999),
    (error: unknown) => {
      assert.ok(error instanceof AppError);
      assert.equal(error.statusCode, 404);
      return true;
    }
  );
});