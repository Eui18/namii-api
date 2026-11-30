import { Establishment } from "../models/establishment";

export interface FavoriteRepository {
  add(userId: number, establishmentId: number): Promise<void>;
  remove(userId: number, establishmentId: number): Promise<void>;
  findByUserId(userId: number): Promise<Establishment[]>;
}