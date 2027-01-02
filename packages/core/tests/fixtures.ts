import type { JSX } from "@solidjs/web";
import { merged, tablesIn } from "#/spec/collected.ts";
import type { LibraryExports } from "../../../scripts/library-exports.ts";
import type { MovingPanel } from "#/src/panel-motion.ts";
import type { StylesApiProps } from "#/src/part-props.ts";
import type { DisplayPropName } from "#/src/style-prop-table.ts";

type PropsOf<Component> = Component extends (props: infer Props) => unknown ? Props : never;

type TakesEachDisplayProp<Props> = {
  [Key in DisplayPropName]: Key extends keyof Props
    ? [NonNullable<Props[Key]>] extends [never]
      ? false
      : true
    : true;
}[DisplayPropName];

export type TakesDisplay<Props> =
  boolean extends TakesEachDisplayProp<Props> ? never : TakesEachDisplayProp<Props>;

type Polymorphic<Component> = "component" extends keyof PropsOf<Component> ? true : false;

export type ComponentName = {
  [Name in keyof LibraryExports]: LibraryExports[Name] extends (props: infer Props) => unknown
    ? keyof StylesApiProps<object> extends keyof Props
      ? Name
      : never
    : never;
}[keyof LibraryExports];

type TakesAnything<Value> = 0 extends 1 & Value ? true : false;

type ElementValued<Props> = {
  [Key in keyof Props]-?: TakesAnything<Props[Key]> extends true
    ? never
    : JSX.Element extends Props[Key]
      ? Key
      : never;
}[keyof Props];

type HandlersTypedNever<Props> = {
  [Key in keyof Props & `on${string}`]-?: [Exclude<Props[Key], undefined>] extends [never]
    ? Key
    : never;
}[keyof Props & `on${string}`];

type OtherPartOf<Props> = Props extends { classes?: infer Classes }
  ? Exclude<keyof Exclude<NonNullable<Classes>, (...args: never[]) => unknown>, "root">
  : never;

type OutOfAnAgentsReach =
  | "told by its parent"
  | "a button that the fixture writes"
  | "a list that opens"
  | "a date"
  | "a text that turns into a field"
  | "a slider"
  | "a choice"
  | "a file"
  | "a password"
  | "a button of the data grid";

type Fixture<Component> = {
  tag: string;
  booleanAttribute: string;
  takesDisplay: true & TakesDisplay<PropsOf<Component>>;
  polymorphic: Polymorphic<Component>;
  elementProps: Record<
    ElementValued<PropsOf<Component>>,
    true | "flag" | "state" | "sole" | "removable" | "membersOnly"
  >;
  props: PropsOf<Component>;
  partsShowingEachProp?: number;
  rendersWith?: readonly (keyof PropsOf<Component>)[];
  drawings?: readonly PropsOf<Component>[];
  keptOff?: Partial<PropsOf<Component>>;
  shownWith?: { readonly [Key in keyof PropsOf<Component>]?: PropsOf<Component> };
  hiddenBy?: { readonly [Key in keyof PropsOf<Component>]?: keyof PropsOf<Component> };
  drawnInTheCarrier?: readonly (keyof PropsOf<Component>)[];
  standalone?: true;
  ringDrawnBy?: ComponentName;
  within?: keyof LibraryExports;
  withinProps?: Readonly<Record<string, unknown>>;
  besideItsTarget?: string;
  refusesAs?: string;
  carrier?: keyof LibraryExports;
  carrierProps?: Readonly<Record<string, unknown>>;
  ownAttributes?: readonly (keyof PropsOf<Component>)[];
  controlPart?: string;
  rootTakesNoId?: true;
  outOfAnAgentsReach?: OutOfAnAgentsReach;
  namesAPart?: readonly string[];
  controlOwner?: ComponentName;
  takesAPressBeforeItHydrates?: true;
  stateMarks?: readonly {
    readonly props: Partial<PropsOf<Component>>;
    readonly marks: readonly `data-${string}`[];
  }[];
  wraps?: string;
  paintsAColor?: true;
  handlersHeardOffItsRef?: readonly (`on${string}` & keyof PropsOf<Component>)[];
  handlersNotTaken?: readonly HandlersTypedNever<PropsOf<Component>>[];
  containerInsideRoot?: true;
  besideTheRoot?: readonly string[];
  partsMissingFromServerMarkup?: readonly string[];
  elementPropsMissingFromServerMarkup?: readonly ElementValued<PropsOf<Component>>[];
  drawnBy?: {
    readonly [Part in OtherPartOf<PropsOf<Component>>]?:
      | ComponentName
      | { readonly component: ComponentName; readonly part: string };
  };
  rendersOnlyInTheBrowser?: true;
  drawsLeastWith?: Readonly<Partial<PropsOf<Component>>>;
  drawnWith?: {
    readonly [Part in OtherPartOf<PropsOf<Component>>]?: Readonly<Partial<PropsOf<Component>>>;
  };
  placedFromTheLeft?: readonly OtherPartOf<PropsOf<Component>>[];
  keptStyle?: Readonly<Record<string, string>>;
  keptStylesOutsideParts?: Readonly<Record<string, Readonly<Record<string, string>>>>;
  behaviourWrites?: { readonly [Part in OtherPartOf<PropsOf<Component>>]?: readonly string[] };
  behaviourWritesUnstyled?: {
    readonly [Part in OtherPartOf<PropsOf<Component>> | "root"]?: readonly string[];
  };
  keptPartStyles?: Readonly<Record<string, Readonly<Record<string, string>>>>;
  followedBy?: OtherPartOf<PropsOf<Component>>;
};

type MotionOf<Name> = Name extends MovingPanel
  ? { keepsMotionUnstyled: true }
  : { keepsMotionUnstyled?: never };

export type FixtureOf<Name> = Name extends ComponentName
  ? Fixture<LibraryExports[Name]> & MotionOf<Name>
  : never;

type FixtureRows = Readonly<Record<string, object>>;

export interface Fixtures {}

export const fixtures: {
  [Name in keyof LibraryExports as Name extends ComponentName ? Name : never]: FixtureOf<Name>;
} = merged(
  tablesIn<FixtureRows>(
    "packages/core/tests/fixtures",
    "Fixtures",
    import.meta.glob<Readonly<Record<string, FixtureRows>>>("./fixtures/*.ts", { eager: true }),
  ),
) as Partial<Fixtures> as Fixtures;

export const components = Object.entries(fixtures);

export const browserOnlyComponents = components
  .filter(([, fixture]) => "rendersOnlyInTheBrowser" in fixture)
  .map(([name]) => name);

export const polymorphicComponents = components
  .filter(([, { polymorphic }]) => polymorphic)
  .map(([name]) => name);

function componentsWhere(
  flag: string,
  holds: (fixture: Pick<Fixture<unknown>, "controlPart" | "elementProps">) => boolean,
): string[] {
  const names = components.filter(([, fixture]) => holds(fixture)).map(([name]) => name);
  if (names.length === 0) {
    throw new Error(`packages/core/tests/fixtures: no component's fixture has ${flag}.`);
  }
  return names;
}

export const inputComponents = componentsWhere(
  'controlPart "input" and sections',
  ({ controlPart, elementProps }) => controlPart === "input" && "leftSection" in elementProps,
);

export const loadingButtonComponents = components
  .filter(([, { tag, props }]) => tag === "button" && "loading" in props)
  .map(([name]) => name);

export const labelledInputComponents = componentsWhere(
  'controlPart "input", sections and a label',
  ({ controlPart, elementProps }) =>
    controlPart === "input" && "leftSection" in elementProps && "label" in elementProps,
);

export const neededToRender = (name: string): Record<string, unknown> => {
  if (!Object.hasOwn(fixtures, name)) return {};
  const { props, rendersWith = [] }: { props: object; rendersWith?: readonly PropertyKey[] } =
    fixtures[name as keyof typeof fixtures];
  return Object.fromEntries(rendersWith.map((prop) => [prop, Reflect.get(props, prop)]));
};
