import { createUncontrolled } from "@osechi/primitives";

type ConsumerValueOptions<T> = {
  value: () => T | undefined;
  defaultValue: () => T | undefined;
  finalValue: () => T;
  onChange: (value: T) => void;
};

export function createConsumerValue<T>(
  options: ConsumerValueOptions<T>,
): [value: () => T, setValue: (value: T) => void] {
  const [value, setValue] = createUncontrolled<T>(options);
  return [value, setValue];
}
