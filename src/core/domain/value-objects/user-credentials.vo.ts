export class UserCredentials {
  constructor(
    public readonly email: string,
    public readonly password: string
  ) {
    this.validateEmail();
    this.validatePassword();
  }

  private validateEmail(): void {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(this.email)) {
      throw new Error('Invalid email format');
    }
  }

  private validatePassword(): void {
    if (this.password.length < 8) {
      throw new Error('Password must be at least 8 characters');
    }
  }
}
