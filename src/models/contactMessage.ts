export interface ContactMessage {
  id: number;
  establishmentId: number;
  userId: number;
  name: string;
  email: string;
  message: string;
  createdAt: Date;
}