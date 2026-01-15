export interface User {
  id: string;
  email: string;
  password: string;
  name: string;
  role: 'admin' | 'fiscal';
  balance: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export type UserWithoutPassword = Omit<User, 'password'>;
