
export class CreditCard {
  private constructor(
    public readonly number: string,
    public readonly holderName: string,
    public readonly expirationMonth: number,
    public readonly expirationYear: number,
    public readonly cvv: string
  ) {}

  static create(
    cardNumber: string,
    cardholderName: string,
    expirationDate: string,
    cvv: string
  ): CreditCard {
    const cleanedNumber = cardNumber.replace(/\s/g, "");

    if (!/^\d{16}$/.test(cleanedNumber)) {
      throw new Error("Invalid card number. Must be 16 digits.");
    }

    if (!cardholderName || cardholderName.trim().length === 0) {
      throw new Error("Cardholder name is required.");
    }

    if (!/^\d{2}\/\d{2}$/.test(expirationDate)) {
      throw new Error("Invalid expiration date format. Use MM/YY.");
    }

    const parts = expirationDate.split("/").map(Number);
    const month = parts[0];
    const year = parts[1];

    if (month === undefined || year === undefined || month < 1 || month > 12) {
      throw new Error("Invalid expiration date.");
    }

    const currentDate = new Date();
    const currentYear = currentDate.getFullYear() % 100;
    const currentMonth = currentDate.getMonth() + 1;

    if (year < currentYear || (year === currentYear && month < currentMonth)) {
      throw new Error("Card has expired.");
    }

    if (!/^\d{3}$/.test(cvv)) {
      throw new Error("Invalid CVV. Must be 3 digits.");
    }

    return new CreditCard(
      cleanedNumber,
      cardholderName.trim(),
      month,
      year,
      cvv
    );
  }

  getLast4Digits(): string {
    return this.number.slice(-4);
  }

  toCardInfo() {
    return {
      cardNumber: this.number,
      cardholderName: this.holderName,
      expirationDate: `${String(this.expirationMonth).padStart(
        2,
        "0"
      )}/${String(this.expirationYear).padStart(2, "0")}`,
      cvv: this.cvv,
    };
  }
}
