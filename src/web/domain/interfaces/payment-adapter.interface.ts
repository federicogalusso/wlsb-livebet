import { CreditCardInfo } from '../entities/payment.entity';

export interface PaymentRequest {
  amount: number;
  currency: string;
  cardInfo: CreditCardInfo;
  userId: string;
}

export interface PaymentResponse {
  success: boolean;
  transactionId?: string;
  errorMessage?: string;
  cardLast4?: string;
}


export interface IPaymentAdapter {
  processPayment(request: PaymentRequest): Promise<PaymentResponse>;
  refundPayment(transactionId: string, amount: number): Promise<PaymentResponse>;
}
