import { Request, Response } from "express";
import { ListEventsUseCase } from "../../application/use-cases/list-events.use-case";

export class EventsController {
  constructor(private listEventsUseCase: ListEventsUseCase) {}

  listEvents = async (req: Request, res: Response): Promise<void> => {
    try {
      const { status, league, limit, offset, page, pageSize } = req.query;

      const filters: {
        status?: string;
        league?: string;
        limit?: number;
        offset?: number;
        page?: number;
        pageSize?: number;
      } = {};

      if (status) filters.status = status as string;
      if (league) filters.league = league as string;
      if (limit) filters.limit = parseInt(limit as string);
      if (offset) filters.offset = parseInt(offset as string);
      if (page) filters.page = parseInt(page as string);
      if (pageSize) filters.pageSize = parseInt(pageSize as string);

      const result = await this.listEventsUseCase.execute(filters);

      res.status(200).json({
        success: true,
        data: result.events,
        total: result.total,
        pagination: result.pagination,
      });
    } catch (error) {
      console.error("Error listing events:", error);
      res.status(500).json({
        success: false,
        error: "Failed to list events",
        message: error instanceof Error ? error.message : "Unknown error",
      });
    }
  };
}
