import type { ComponentProps, JSX, ValidComponent } from "@solidjs/web";
import type { BoxMod } from "#/src/box-mod.ts";
import type { OsechiTheme } from "#/src/create-theme.ts";
import type { WithoutElements } from "#/src/element-valued.ts";
import type { InputContext } from "#/src/input-offsets.ts";
import { stylePropKeys } from "#/src/style-prop-table.ts";
import type { StyleProps } from "#/src/style-props.ts";
import type {
  CustomProperties,
  PartRecord,
  Style,
  StyleValue,
  ThemeForm,
} from "#/src/styles-api.ts";

export type PartAttributes = Readonly<Record<string, string | number | boolean | undefined>> & {
  readonly class?: never;
  readonly style?: never;
};

type DataProps = {
  /** Each entry becomes a `data-*` attribute on the root: a string names one that is present, a record gives each key its value and drops `undefined`, `null`, `""` and `false`, and a list applies its entries in order, nested to any depth. A key loses its `data-` prefix, turns kebab-case and gets the prefix back; one that is then empty or holds a space, a control character, a noncharacter or one of `"'<>/=` writes nothing, and the rest of the mod is written. An attribute it gives a value writes over `variant`, `size` and the data attribute the component writes on its root; one it drops leaves the component's, so `mod={{ inline: false }}` keeps `data-inline` on a `Center` that is `inline`. The data attributes the component's behaviour writes, such as a tab's `data-selected`, sit over it. */
  mod?: BoxMod;
  /** Written as `data-variant` on the root. */
  variant?: string;
  /** Written as `data-size` on the root, unless it is a number or a string that reads as one: a number or a CSS length such as `"5rem"`, a `calc(` or `var(` value, or several words. It never becomes the element's own `size` attribute, as on an `<input>`: give that in the root's `attributes`, whose `size` a function given as `component` receives as its own `size` prop, except from `Box`. */
  size?: string | number;
};

export type StylesApiProps<Styles, Given = never, Context = undefined> = DataProps & {
  /** They go next to each part's own classes. A function receives the theme, the component's props that hold no element and the context, and gives the record. The context is what the component works out for itself, such as the `size` a `Pill` takes from its group, and `undefined` when it works out nothing. A field such as `TextInput` gives the context of its `Input` for the parts of that `Input`, and `undefined` for its others. */
  classes?: ThemeForm<WithoutElements<Given>, PartRecord<Styles, JSX.ClassValue>, Context>;
  /** A function receives what one given to `classes` does, and gives the record. */
  styles?: ThemeForm<WithoutElements<Given>, PartRecord<Styles, JSX.CSSProperties>, Context>;
  /** Receives the theme, the component's props and the context that `classes` describes, and gives each part custom properties, which sit over its `styles` and the component's own value of the same variable, and under the root's `style`. */
  vars?: (
    theme: OsechiTheme,
    props: Given,
    context: Context,
  ) => PartRecord<Styles, CustomProperties>;
  unstyled?: boolean;
  /** Each goes on the part it names, but a key that is empty or holds a space, a control character, a noncharacter or one of `"'<>/=` writes nothing, and so do `children`, `innerHTML`, `innerText`, `textContent`, `ref`, a key that starts with `prop:` and one that starts with `on` and a capital letter. A key that starts with `aria-`, in any case, is written in lowercase, and a boolean given to it as `"true"` or `"false"`, here or as a prop to a root that is an element; a function given as `component` without `renderRoot` receives such a prop unchanged. On any other key, `true` writes the attribute empty and `false` leaves it out. A value that is not a string, a number or a boolean, such as `null`, an object, a list or a function, writes nothing and leaves the value given under it, as does such a value given to an `aria-*` prop, to a `data-*` prop or to a prop the component writes itself, such as a `Loader`'s `role`; an empty string is written as given. On the root it sits over `variant`, `size`, `mod` and the component's own data attributes, such as a `Center`'s `data-inline`, and under the data attributes its behaviour writes, such as a tab's `data-selected` and `data-orientation`, under the component's other attributes and under the props given to the component; on another part, under the attributes the component gives that part. An attribute the component's behaviour leaves to the caller, such as a tab's `aria-label` or a tab panel's `aria-labelledby`, takes the given value, as a prop given to the component does: `hidden: true` hides the selected panel, but `hidden: false` does not show a panel that is not selected, since the behaviour writes its `hidden`, and a `data-selected` shows on a tab that is not selected, since the behaviour writes none there. With `renderRoot`, the root's are written here and the function receives no `attributes`. A function given as `component` receives each of the root's as a prop, written by these rules, and neither `attributes`, `classes`, `styles` nor `unstyled`: the other parts named here are this component's own. `Box` differs: it hands that function `attributes`, `classes`, `styles` and `unstyled`, and only the root's data attributes as props of their own. A part that is another component of this library, such as the `close` part of `Modal` and `Modal.Root`, a `CloseButton`, takes only its data attributes from here; give it the others through its own props, such as `closeButtonProps`. */
  attributes?: Partial<Record<keyof Styles, PartAttributes>>;
};

export type ControlledProps<V, Details extends unknown[] = []> = {
  /** Giving it makes the component controlled: the component changes only when it does. Giving `undefined` again makes it uncontrolled, with the value it had before it was controlled. Where its type takes `null`, `null` selects nothing. */
  value?: V;
  /** Where its type takes `null`, `null` selects nothing. */
  defaultValue?: V;
  /** Called with the value a request asks for. A component that reports why it changes gives `details` as the second argument. */
  onChange?: (value: V, ...details: Details) => void;
};

export type OpenedProps = {
  /** Whether the modal is open. The app's `opened` stays the source of truth: `onClose` asks for `false`. */
  opened: boolean;
  /** Called when the user closes the modal, by Escape, a press outside it or its close button; a change the app makes to `opened` does not call it. */
  onClose?: () => void;
};

type StylesApiPropKey = keyof StylesApiProps<object>;

export type OwnableKey = "variant" | "size";

const passedToAComponentRoot = {
  classes: true,
  styles: true,
  vars: false,
  unstyled: true,
  attributes: true,
  mod: false,
  variant: false,
  size: false,
} satisfies Record<StylesApiPropKey, boolean>;

function isStylesApiPropKey(name: PropertyKey): name is StylesApiPropKey {
  return Object.hasOwn(passedToAComponentRoot, name);
}

export function isPassedToAComponentRoot(key: PropertyKey): boolean {
  return isStylesApiPropKey(key) && passedToAComponentRoot[key];
}

export const stylesApiPropKeys = Object.keys(passedToAComponentRoot).filter(isStylesApiPropKey);

export const handledKeys = [
  "class",
  "style",
  "component",
  "renderRoot",
  "wrappedTheme",
  ...stylesApiPropKeys,
  ...stylePropKeys,
] as const;

export type HandledKey = (typeof handledKeys)[number];

export type Styling = {
  /** They go on the root, next to the component's own classes. */
  class?: JSX.ClassValue;
  /** It goes on the root, over the component's own style. A function receives the theme, and a list applies its entries in order, a later declaration winning. A string is written as given, a repeated property and an `!important` mark included. */
  style?: StyleValue;
};

type GivenTo<OwnProps> = Readonly<OwnProps & Omit<DataProps, keyof OwnProps>>;

type RefusedBy<T extends ValidComponent> = {
  [Key in keyof ComponentProps<T> & keyof StyleProps]-?: [
    NonNullable<ComponentProps<T>[Key]>,
  ] extends [never]
    ? Key
    : never;
}[keyof ComponentProps<T> & keyof StyleProps];

type ContextCarried<Part extends string> = ["input" | "section"] extends [Part]
  ? InputContext | undefined
  : undefined;

export type ElementProps<
  T extends ValidComponent,
  Styles,
  OwnProps extends object = object,
  CarriedPart extends string = never,
  Context = ContextCarried<CarriedPart>,
  Given extends object = OwnProps,
> = OwnProps &
  Omit<
    StylesApiProps<Styles & { readonly [Part in CarriedPart]: unknown }, GivenTo<Given>, Context>,
    Extract<keyof OwnProps, OwnableKey>
  > &
  StyleProps &
  Styling &
  Omit<ComponentProps<T>, keyof OwnProps | HandledKey>;

export type RootGiven = {
  readonly class: JSX.ClassValue;
  readonly style: Style | undefined;
  readonly [attribute: string]: unknown;
};

export type PolymorphicProps<
  T extends ValidComponent,
  Styles,
  OwnProps extends object = object,
  CarriedPart extends string = never,
  Context = ContextCarried<CarriedPart>,
> = ElementProps<
  T,
  Styles,
  OwnProps & {
    component?: T;
    /** Renders the element `component` names in place of it: it is given every prop of that element, `class` and `style` among them, and the element it returns takes its place. That element is the root, or on `Input` and `InputBase` the control. Those two refuse `children` when no `component` is given, so put the content of a control that `renderRoot` renders inside the function. */
    renderRoot?: (root: RootGiven) => JSX.Element;
  } & { [Key in RefusedBy<T>]?: never },
  CarriedPart,
  Context,
  OwnProps
>;

export type ContextOf<Props> = Props extends { readonly vars?: infer Given }
  ? NonNullable<Given> extends (theme: never, props: never, context: infer Context) => unknown
    ? Context
    : undefined
  : undefined;
