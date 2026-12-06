import { DeviceTokenRepository } from "../repositories/deviceTokenRepository";
import { readDevicePlatform, readDeviceToken } from "../utils/deviceValidators";

export class DeviceTokenService {
  constructor(private readonly deviceTokenRepository: DeviceTokenRepository) {}

  async register(userId: number, body: unknown): Promise<void> {
    const input =
      typeof body === "object" && body !== null && !Array.isArray(body)
        ? (body as Record<string, unknown>)
        : {};

    const token = readDeviceToken(input.token);
    const platform = readDevicePlatform(input.platform);

    await this.deviceTokenRepository.upsert(userId, token, platform);
  }

  async unregister(userId: number, body: unknown): Promise<void> {
    const input =
      typeof body === "object" && body !== null && !Array.isArray(body)
        ? (body as Record<string, unknown>)
        : {};

    const token = readDeviceToken(input.token);

    await this.deviceTokenRepository.deleteByUserAndToken(userId, token);
  }
}