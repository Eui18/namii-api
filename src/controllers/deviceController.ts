import { Request, Response } from "express";
import { getUserId } from "../middlewares/authMiddleware";
import { DeviceTokenService } from "../services/deviceTokenService";

export function createDeviceController(deviceTokenService: DeviceTokenService) {
  return {
    register: async (req: Request, res: Response): Promise<void> => {
      const userId = getUserId(res);
      await deviceTokenService.register(userId, req.body);
      res.status(200).json({ message: "Dispositivo registrado correctamente" });
    },

    unregister: async (req: Request, res: Response): Promise<void> => {
      const userId = getUserId(res);
      await deviceTokenService.unregister(userId, req.body);
      res.status(200).json({ message: "Dispositivo desvinculado correctamente" });
    }
  };
}

export type DeviceController = ReturnType<typeof createDeviceController>;