import { Request, Response } from "express";
import { getUserId } from "../middlewares/authMiddleware";
import { UserService } from "../services/userService";

export function createUserController(userService: UserService) {
  async function getMe(_req: Request, res: Response): Promise<void> {
    const user = await userService.getMe(getUserId(res));
    res.status(200).json(user);
  }

  return { getMe };
}

export type UserController = ReturnType<typeof createUserController>;
