import { Payment } from "../entities/payment.entity";

export interface IPaymentRepository {
  create(payment: Omit<Payment, "id" | "createdAt">): Promise<Payment>;
  findById(id: string): Promise<Payment | null>;
  findByUserId(userId: string): Promise<Payment[]>;
  updateStatus(
    paymentId: string,
    status: Payment["status"],
    completedAt?: Date,
    failureReason?: string
  ): Promise<void>;
}
