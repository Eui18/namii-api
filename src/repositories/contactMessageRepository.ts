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
  findByEstablishmentId(
    establishmentId: number,
    limit: number,
    offset: number
  ): Promise<ContactMessage[]>;
  countByEstablishmentId(establishmentId: number): Promise<number>;
}
