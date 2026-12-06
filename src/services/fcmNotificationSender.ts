
import type { BatchResponse, MulticastMessage } from "firebase-admin/messaging";
import { getFirebaseMessaging } from "../config/firebase";
import {
  ContactMessageNotification,
  NotificationResult,
  NotificationSender
} from "./notificationSender";

const NOTIFICATION_TITLE = "Nuevo mensaje en tu negocio";
const MAX_BODY_CODE_POINTS = 100;
const INVALID_TOKEN_CODES = new Set([
  "messaging/registration-token-not-registered",
  "messaging/invalid-registration-token"
]);

export interface ContactMessageFcmPayload {
  notification: {
    title: string;
    body: string;
  };
  data: {
    type: "CONTACT_MESSAGE";
    establishmentId: string;
    messageId: string;
  };
  android: {
    priority: "high";
    notification: {
      channelId: "contact_messages";
    };
  };
}

export interface FcmMulticastClient {
  sendEachForMulticast(message: MulticastMessage): Promise<BatchResponse>;
}

export type FcmClientProvider = () => FcmMulticastClient | null;

export function formatNotificationBody(
  customerName: string,
  message: string
): string {
  const fullText = customerName + ": " + message;
  const codePoints = Array.from(fullText);

  if (codePoints.length <= MAX_BODY_CODE_POINTS) {
    return fullText;
  }

  return codePoints.slice(0, MAX_BODY_CODE_POINTS - 1).join("") + "…";
}

export function buildContactMessagePayload(
  data: ContactMessageNotification
): ContactMessageFcmPayload {
  return {
    notification: {
      title: NOTIFICATION_TITLE,
      body: formatNotificationBody(data.customerName, data.message)
    },
    data: {
      type: "CONTACT_MESSAGE",
      establishmentId: String(data.establishmentId),
      messageId: String(data.messageId)
    },
    android: {
      priority: "high",
      notification: {
        channelId: "contact_messages"
      }
    }
  };
}

export class FcmNotificationSender implements NotificationSender {
  constructor(
    private readonly getClient: FcmClientProvider = getFirebaseMessaging
  ) {}

  async sendContactMessage(
    tokens: string[],
    data: ContactMessageNotification
  ): Promise<NotificationResult> {
    if (tokens.length === 0) {
      return { invalidTokens: [] };
    }

    const client = this.getClient();
    if (client === null) {
      return { invalidTokens: [] };
    }

    try {
      const payload = buildContactMessagePayload(data);
      const response = await client.sendEachForMulticast({
        tokens,
        notification: payload.notification,
        data: payload.data,
        android: payload.android
      });

      const invalidTokens: string[] = [];

      response.responses.forEach((item, index) => {
        if (item.success || !item.error) {
          return;
        }

        const code = item.error.code;

        if (INVALID_TOKEN_CODES.has(code)) {
          invalidTokens.push(tokens[index]);
          return;
        }

        console.error(
          "FCM: error al enviar una notificación (" + code + ")"
        );
      });

      return { invalidTokens };
    } catch (error) {
      const name = error instanceof Error ? error.name : "UnknownError";
      const code =
        typeof error === "object" &&
        error !== null &&
        "code" in error
          ? String((error as { code: unknown }).code)
          : "unknown";

      console.error(
        "FCM: error inesperado al enviar notificaciones (" +
          name +
          ", " +
          code +
          ")"
      );

      return { invalidTokens: [] };
    }
  }
}