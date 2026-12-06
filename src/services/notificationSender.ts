export interface ContactMessageNotification {
  establishmentId: number;
  messageId: number;
  customerName: string;
  message: string;
}

export interface NotificationResult {
  invalidTokens: string[];
}

export interface NotificationSender {
  sendContactMessage(
    tokens: string[],
    data: ContactMessageNotification
  ): Promise<NotificationResult>;
}