import { CriterionStrategy } from './criterion-strategy.interface';
import { getNestedValue } from '../utils/object.utils';
import { EventPayload } from '../../domain/value-objects/event-criterion.types';

interface StringInclusionConfig extends Record<string, unknown> {
  path?: string;
  field?: string;
  values: string[];
  caseSensitive?: boolean;
  mode?: "whitelist" | "blacklist";
}

const getFieldPath = (config: Record<string, unknown>): string | null => {
  if (typeof config.path === "string") {
    return config.path;
  }
  if (typeof config.field === "string") {
    return config.field;
  }
  return null;
};

const isStringInclusionConfig = (
  config: Record<string, unknown>
): config is StringInclusionConfig => {
  const path = getFieldPath(config);
  return (
    typeof path === "string" &&
    Array.isArray(config.values) &&
    config.values.every((value) => typeof value === "string")
  );
};

export class StringInclusionStrategy implements CriterionStrategy {
  readonly type = "string_inclusion";

  evaluate(event: EventPayload, config: Record<string, unknown>): boolean {
    if (!isStringInclusionConfig(config)) {
      return false;
    }

    const fieldPath = getFieldPath(config);

    if (!fieldPath) {
      return false;
    }

    const rawValue = getNestedValue(event, fieldPath);

    if (typeof rawValue !== "string") {
      return false;
    }

    const caseSensitive = config.caseSensitive ?? false;
    const valueToCompare = caseSensitive ? rawValue : rawValue.toLowerCase();

    const matches = config.values.some((value) => {
      const searchValue = caseSensitive ? value : value.toLowerCase();
      return valueToCompare.includes(searchValue);
    });

    const mode = config.mode === "whitelist" ? "whitelist" : "blacklist";
    return mode === "whitelist" ? !matches : matches;
  }
}
