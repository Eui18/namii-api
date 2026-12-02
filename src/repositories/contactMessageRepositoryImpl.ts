import { Pool, ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { ContactMessage } from "../models/contactMessage";
import {
  ContactMessageRepository,
  CreateContactMessageData
} from "./contactMessageRepository";

interface ContactMessageRow extends RowDataPacket {
  id: number;
  establishment_id: number;
  user_id: number;
  name: string;
  email: string;
  message: string;
  created_at: Date;
}

interface CountRow extends RowDataPacket {
  total: number;
}

function toContactMessage(row: ContactMessageRow): ContactMessage {
  return {
    id: row.id,
    establishmentId: row.establishment_id,
    userId: row.user_id,
    name: row.name,
    email: row.email,
    message: row.message,
    createdAt: row.created_at
  };
}

export class ContactMessageRepositoryImpl implements ContactMessageRepository {
  constructor(private readonly pool: Pool) {}

  async create(data: CreateContactMessageData): Promise<ContactMessage> {
    const createdAt = new Date();

    const [result] = await this.pool.execute<ResultSetHeader>(
      `INSERT INTO contact_messages
         (establishment_id, user_id, name, email, message, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        data.establishmentId,
        data.userId,
        data.name,
        data.email,
        data.message,
        createdAt
      ]
    );

    return {
      id: result.insertId,
      establishmentId: data.establishmentId,
      userId: data.userId,
      name: data.name,
      email: data.email,
      message: data.message,
      createdAt
    };
  }

  async findByEstablishmentId(
    establishmentId: number,
    limit: number,
    offset: number
  ): Promise<ContactMessage[]> {
    const [rows] = await this.pool.query<ContactMessageRow[]>(
      `SELECT id, establishment_id, user_id, name, email, message, created_at
         FROM contact_messages
        WHERE establishment_id = ?
        ORDER BY created_at DESC, id DESC
        LIMIT ? OFFSET ?`,
      [establishmentId, limit, offset]
    );

    return rows.map(toContactMessage);
  }

  async countByEstablishmentId(establishmentId: number): Promise<number> {
    const [rows] = await this.pool.query<CountRow[]>(
      "SELECT COUNT(*) AS total FROM contact_messages WHERE establishment_id = ?",
      [establishmentId]
    );

    return Number(rows[0]?.total ?? 0);
  }
}
