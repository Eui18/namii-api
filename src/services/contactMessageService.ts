import { ReceivedContactMessagesPage, toReceivedContactMessage } from "../dtos/contactMessageDto";
import { ContactMessage } from "../models/contactMessage";
import { ContactMessageRepository } from "../repositories/contactMessageRepository";
import { DeviceTokenRepository } from "../repositories/deviceTokenRepository";
import { EstablishmentRepository } from "../repositories/establishmentRepository";
import { NotificationSender } from "./notificationSender";
import { AppError } from "../utils/appError";
import { Pagination, readEmail, readName, readRequiredText } from "../utils/validators";

const MESSAGE_MIN_LENGTH = 10;
const MESSAGE_MAX_LENGTH = 500;

export class ContactMessageService {
  constructor(
    private readonly contactMessageRepository: ContactMessageRepository,
    private readonly establishmentRepository: EstablishmentRepository,
    private readonly deviceTokenRepository: DeviceTokenRepository,
    private readonly notificationSender: NotificationSender
  ) {}

  async send(
    userId: number,
    establishmentId: number,
    body: unknown
  ): Promise<ContactMessage> {
    const input =
      typeof body === "object" && body !== null
        ? (body as Record<string, unknown>)
        : {};

    const name = readName(input.name);
    const email = readEmail(input.email);
    const message = readRequiredText(input.message, "mensaje", MESSAGE_MAX_LENGTH);

    if (message.length < MESSAGE_MIN_LENGTH) {
      throw new AppError(
        400,
        "El mensaje debe tener al menos " + MESSAGE_MIN_LENGTH + " caracteres"
      );
    }

    const establishment =
      await this.establishmentRepository.findById(establishmentId);

    if (!establishment) {
      throw new AppError(404, "Establecimiento no encontrado");
    }

    const saved = await this.contactMessageRepository.create({
      establishmentId,
      userId,
      name,
      email,
      message
    });

    void this.notifySeller(establishment.ownerId, saved);

    return saved;
  }

  private async notifySeller(
    ownerId: number,
    saved: ContactMessage
  ): Promise<void> {
    try {
      const tokens = await this.deviceTokenRepository.findTokensByUserId(ownerId);
      if (tokens.length === 0) {
        return;
      }

      const result = await this.notificationSender.sendContactMessage(tokens, {
        establishmentId: saved.establishmentId,
        messageId: saved.id,
        customerName: saved.name,
        message: saved.message
      });

      if (result.invalidTokens.length > 0) {
        await this.deviceTokenRepository.deleteTokens(result.invalidTokens);
      }
    } catch (error) {
      const detail = error instanceof Error ? error.message : "Error desconocido";
      console.error("FCM: no se pudo completar la notificación al vendedor:", detail);
    }
  }

  async listForSeller(
    sellerId: number,
    pagination: Pagination
  ): Promise<ReceivedContactMessagesPage> {
    const establishment = await this.establishmentRepository.findByOwnerId(sellerId);

    if (!establishment) {
      throw new AppError(404, "Aún no has registrado tu establecimiento");
    }

    const [messages, total] = await Promise.all([
      this.contactMessageRepository.findByEstablishmentId(
        establishment.id,
        pagination.pageSize,
        pagination.offset
      ),
      this.contactMessageRepository.countByEstablishmentId(establishment.id)
    ]);

    return {
      items: messages.map(toReceivedContactMessage),
      page: pagination.page,
      pageSize: pagination.pageSize,
      total,
      hasMore: pagination.offset + messages.length < total
    };
  }
}