
export interface StripePaymentResult {
  success: boolean;
  transactionId?: string;
  message: string;
  error?: string;
}

export interface StripeDepositRequest {
  userEmail: string;
  amount: number; 
  currency: string; 
  stripeToken?: string; 
  paymentMethodId?: string; 
}

export interface IStripeAdapter {
  
  createDeposit(request: StripeDepositRequest): Promise<StripePaymentResult>;
}
