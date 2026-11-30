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