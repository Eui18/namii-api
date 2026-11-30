import { Establishment } from "../models/establishment";
import { EstablishmentRepository } from "../repositories/establishmentRepository";
import { FavoriteRepository } from "../repositories/favoriteRepository";
import { AppError } from "../utils/appError";

export class FavoriteService {
  constructor(
    private readonly favoriteRepository: FavoriteRepository,
    private readonly establishmentRepository: EstablishmentRepository
  ) {}

  async add(userId: number, establishmentId: number): Promise<void> {
    const establishment =
      await this.establishmentRepository.findById(establishmentId);

    if (!establishment) {
      throw new AppError(404, "Establecimiento no encontrado");
    }

    await this.favoriteRepository.add(userId, establishmentId);
  }

  async remove(userId: number, establishmentId: number): Promise<void> {
    const establishment = await this.establishmentRepository.findById(establishmentId);

    if (!establishment) {
      throw new AppError(404, "Establecimiento no encontrado");
    }

    await this.favoriteRepository.remove(userId, establishmentId);
  }

  async getMyFavorites(userId: number): Promise<Omit<Establishment, "ownerId">[]> {
    const favorites = await this.favoriteRepository.findByUserId(userId);

    return favorites.map((establishment) => {
        const { ownerId, ...publicEstablishment } = establishment;
        return publicEstablishment;
    });
  }
}