export interface UserBalance {
  userId: number;
  balance: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface BalanceTransaction {
  userId: number;
  amount: number;
  type: "deposit" | "bet" | "payout" | "refund";
  description?: string;
}
