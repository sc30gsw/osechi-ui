import type { JSX } from "@solidjs/web";

export type ElementValued<Props> = {
  [Key in keyof Props]-?: 0 extends 1 & Props[Key]
    ? never
    : JSX.Element extends Props[Key]
      ? Key
      : never;
}[keyof Props];

export type WithoutElements<Props> = [Props] extends [never]
  ? never
  : Omit<Props, ElementValued<Props>>;
