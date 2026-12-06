import { DevicePlatform } from "../models/deviceToken";
import { AppError } from "./appError";

const MIN_TOKEN_LENGTH = 20;
const MAX_TOKEN_LENGTH = 512;

export function readDeviceToken(value: unknown): string {
  if (typeof value !== "string" || value.length === 0) {
    throw new AppError(400, "El token del dispositivo es obligatorio");
  }

  if (/\s/.test(value)) {
    throw new AppError(400, "El token del dispositivo no debe contener espacios");
  }

  if (value.length < MIN_TOKEN_LENGTH || value.length > MAX_TOKEN_LENGTH) {
    throw new AppError(
      400,
      "El token del dispositivo debe tener entre " +
        MIN_TOKEN_LENGTH +
        " y " +
        MAX_TOKEN_LENGTH +
        " caracteres"
    );
  }

  return value;
}

export function readDevicePlatform(value: unknown): DevicePlatform {
  if (value === undefined || value === null || value === "") {
    return "ANDROID";
  }

  if (value !== "ANDROID") {
    throw new AppError(400, "La plataforma del dispositivo no es válida");
  }

  return "ANDROID";
}