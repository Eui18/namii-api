import { Request, Response } from "express";
import { toContactMessageResponse } from "../dtos/contactMessageDto";
import { getUserId } from "../middlewares/authMiddleware";
import { ContactMessageService } from "../services/contactMessageService";
import { readPagination, readPositiveInteger } from "../utils/validators";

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

  async function listMine(req: Request, res: Response): Promise<void> {
    const sellerId = getUserId(res);
    const pagination = readPagination(req.query ?? {});
    const page = await contactMessageService.listForSeller(sellerId, pagination);

    res.status(200).json(page);
  }

  return { create, listMine };
}

export type ContactMessageController = ReturnType<
  typeof createContactMessageController
>;