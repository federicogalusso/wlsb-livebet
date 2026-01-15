import { ProfitabilityReport } from '../entities/profitability-report.entity';
import { WeeklyProfitabilityReport } from '../entities/weekly-profitability-report.entity';


export interface INotificationChannel {
  
  readonly name: string;
  
  
  isEnabled(): boolean;
  
  
  send(report: ProfitabilityReport): Promise<boolean>;

  
  sendWeeklyReport(report: WeeklyProfitabilityReport): Promise<boolean>;
}
