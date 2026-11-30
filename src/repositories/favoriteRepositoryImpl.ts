import { Pool, ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { Establishment, EstablishmentCategory } from "../models/establishment";
import { FavoriteRepository } from "./favoriteRepository";

interface FavoriteEstablishmentRow extends RowDataPacket {
  id: number;
  owner_id: number;
  name: string;
  category: EstablishmentCategory;
  description: string | null;
  phone: string;
  address: string;
  latitude: number | string;
  longitude: number | string;
  cover_photo_url: string | null;
  created_at: Date;
  updated_at: Date;
}

function toEstablishment(row: FavoriteEstablishmentRow): Establishment {
  return {
    id: row.id,
    ownerId: row.owner_id,
    name: row.name,
    category: row.category,
    description: row.description,
    phone: row.phone,
    address: row.address,
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    coverPhotoUrl: row.cover_photo_url,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

export class FavoriteRepositoryImpl implements FavoriteRepository {
  constructor(private readonly pool: Pool) {}

  async add(userId: number, establishmentId: number): Promise<void> {
    await this.pool.execute<ResultSetHeader>(
      `INSERT IGNORE INTO favorites (user_id, establishment_id)
       VALUES (?, ?)`,
      [userId, establishmentId]
    );
  }

  async remove(userId: number, establishmentId: number): Promise<void> {
    await this.pool.execute<ResultSetHeader>(
      `DELETE FROM favorites
       WHERE user_id = ? AND establishment_id = ?`,
      [userId, establishmentId]
    );
  }

  async findByUserId(userId: number): Promise<Establishment[]> {
    const [rows] = await this.pool.query<FavoriteEstablishmentRow[]>(
      `SELECT
         e.id,
         e.owner_id,
         e.name,
         e.category,
         e.description,
         e.phone,
         e.address,
         e.latitude,
         e.longitude,
         e.cover_photo_url,
         e.created_at,
         e.updated_at
       FROM favorites f
       INNER JOIN establishments e
         ON e.id = f.establishment_id
       WHERE f.user_id = ?
       ORDER BY f.created_at DESC`,
      [userId]
    );

    return rows.map(toEstablishment);
  }
}