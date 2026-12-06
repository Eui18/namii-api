import { Pool, ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { DevicePlatform } from "../models/deviceToken";
import { AppError } from "../utils/appError";
import { DeviceTokenRepository } from "./deviceTokenRepository";

const MAX_DEVICES_PER_USER = 5;

interface IdRow extends RowDataPacket {
  id: number;
}

interface TokenRow extends RowDataPacket {
  token: string;
}

export class DeviceTokenRepositoryImpl implements DeviceTokenRepository {
  constructor(private readonly pool: Pool) {}

  async upsert(
    userId: number,
    token: string,
    platform: DevicePlatform
  ): Promise<void> {
    const connection = await this.pool.getConnection();
    try {
      await connection.beginTransaction();

      // Bloquea la fila del usuario: serializa los registros concurrentes
      // del mismo vendedor para que el límite no pueda superarse.
      const [userRows] = await connection.query<IdRow[]>(
        "SELECT id FROM users WHERE id = ? FOR UPDATE",
        [userId]
      );

      if (userRows.length === 0) {
        throw new AppError(404, "Usuario no encontrado");
      }

      await connection.execute(
        "INSERT INTO device_tokens (user_id, token, platform) " +
          "VALUES (?, ?, ?) " +
          "ON DUPLICATE KEY UPDATE " +
          "user_id = VALUES(user_id), " +
          "platform = VALUES(platform), " +
          "updated_at = CURRENT_TIMESTAMP(3)",
        [userId, token, platform]
      );

      const keepOthers = MAX_DEVICES_PER_USER - 1;

      const [recentRows] = await connection.query<IdRow[]>(
        "SELECT id FROM device_tokens " +
          "WHERE user_id = ? AND token <> ? " +
          "ORDER BY updated_at DESC, id DESC " +
          "LIMIT " + keepOthers,
        [userId, token]
      );

      if (recentRows.length === 0) {
        await connection.execute(
          "DELETE FROM device_tokens WHERE user_id = ? AND token <> ?",
          [userId, token]
        );
      } else {
        const keepIds = recentRows.map((row) => row.id);
        const placeholders = keepIds.map(() => "?").join(", ");
        await connection.execute(
          "DELETE FROM device_tokens " +
            "WHERE user_id = ? AND token <> ? AND id NOT IN (" + placeholders + ")",
          [userId, token, ...keepIds]
        );
      }

      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  async deleteByUserAndToken(userId: number, token: string): Promise<number> {
    const [result] = await this.pool.execute<ResultSetHeader>(
      "DELETE FROM device_tokens WHERE user_id = ? AND token = ?",
      [userId, token]
    );

    return result.affectedRows;
  }

  async findTokensByUserId(userId: number): Promise<string[]> {
    const [rows] = await this.pool.query<TokenRow[]>(
      "SELECT token FROM device_tokens " +
        "WHERE user_id = ? " +
        "ORDER BY updated_at DESC, id DESC",
      [userId]
    );

    return rows.map((row) => row.token);
  }

  async deleteTokens(tokens: string[]): Promise<void> {
    if (tokens.length === 0) {
      return;
    }

    const placeholders = tokens.map(() => "?").join(", ");
    await this.pool.execute(
      "DELETE FROM device_tokens WHERE token IN (" + placeholders + ")",
      tokens
    );
  }
}