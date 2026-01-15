export interface User {
  id: number;
  email: string;
  passwordHash: string;
  fullName?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserRegistration {
  email: string;
  password: string;
  fullName?: string;
}

export interface UserLogin {
  email: string;
  password: string;
}

export interface UserProfile {
  id: number;
  email: string;
  fullName?: string;
  createdAt: Date;
}
