export interface ProfitabilityReport {
  
  eventId: string;
  eventName: string;
  eventDate: Date;
  result: string; 
  homeGoals: number;
  awayGoals: number;
  
  
  totalBets: number;
  winningBets: number;
  losingBets: number;
  
  
  totalReceived: number; 
  totalPaid: number;     
  profitability: number; 
  
  
  submittedBy: string;   
  submittedAt: Date;
  reportGeneratedAt: Date;
}
