import { User, UserRegistration, UserProfile } from "../entities/user.entity";

export interface IUserRepository {
  create(userData: UserRegistration): Promise<User>;
  findByEmail(email: string): Promise<User | null>;
  findById(id: number): Promise<User | null>;
  getUserProfile(id: number): Promise<UserProfile | null>;
}
