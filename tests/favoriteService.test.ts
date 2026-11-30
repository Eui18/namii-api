import { test } from "node:test";
import assert from "node:assert/strict";

import { FavoriteService } from "../src/services/favoriteService";
import { FavoriteRepository } from "../src/repositories/favoriteRepository";
import { Establishment } from "../src/models/establishment";
import { MockEstablishmentRepository } from "./mocks";
import { AppError } from "../src/utils/appError";

class MockFavoriteRepository implements FavoriteRepository {
  private favorites = new Map<number, Set<number>>();

  async add(userId: number, establishmentId: number): Promise<void> {
    const userFavorites = this.favorites.get(userId) ?? new Set<number>();
    userFavorites.add(establishmentId);
    this.favorites.set(userId, userFavorites);
  }

  async remove(userId: number, establishmentId: number): Promise<void> {
    this.favorites.get(userId)?.delete(establishmentId);
  }

  async findByUserId(userId: number): Promise<Establishment[]> {
    const ids = this.favorites.get(userId) ?? new Set<number>();
    return Array.from(ids).map((id) => ({
      id,
      ownerId: 1,
      name: `Establecimiento ${id}`,
      category: "CAFETERIAS",
      description: null,
      phone: "9611234567",
      address: "Centro",
      latitude: 16.75,
      longitude: -93.11,
      coverPhotoUrl: null,
      createdAt: new Date(),
      updatedAt: new Date()
    }));
  }
}

async function createFavoriteService() {
  const establishmentRepository = new MockEstablishmentRepository();
  const favoriteRepository = new MockFavoriteRepository();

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

  const service = new FavoriteService(
    favoriteRepository,
    establishmentRepository
  );

  return { service, establishment };
}

test("FavoriteService: agrega un establecimiento a favoritos", async () => {
  const { service, establishment } = await createFavoriteService();

  await service.add(10, establishment.id);

  const favorites = await service.getMyFavorites(10);

  assert.equal(favorites.length, 1);
  assert.equal(favorites[0].id, establishment.id);
});

test("FavoriteService: elimina un establecimiento de favoritos", async () => {
  const { service, establishment } = await createFavoriteService();

  await service.add(10, establishment.id);
  await service.remove(10, establishment.id);

  const favorites = await service.getMyFavorites(10);

  assert.equal(favorites.length, 0);
});

test("FavoriteService: no permite agregar un establecimiento inexistente", async () => {
  const { service } = await createFavoriteService();

  await assert.rejects(
    service.add(10, 999),
    (error: unknown) => {
      assert.ok(error instanceof AppError);
      assert.equal(error.statusCode, 404);
      return true;
    }
  );
});

test("FavoriteService: los favoritos pertenecen a cada usuario", async () => {
  const { service, establishment } = await createFavoriteService();

  await service.add(10, establishment.id);

  const user10Favorites = await service.getMyFavorites(10);
  const user20Favorites = await service.getMyFavorites(20);

  assert.equal(user10Favorites.length, 1);
  assert.equal(user20Favorites.length, 0);
});