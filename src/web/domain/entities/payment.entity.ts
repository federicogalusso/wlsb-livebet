export type PaymentStatus = "pending" | "completed" | "failed" | "cancelled";
export type PaymentMethod = "credit_card" | "debit_card";

export interface Payment {
  id: string;
  userId: string;
  amount: number;
  currency: string;
  method: PaymentMethod;
  status: PaymentStatus;
  externalTransactionId?: string;
  cardLast4?: string;
  createdAt: Date;
  completedAt?: Date;
  failureReason?: string;
}

export interface CreditCardInfo {
  cardNumber: string; 
  cardholderName: string; 
  expirationDate: string; 
  cvv: string; 
}
