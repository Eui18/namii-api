import { DevicePlatform } from "../models/deviceToken";

export interface DeviceTokenRepository {
  upsert(userId: number, token: string, platform: DevicePlatform): Promise<void>;

  deleteByUserAndToken(userId: number, token: string): Promise<number>;

  findTokensByUserId(userId: number): Promise<string[]>;

  deleteTokens(tokens: string[]): Promise<void>;
}