import { Request, Response } from "express";
import { toContactMessageResponse } from "../dtos/contactMessageDto";
import { getUserId } from "../middlewares/authMiddleware";
import { ContactMessageService } from "../services/contactMessageService";
import { readPositiveInteger } from "../utils/validators";

export function createContactMessageController(
  contactMessageService: ContactMessageService
) {
  async function create(req: Request, res: Response): Promise<void> {
    const userId = getUserId(res);
    const establishmentId = readPositiveInteger(
      req.params.id,
      "El identificador del establecimiento"
    );

    const saved = await contactMessageService.send(
      userId,
      establishmentId,
      req.body
    );

    res.status(201).json(toContactMessageResponse(saved));
  }

  return { create };
}

export type ContactMessageController = ReturnType<
  typeof createContactMessageController
>;