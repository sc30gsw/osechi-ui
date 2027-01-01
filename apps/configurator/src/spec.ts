import type { JSX } from "@solidjs/web";

export type Literal = string | number | boolean;

export type Value = Literal | PlainData;

export type PlainData = { readonly [key: string]: Value | null } | readonly (Value | null)[];

export type FreeEntry = false | "text" | "number" | "text-or-number";

export type Entry = {
  readonly literals: readonly (Literal | null)[];
  readonly open: FreeEntry;
  readonly object: boolean;
};

export type Entries = Readonly<Record<string, Entry>>;

export type Shape =
  | { readonly kind: "one-of"; readonly literals: readonly (Literal | null)[] }
  | { readonly kind: "text" | "number" }
  | { readonly kind: "list"; readonly of: Shape }
  | {
      readonly kind: "object";
      readonly required: readonly string[];
      readonly members: Readonly<Record<string, Shape>>;
      readonly rest?: Shape;
    }
  | { readonly kind: "either"; readonly shapes: readonly Shape[] };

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
  readonly open: FreeEntry;
  readonly scale?: string;
  readonly color?: { readonly palettes: readonly string[]; readonly shades: readonly string[] };
  readonly entries?: Entries;
  readonly shape?: Shape;
};

export type ControlKind =
  | { readonly kind: "switch" }
  | { readonly kind: "segmented"; readonly options: readonly Literal[] }
  | { readonly kind: "select"; readonly options: readonly Literal[]; readonly unset: boolean }
  | { readonly kind: "scale"; readonly steps: readonly string[]; readonly free: FreeEntry }
  | {
      readonly kind: "color";
      readonly palettes: readonly string[];
      readonly shades: readonly string[];
    }
  | { readonly kind: "text" }
  | { readonly kind: "number" }
  | { readonly kind: "json"; readonly entries: Entries | undefined }
  | { readonly kind: "fixed" };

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
  readonly from: string;
  readonly props: readonly PropSpec[];
  readonly initial: Values;
  readonly first?: readonly string[];
  readonly scene?: Scene;
};

export type Element = {
  readonly name: string;
  readonly from: string;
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
