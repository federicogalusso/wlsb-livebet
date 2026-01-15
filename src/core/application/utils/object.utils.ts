export const getNestedValue = (source: Record<string, unknown>, path: string): unknown => {
  if (!path) {
    return undefined;
  }

  return path.split('.').reduce<unknown>((accumulator, segment) => {
    if (accumulator === undefined || accumulator === null) {
      return undefined;
    }

    if (typeof accumulator !== 'object') {
      return undefined;
    }

    const nested = (accumulator as Record<string, unknown>)[segment];
    return nested === undefined ? undefined : nested;
  }, source);
};
