import { Request, Response } from "express";
import { FavoriteService } from "../services/favoriteService";
import { getUserId } from "../middlewares/authMiddleware";
import { readPositiveInteger } from "../utils/validators";

export function createFavoriteController(
  favoriteService: FavoriteService
) {
  async function getMyFavorites(
    _req: Request,
    res: Response
  ): Promise<void> {
    const userId = getUserId(res);
    const favorites = await favoriteService.getMyFavorites(userId);

    res.status(200).json(favorites);
  }

  async function add(
    req: Request,
    res: Response
  ): Promise<void> {
    const userId = getUserId(res);
    const establishmentId = readPositiveInteger(
      req.params.establishmentId,
      "El identificador del establecimiento"
    );

    await favoriteService.add(userId, establishmentId);

    res.status(200).json({
      message: "Establecimiento agregado a favoritos",
      isFavorite: true
    });
  }

  async function remove(
    req: Request,
    res: Response
  ): Promise<void> {
    const userId = getUserId(res);
    const establishmentId = readPositiveInteger(
      req.params.establishmentId,
      "El identificador del establecimiento"
    );

    await favoriteService.remove(userId, establishmentId);

    res.status(200).json({
      message: "Establecimiento eliminado de favoritos",
      isFavorite: false
    });
  }

  return {
    getMyFavorites,
    add,
    remove
  };
}

export type FavoriteController = ReturnType<typeof createFavoriteController>;