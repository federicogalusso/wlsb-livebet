import { randomUUID } from "crypto";
import { RowDataPacket, ResultSetHeader } from "mysql2";
import { IEventCriterionRepository } from "../../domain/repositories/event-criterion.repository.interface";
import {
  CreateEventCriterionInput,
  EventCriterion,
  UpdateEventCriterionInput,
} from "../../domain/value-objects/event-criterion.types";
import { getMySQLConnection } from "../database/mysql.connection";

const parseCriterionRow = (row: RowDataPacket): EventCriterion => {
  const rawConfig = row.config;
  let parsedConfig: Record<string, unknown> = {};

  try {
    if (typeof rawConfig === "string") {
      parsedConfig = JSON.parse(rawConfig);
    } else if (Buffer.isBuffer(rawConfig)) {
      parsedConfig = JSON.parse(rawConfig.toString());
    } else if (typeof rawConfig === "object" && rawConfig !== null) {
      parsedConfig = rawConfig as Record<string, unknown>;
    }
  } catch (error) {
    console.warn(
      "Warning: Failed to parse criterion config, returning empty object",
      error
    );
  }

  return {
    id: row.id,
    name: row.name,
    type: row.type,
    config: parsedConfig,
    isActive: Boolean(row.is_active),
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  };
};

export class MySQLEventCriterionRepository
  implements IEventCriterionRepository
{
  async findAll(): Promise<EventCriterion[]> {
    const connection = getMySQLConnection();
    const [rows] = await connection.execute<RowDataPacket[]>(
      "SELECT * FROM event_criteria ORDER BY created_at DESC"
    );
    return rows.map(parseCriterionRow);
  }

  async findActive(): Promise<EventCriterion[]> {
    const connection = getMySQLConnection();
    const [rows] = await connection.execute<RowDataPacket[]>(
      "SELECT * FROM event_criteria WHERE is_active = 1 ORDER BY created_at DESC"
    );
    return rows.map(parseCriterionRow);
  }

  async findById(id: string): Promise<EventCriterion | null> {
    const connection = getMySQLConnection();
    const [rows] = await connection.execute<RowDataPacket[]>(
      "SELECT * FROM event_criteria WHERE id = ? LIMIT 1",
      [id]
    );

    if (rows.length === 0) {
      return null;
    }

    const row = rows[0] as RowDataPacket;
    return parseCriterionRow(row);
  }

  async create(data: CreateEventCriterionInput): Promise<EventCriterion> {
    const connection = getMySQLConnection();
    const id = randomUUID();
    const now = new Date();
    const isActive = data.isActive ?? true;

    await connection.execute<ResultSetHeader>(
      `INSERT INTO event_criteria (id, name, type, config, is_active, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        data.name,
        data.type,
        JSON.stringify(data.config ?? {}),
        isActive ? 1 : 0,
        now,
        now,
      ]
    );

    return {
      id,
      name: data.name,
      type: data.type,
      config: data.config ?? {},
      isActive,
      createdAt: now,
      updatedAt: now,
    };
  }

  async update(
    id: string,
    data: UpdateEventCriterionInput
  ): Promise<EventCriterion | null> {
    const connection = getMySQLConnection();
    const updates: string[] = [];
    const values: unknown[] = [];

    if (data.name !== undefined) {
      updates.push("name = ?");
      values.push(data.name);
    }

    if (data.type !== undefined) {
      updates.push("type = ?");
      values.push(data.type);
    }

    if (data.config !== undefined) {
      updates.push("config = ?");
      values.push(JSON.stringify(data.config));
    }

    if (data.isActive !== undefined) {
      updates.push("is_active = ?");
      values.push(data.isActive ? 1 : 0);
    }

    if (updates.length === 0) {
      return this.findById(id);
    }

    updates.push("updated_at = ?");
    values.push(new Date());

    await connection.execute<ResultSetHeader>(
      `UPDATE event_criteria SET ${updates.join(", ")} WHERE id = ?`,
      [...values, id]
    );

    return this.findById(id);
  }

  async delete(id: string): Promise<void> {
    const connection = getMySQLConnection();
    await connection.execute<ResultSetHeader>(
      "DELETE FROM event_criteria WHERE id = ?",
      [id]
    );
  }
}
