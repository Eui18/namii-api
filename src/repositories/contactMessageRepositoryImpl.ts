import { Pool, ResultSetHeader } from "mysql2/promise";
import { ContactMessage } from "../models/contactMessage";
import {
  ContactMessageRepository,
  CreateContactMessageData
} from "./contactMessageRepository";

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
}