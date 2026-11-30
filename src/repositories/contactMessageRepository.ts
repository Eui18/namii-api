import { ContactMessage } from "../models/contactMessage";

export interface CreateContactMessageData {
  establishmentId: number;
  userId: number;
  name: string;
  email: string;
  message: string;
}

export interface ContactMessageRepository {
  create(data: CreateContactMessageData): Promise<ContactMessage>;
}