export type DevicePlatform = "ANDROID";

export interface DeviceToken {
  id: number;
  userId: number;
  token: string;
  platform: DevicePlatform;
}