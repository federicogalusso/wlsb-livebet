import { CriterionStrategy } from './criterion-strategy.interface';
import { getNestedValue } from '../utils/object.utils';
import { EventPayload } from '../../domain/value-objects/event-criterion.types';

type NumericComparison = 'GREATER_THAN' | 'GREATER_THAN_OR_EQUAL' | 'LESS_THAN' | 'LESS_THAN_OR_EQUAL' | 'EQUAL';

interface NumericComparisonConfig extends Record<string, unknown> {
  path: string;
  comparison: NumericComparison;
  threshold: number;
}

const isNumericComparisonConfig = (config: Record<string, unknown>): config is NumericComparisonConfig => {
  return (
    typeof config.path === 'string' &&
    typeof config.comparison === 'string' &&
    ['GREATER_THAN', 'GREATER_THAN_OR_EQUAL', 'LESS_THAN', 'LESS_THAN_OR_EQUAL', 'EQUAL'].includes(config.comparison) &&
    typeof config.threshold === 'number'
  );
};

export class NumericComparisonStrategy implements CriterionStrategy {
  readonly type = 'numeric';

  evaluate(event: EventPayload, config: Record<string, unknown>): boolean {
    if (!isNumericComparisonConfig(config)) {
      return false;
    }

    const value = getNestedValue(event, config.path);

    if (typeof value !== 'number') {
      return false;
    }

    switch (config.comparison) {
      case 'GREATER_THAN':
        return value > config.threshold;
      case 'GREATER_THAN_OR_EQUAL':
        return value >= config.threshold;
      case 'LESS_THAN':
        return value < config.threshold;
      case 'LESS_THAN_OR_EQUAL':
        return value <= config.threshold;
      case 'EQUAL':
        return value === config.threshold;
      default:
        return false;
    }
  }
}
