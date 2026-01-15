import { CriterionStrategy } from './criterion-strategy.interface';
import { getNestedValue } from '../utils/object.utils';
import { EventPayload } from '../../domain/value-objects/event-criterion.types';

interface BooleanMatchConfig extends Record<string, unknown> {
  path: string;
  expectedValue: boolean;
}

const isBooleanMatchConfig = (config: Record<string, unknown>): config is BooleanMatchConfig => {
  return typeof config.path === 'string' && typeof config.expectedValue === 'boolean';
};

export class BooleanMatchStrategy implements CriterionStrategy {
  readonly type = 'boolean';

  evaluate(event: EventPayload, config: Record<string, unknown>): boolean {
    if (!isBooleanMatchConfig(config)) {
      return false;
    }

    const value = getNestedValue(event, config.path);
    return value === config.expectedValue;
  }
}
