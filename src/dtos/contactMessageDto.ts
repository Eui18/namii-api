import { ContactMessage } from "../models/contactMessage";

export interface CreateContactMessageRequest {
  name: string;
  email: string;
  message: string;
}

export interface ContactMessageResponse {
  message: string;
  id: number;
  establishmentId: number;
  createdAt: Date;
}

export interface ReceivedContactMessageResponse {
  id: number;
  name: string;
  email: string;
  message: string;
  createdAt: Date;
}

export interface ReceivedContactMessagesPage {
  items: ReceivedContactMessageResponse[];
  page: number;
  pageSize: number;
  total: number;
  hasMore: boolean;
}

export function toContactMessageResponse(
  contactMessage: ContactMessage
): ContactMessageResponse {
  return {
    message: "Mensaje enviado correctamente",
    id: contactMessage.id,
    establishmentId: contactMessage.establishmentId,
    createdAt: contactMessage.createdAt
  };
}

export function toReceivedContactMessage(
  contactMessage: ContactMessage
): ReceivedContactMessageResponse {
  return {
    id: contactMessage.id,
    name: contactMessage.name,
    email: contactMessage.email,
    message: contactMessage.message,
    createdAt: contactMessage.createdAt
  };
}
