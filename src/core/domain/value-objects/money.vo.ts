
export class Money {
  private constructor(
    public readonly amount: number,
    public readonly currency: string = "USD"
  ) {}

  static create(amount: number, currency: string = "USD"): Money {
    if (amount < 0) {
      throw new Error("Amount cannot be negative.");
    }

    if (amount === 0) {
      throw new Error("Amount must be greater than 0.");
    }

    if (!Number.isFinite(amount)) {
      throw new Error("Amount must be a valid number.");
    }

    return new Money(amount, currency);
  }

  add(other: Money): Money {
    if (this.currency !== other.currency) {
      throw new Error("Cannot add amounts with different currencies.");
    }
    return new Money(this.amount + other.amount, this.currency);
  }

  subtract(other: Money): Money {
    if (this.currency !== other.currency) {
      throw new Error("Cannot subtract amounts with different currencies.");
    }
    return new Money(this.amount - other.amount, this.currency);
  }

  toString(): string {
    return `${this.currency} ${this.amount.toFixed(2)}`;
  }
}
