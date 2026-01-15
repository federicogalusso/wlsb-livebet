import { Request, Response } from "express";
import { CriteriaService } from "../../application/services/criteria.service";
import {
  CreateCriterionRequestDTO,
  UpdateCriterionRequestDTO,
  EvaluateCriteriaRequestDTO,
  CriterionResponseDTO,
  EvaluationResultResponseDTO,
  SuccessResponseDTO,
  ErrorResponseDTO,
} from "../dtos/criteria.dto";
import { EventCriterion } from "../../domain/value-objects/event-criterion.types";
import { EvaluateEventCriteriaResult } from "../../application/use-cases/evaluate-event-criteria.use-case";
import { CreateEventCriterionDTO } from "../../application/use-cases/create-event-criterion.use-case";
import { UpdateEventCriterionDTO } from "../../application/use-cases/update-event-criterion.use-case";

export class CriteriaController {
  constructor(private readonly criteriaService: CriteriaService) {}

  list = async (_req: Request, res: Response): Promise<void> => {
    try {
      const criteria = await this.criteriaService.list();
      const responseDTO: SuccessResponseDTO<CriterionResponseDTO[]> = {
        success: true,
        data: criteria.map(this.mapToCriterionDTO),
      };
      res.status(200).json(responseDTO);
    } catch (error) {
      this.handleError(error, res, "Failed to list criteria");
    }
  };

  create = async (req: Request, res: Response): Promise<void> => {
    try {
      const requestDTO = req.body as CreateCriterionRequestDTO;

      if (!requestDTO.name || !requestDTO.type || !requestDTO.config) {
        const errorResponse: ErrorResponseDTO = {
          success: false,
          message: "name, type, and config are required",
        };
        res.status(400).json(errorResponse);
        return;
      }

      const createDTO: CreateEventCriterionDTO = {
        name: requestDTO.name,
        type: requestDTO.type,
        config: requestDTO.config,
        isActive: requestDTO.enabled ?? true,
      };

      const created = await this.criteriaService.create(createDTO);
      const responseDTO: SuccessResponseDTO<CriterionResponseDTO> = {
        success: true,
        data: this.mapToCriterionDTO(created),
      };
      res.status(201).json(responseDTO);
    } catch (error) {
      this.handleError(error, res, "Failed to create criterion");
    }
  };

  update = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      if (!id) {
        const errorResponse: ErrorResponseDTO = {
          success: false,
          message: "Criterion id is required",
        };
        res.status(400).json(errorResponse);
        return;
      }

      const requestDTO = req.body as UpdateCriterionRequestDTO;
      const updateDTO: UpdateEventCriterionDTO = {
        ...(requestDTO.name && { name: requestDTO.name }),
        ...(requestDTO.type && { type: requestDTO.type }),
        ...(requestDTO.config && { config: requestDTO.config }),
        ...(requestDTO.enabled !== undefined && {
          isActive: requestDTO.enabled,
        }),
      };

      const updated = await this.criteriaService.update(id, updateDTO);
      const responseDTO: SuccessResponseDTO<CriterionResponseDTO> = {
        success: true,
        data: this.mapToCriterionDTO(updated),
      };
      res.status(200).json(responseDTO);
    } catch (error) {
      this.handleError(error, res, "Failed to update criterion", {
        notFoundAsStatus: true,
      });
    }
  };

  delete = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      if (!id) {
        const errorResponse: ErrorResponseDTO = {
          success: false,
          message: "Criterion id is required",
        };
        res.status(400).json(errorResponse);
        return;
      }

      await this.criteriaService.delete(id);
      res.status(204).send();
    } catch (error) {
      this.handleError(error, res, "Failed to delete criterion", {
        notFoundAsStatus: true,
      });
    }
  };

  evaluate = async (req: Request, res: Response): Promise<void> => {
    try {
      const requestDTO = req.body as EvaluateCriteriaRequestDTO;
      const event = requestDTO.event ?? req.body;

      if (!event || typeof event !== "object") {
        const errorResponse: ErrorResponseDTO = {
          success: false,
          message: "Event payload is required",
        };
        res.status(400).json(errorResponse);
        return;
      }

      const result = await this.criteriaService.evaluate(event);
      const responseDTO: SuccessResponseDTO<EvaluationResultResponseDTO> = {
        success: true,
        data: this.mapToEvaluationResultDTO(result),
      };
      res.status(200).json(responseDTO);
    } catch (error) {
      this.handleError(error, res, "Failed to evaluate event criteria");
    }
  };

  private mapToCriterionDTO(criterion: EventCriterion): CriterionResponseDTO {
    const configField =
      typeof criterion.config === "object" && criterion.config !== null
        ? ((criterion.config as Record<string, unknown>).field as string) ?? ""
        : "";
    const configValue =
      typeof criterion.config === "object" && criterion.config !== null
        ? (criterion.config as Record<string, unknown>).value ?? null
        : null;

    return {
      id: criterion.id,
      name: criterion.name,
      type: criterion.type,
      field: configField,
      value: configValue,
      enabled: criterion.isActive,
      priority: 0,
      createdAt: criterion.createdAt,
      updatedAt: criterion.updatedAt,
    };
  }

  private mapToEvaluationResultDTO(
    result: EvaluateEventCriteriaResult
  ): EvaluationResultResponseDTO {
    const failedCriteria = result.results.filter((r) => !r.passed);
    const passedCriteria = result.results.filter((r) => r.passed);
    const firstFailed = failedCriteria[0];

    return {
      eventAccepted: result.isValid,
      eventRejected: !result.isValid,
      matchedCriteria: passedCriteria.map((r) => r.criterionName),
      rejectedBy: firstFailed ? firstFailed.criterionName : undefined,
    };
  }

  private handleError(
    error: unknown,
    res: Response,
    defaultMessage: string,
    options?: { notFoundAsStatus?: boolean }
  ): void {
    const message = error instanceof Error ? error.message : defaultMessage;

    let statusCode = 500;
    if (options?.notFoundAsStatus && message.includes("not found")) {
      statusCode = 404;
    } else if (message.includes("required") || message.includes("invalid")) {
      statusCode = 400;
    }

    const errorResponse: ErrorResponseDTO = {
      success: false,
      message,
    };

    res.status(statusCode).json(errorResponse);
  }
}
