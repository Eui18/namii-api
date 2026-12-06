import { UserResponse, toUserResponse } from "../dtos/authDto";
import { UserRepository } from "../repositories/userRepository";
import { AppError } from "../utils/appError";

export class UserService {
  constructor(private readonly userRepository: UserRepository) {}

  async getMe(userId: number): Promise<UserResponse> {
    const user = await this.userRepository.findById(userId);

    if (user === null) {
      throw new AppError(404, "Usuario no encontrado");
    }

    return toUserResponse(user);
  }
}
