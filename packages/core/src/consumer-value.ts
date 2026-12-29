import { createShownValue } from "#/src/shown-value.ts";

type ConsumerValueOptions<T> = {
  value: () => T | undefined;
  defaultValue: () => T | undefined;
  finalValue: () => T;
  onChange: (value: T) => void;
};

export function createConsumerValue<T>(
  options: ConsumerValueOptions<T>,
): [value: () => T, setValue: (value: T) => void] {
  const [value, setValue] = createShownValue<T>(options);
  return [value, setValue];
}
