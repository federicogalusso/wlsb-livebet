import { WebClient } from '@slack/web-api';
import { INotificationChannel } from '../../domain/interfaces/notification-channel.interface';
import { ProfitabilityReport } from '../../domain/entities/profitability-report.entity';
import { WeeklyProfitabilityReport } from '../../domain/entities/weekly-profitability-report.entity';

export class SlackNotificationChannel implements INotificationChannel {
  readonly name = 'Slack';
  private client!: WebClient;
  private channelId: string;
  private enabled: boolean;

  constructor() {
    const token = process.env.SLACK_BOT_TOKEN;
    this.channelId = process.env.SLACK_CHANNEL_ID || '';
    this.enabled = !!(token && this.channelId);

    if (this.enabled) {
      this.client = new WebClient(token);
    } else {
      console.warn('⚠️ Slack channel not configured. Set SLACK_BOT_TOKEN and SLACK_CHANNEL_ID in .env');
    }
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  async send(report: ProfitabilityReport): Promise<boolean> {
    if (!this.enabled) {
      console.warn('Slack channel is disabled');
      return false;
    }

    try {
      const blocks = this.buildSlackBlocks(report);
      
      await this.client.chat.postMessage({
        channel: this.channelId,
        text: `Reporte de rentabilidad - Evento ${report.eventId}`,
        blocks,
      });

      console.log(`✅ Profitability report sent to Slack for event ${report.eventId}`);
      return true;
    } catch (error) {
      console.error('❌ Failed to send report to Slack:', error);
      throw error;
    }
  }

  async sendWeeklyReport(report: WeeklyProfitabilityReport): Promise<boolean> {
    if (!this.enabled) {
      console.warn('Slack channel is disabled');
      return false;
    }

    try {
      const blocks = this.buildWeeklySlackBlocks(report);
      
      await this.client.chat.postMessage({
        channel: this.channelId,
        text: `Reporte semanal de rentabilidad`,
        blocks,
      });

      console.log(`✅ Weekly profitability report sent to Slack`);
      return true;
    } catch (error) {
      console.error('❌ Failed to send weekly report to Slack:', error);
      throw error;
    }
  }

  async sendBetPlacedNotification(bet: any): Promise<boolean> {
    if (!this.enabled) {
      console.warn('Slack channel is disabled');
      return false;
    }

    try {
      await this.client.chat.postMessage({
        channel: this.channelId,
        text: `🎰 Nueva Apuesta Realizada`,
        blocks: [
          {
            type: 'header',
            text: {
              type: 'plain_text',
              text: '🎰 Nueva Apuesta Realizada',
              emoji: true,
            },
          },
          {
            type: 'section',
            fields: [
              {
                type: 'mrkdwn',
                text: `*ID de Apuesta:*\n${bet.id}`,
              },
              {
                type: 'mrkdwn',
                text: `*Usuario:*\n${bet.userId}`,
              },
              {
                type: 'mrkdwn',
                text: `*Evento:*\n${bet.eventId}`,
              },
              {
                type: 'mrkdwn',
                text: `*Tipo:*\n${bet.betType}`,
              },
              {
                type: 'mrkdwn',
                text: `*Monto:*\n$${bet.amount}`,
              },
              {
                type: 'mrkdwn',
                text: `*Timestamp:*\n${new Date(bet.timestamp).toLocaleString()}`,
              },
            ],
          },
        ],
      });

      console.log(`✅ Bet placed notification sent to Slack for bet ${bet.id}`);
      return true;
    } catch (error) {
      console.error('❌ Failed to send bet notification to Slack:', error);
      throw error;
    }
  }

  private buildSlackBlocks(report: ProfitabilityReport) {
    return [
      {
        type: 'header',
        text: {
          type: 'plain_text',
          text: 'Reporte de rentabilidad del evento',
          emoji: false,
        },
      },
      {
        type: 'section',
        fields: [
          {
            type: 'mrkdwn',
            text: `*Evento ID:*\n${report.eventId}`,
          },
          {
            type: 'mrkdwn',
            text: `*Nombre:*\n${report.eventName}`,
          },
          {
            type: 'mrkdwn',
            text: `*Fecha:*\n${this.formatDate(report.eventDate)}`,
          },
          {
            type: 'mrkdwn',
            text: `*Resultado:*\n${this.formatResult(report)}`,
          },
        ],
      },
      {
        type: 'divider',
      },
      {
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: '*Estadísticas de apuestas*',
        },
      },
      {
        type: 'section',
        fields: [
          {
            type: 'mrkdwn',
            text: `*Apuestas Totales:*\n${report.totalBets}`,
          },
          {
            type: 'mrkdwn',
            text: `*Apuestas Ganadoras:*\n${report.winningBets}`,
          },
          {
            type: 'mrkdwn',
            text: `*Apuestas Perdedoras:*\n${report.losingBets}`,
          },
          {
            type: 'mrkdwn',
            text: `*Tasa de Acierto:*\n${this.calculateWinRate(report)}%`,
          },
        ],
      },
      {
        type: 'divider',
      },
      {
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: '*Información financiera*',
        },
      },
      {
        type: 'section',
        fields: [
          {
            type: 'mrkdwn',
            text: `*Monto Total Recibido:*\n$${report.totalReceived.toFixed(2)}`,
          },
          {
            type: 'mrkdwn',
            text: `*Monto Total Pagado:*\n$${report.totalPaid.toFixed(2)}`,
          },
          {
            type: 'mrkdwn',
            text: `*Ganancia/Pérdida:*\n$${(report.totalReceived - report.totalPaid).toFixed(2)}`,
          },
          {
            type: 'mrkdwn',
            text: `*Rentabilidad:*\n${report.profitability.toFixed(2)}%`,
          },
        ],
      },
      {
        type: 'context',
        elements: [
          {
            type: 'mrkdwn',
            text: `Reporte generado el ${this.formatDateTime(report.reportGeneratedAt)} | Resultado ingresado por fiscal ID: ${report.submittedBy}`,
          },
        ],
      },
    ];
  }

  private formatResult(report: ProfitabilityReport): string {
    const resultMap: Record<string, string> = {
      home: `Local (${report.homeGoals} - ${report.awayGoals})`,
      away: `Visitante (${report.homeGoals} - ${report.awayGoals})`,
      draw: `Empate (${report.homeGoals} - ${report.awayGoals})`,
    };
    return resultMap[report.result] || `${report.homeGoals} - ${report.awayGoals}`;
  }

  private formatDate(date: Date): string {
    return new Date(date).toLocaleDateString('es-AR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  }

  private formatDateTime(date: Date): string {
    return new Date(date).toLocaleString('es-AR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  private calculateWinRate(report: ProfitabilityReport): string {
    if (report.totalBets === 0) return '0.00';
    return ((report.winningBets / report.totalBets) * 100).toFixed(2);
  }

  private buildWeeklySlackBlocks(report: WeeklyProfitabilityReport) {
    return [
      {
        type: 'header',
        text: {
          type: 'plain_text',
          text: 'Reporte semanal de rentabilidad',
          emoji: false,
        },
      },
      {
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `*Período:* ${this.formatDate(report.weekStart)} - ${this.formatDate(report.weekEnd)}`,
        },
      },
      {
        type: 'divider',
      },
      {
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: '*Estadísticas de eventos*',
        },
      },
      {
        type: 'section',
        fields: [
          {
            type: 'mrkdwn',
            text: `*Eventos Totales:*\n${report.totalEvents}`,
          },
          {
            type: 'mrkdwn',
            text: `*Eventos Finalizados:*\n${report.finishedEvents}`,
          },
          {
            type: 'mrkdwn',
            text: `*Eventos Pendientes:*\n${report.pendingEvents}`,
          },
        ],
      },
      {
        type: 'divider',
      },
      {
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: '*Estadísticas de apuestas*',
        },
      },
      {
        type: 'section',
        fields: [
          {
            type: 'mrkdwn',
            text: `*Apuestas Totales:*\n${report.totalBets}`,
          },
          {
            type: 'mrkdwn',
            text: `*Apuestas Ganadoras:*\n${report.winningBets}`,
          },
        ],
      },
      {
        type: 'divider',
      },
      {
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: '*Información financiera*',
        },
      },
      {
        type: 'section',
        fields: [
          {
            type: 'mrkdwn',
            text: `*Monto Total Recibido:*\n$${report.totalReceived.toFixed(2)}`,
          },
          {
            type: 'mrkdwn',
            text: `*Monto Total Pagado:*\n$${report.totalPaid.toFixed(2)}`,
          },
          {
            type: 'mrkdwn',
            text: `*Ganancia/Pérdida:*\n$${(report.totalReceived - report.totalPaid).toFixed(2)}`,
          },
          {
            type: 'mrkdwn',
            text: `*Rentabilidad:*\n${report.profitability.toFixed(2)}%`,
          },
        ],
      },
      {
        type: 'context',
        elements: [
          {
            type: 'mrkdwn',
            text: `Reporte generado el ${this.formatDateTime(report.generatedAt)}`,
          },
        ],
      },
    ];
  }
}
