import type { JSX } from "@solidjs/web";

export type Literal = string | number | boolean;

/** A value the configurator gives a prop: a literal, or plain data for an object prop. */
export type Value = Literal | PlainData;

export type PlainData = { readonly [key: string]: Value | null } | readonly (Value | null)[];

export type Open = false | "text" | "number" | "text-or-number";

/**
 * One public prop, as the generator serves it: the keys of its generated argType's control and
 * what its type tells beyond them.
 */
export type PropSpec = {
  readonly name: string;
  readonly group: string;
  readonly shared: boolean;
  readonly type: string;
  readonly description: string;
  readonly required: boolean;
  readonly control: false | { readonly type: "boolean" | "text" | "number" | "object" | "select" };
  readonly options?: readonly Literal[];
  readonly defaultValue?: Literal;
  readonly literals: readonly Literal[];
  readonly open: Open;
  readonly scale?: string;
  readonly color?: { readonly palettes: readonly string[]; readonly shades: readonly string[] };
};

export type ControlKind =
  | { readonly kind: "switch" }
  | { readonly kind: "segmented"; readonly options: readonly Literal[] }
  | { readonly kind: "select"; readonly options: readonly Literal[]; readonly unset: boolean }
  | { readonly kind: "scale"; readonly steps: readonly string[]; readonly free: Open }
  | {
      readonly kind: "color";
      readonly palettes: readonly string[];
      readonly shades: readonly string[];
    }
  | { readonly kind: "text" }
  | { readonly kind: "number" }
  | { readonly kind: "json" }
  | { readonly kind: "fixed" };

/** A component, or a scene, of any props: the configurator gives it the props it is set to. */
export type Renders = (props: never) => JSX.Element;

export type Values = Readonly<Record<string, unknown>>;

type Scene = {
  readonly render: Renders;
  readonly before: readonly Token[];
  readonly after: readonly Token[];
};

export type ConfiguratorInput = {
  readonly component: Renders;
  readonly name: string;
  readonly props: readonly PropSpec[];
  readonly initial: Values;
  readonly first?: readonly string[];
  readonly scene?: Scene;
};

export type Element = {
  readonly name: string;
  readonly props: readonly (readonly [string, Value])[];
  readonly children?: string;
};

export type TokenKind =
  | "keyword"
  | "tag"
  | "attribute"
  | "string"
  | "number"
  | "punctuation"
  | "text";

export type Token = { readonly kind: TokenKind; readonly text: string };
