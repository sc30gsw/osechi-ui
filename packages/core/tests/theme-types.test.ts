import { expectTypeOf, test } from "vite-plus/test";
import type { JSX } from "@solidjs/web";
import type {
  Accordion,
  AccordionControl,
  AccordionPanelProps,
  AccordionProps,
  Alert,
  Blockquote,
  Button,
  ButtonProps,
  CollapseProps,
  ComboboxProps,
  ComboboxSearchProps,
  CopyButton,
  EditableProps,
  FloatingIndicatorProps,
  FocusTrap,
  GroupProps,
  InputProps,
  OptionalPortal,
  OsechiTheme,
  MarqueeProps,
  PillGroupProps,
  PillProps,
  PinInputProps,
  Portal,
  Tabs,
  TabsIndicatorProps,
  TabsTabProps,
  TextInputProps,
  Transition,
} from "#/src/index.ts";

type Entries = NonNullable<OsechiTheme["components"]>;
type DefaultsOf<Name extends keyof Entries> = NonNullable<
  NonNullable<Entries[Name]>["defaultProps"]
>;
type FixedBy<Component extends { withProps: (fixed: never) => unknown }> = Parameters<
  Component["withProps"]
>[0];

test("a theme's defaultProps and withProps take no value, defaultValue or onChange", () => {
  expectTypeOf<DefaultsOf<"Tabs">>().toHaveProperty("orientation");
  expectTypeOf<FixedBy<typeof Tabs>>().toHaveProperty("orientation");
  expectTypeOf<DefaultsOf<"Tabs">>().not.toHaveProperty("value");
  expectTypeOf<DefaultsOf<"Tabs">>().not.toHaveProperty("defaultValue");
  expectTypeOf<DefaultsOf<"Tabs">>().not.toHaveProperty("onChange");
  expectTypeOf<FixedBy<typeof Tabs>>().not.toHaveProperty("value");
  expectTypeOf<FixedBy<typeof Tabs>>().not.toHaveProperty("defaultValue");
  expectTypeOf<FixedBy<typeof Tabs>>().not.toHaveProperty("onChange");
});

declare const button: typeof Button;
const link = () => button.withProps({ component: "a", href: "#top" });
const pressed = () => link()({ href: "#end", children: "End" });

test("a polymorphic component's withProps and theme defaults take any component, and what withProps gives takes that component's props", () => {
  expectTypeOf<ReturnType<typeof pressed>>().toEqualTypeOf<JSX.Element>();
  expectTypeOf<Parameters<ReturnType<typeof link>>[0]>().toHaveProperty("href");
  expectTypeOf<{ component: "a" }>().toExtend<DefaultsOf<"Button">>();
  expectTypeOf<{ component: (props: object) => JSX.Element }>().toExtend<DefaultsOf<"Button">>();
  expectTypeOf<{ component: 5 }>().not.toExtend<DefaultsOf<"Button">>();
});

test("what withProps gives carries extend and withProps", () => {
  expectTypeOf<ReturnType<typeof link>>().toHaveProperty("extend");
  expectTypeOf<ReturnType<typeof link>>().toHaveProperty("withProps");
});

test("a theme's components map names each exported component that has extend and withProps, and nothing else", () => {
  expectTypeOf<Entries>().toHaveProperty("Box");
  expectTypeOf<Entries>().toHaveProperty("TabsTab");
  expectTypeOf<Entries>().not.toHaveProperty("colorSchemeAttribute");
  expectTypeOf<Entries>().not.toHaveProperty("OsechiProvider");
  expectTypeOf<Entries>().not.toHaveProperty("DirectionProvider");
  expectTypeOf<Entries>().not.toHaveProperty("ModalStack");
});

type Partless =
  | "CopyButton"
  | "DownloadTrigger"
  | "FileButton"
  | "FocusTrap"
  | "OptionalPortal"
  | "Portal"
  | "Transition";

test("a theme's entry for a component with no parts takes its defaultProps, and no classes, styles or vars", () => {
  expectTypeOf<DefaultsOf<"Portal">>().toEqualTypeOf<FixedBy<typeof Portal>>();
  expectTypeOf<DefaultsOf<"OptionalPortal">>().toEqualTypeOf<FixedBy<typeof OptionalPortal>>();
  expectTypeOf<DefaultsOf<"CopyButton">>().toEqualTypeOf<FixedBy<typeof CopyButton>>();
  expectTypeOf<DefaultsOf<"FocusTrap">>().toEqualTypeOf<FixedBy<typeof FocusTrap>>();
  expectTypeOf<DefaultsOf<"Transition">>().toEqualTypeOf<FixedBy<typeof Transition>>();
  expectTypeOf<{ target: string; reuseTargetNode: false }>().toExtend<DefaultsOf<"Portal">>();
  expectTypeOf<{ target: 5 }>().not.toExtend<DefaultsOf<"Portal">>();
  expectTypeOf<{ withinPortal: false }>().toExtend<DefaultsOf<"OptionalPortal">>();
  expectTypeOf<{ timeout: 2000 }>().toExtend<DefaultsOf<"CopyButton">>();
  expectTypeOf<{ active: false }>().toExtend<DefaultsOf<"FocusTrap">>();
  expectTypeOf<{ duration: 100 }>().toExtend<DefaultsOf<"Transition">>();
  expectTypeOf<DefaultsOf<Partless>>().not.toHaveProperty("children");
  type Entry = NonNullable<Entries[Partless]>;
  expectTypeOf<{ classes: { root: string } }>().not.toExtend<Entry>();
  expectTypeOf<{ styles: { root: { color: string } } }>().not.toExtend<Entry>();
  expectTypeOf<{ vars: () => { root: object } }>().not.toExtend<Entry>();
});

test("a theme's defaultProps and withProps take no element, and still take a function", () => {
  const onClick = () => undefined;
  expectTypeOf<DefaultsOf<"Button">>().not.toHaveProperty("children");
  expectTypeOf<DefaultsOf<"TabsTab">>().not.toHaveProperty("leftSection");
  expectTypeOf<DefaultsOf<"TabsTab">>().not.toHaveProperty("rightSection");
  expectTypeOf<FixedBy<typeof AccordionControl>>().not.toHaveProperty("children");
  expectTypeOf<FixedBy<typeof AccordionControl>>().not.toHaveProperty("icon");
  expectTypeOf<{ onClick: typeof onClick }>().toExtend<DefaultsOf<"Button">>();
  expectTypeOf<{ onClick: typeof onClick }>().toExtend<FixedBy<typeof AccordionControl>>();
  expectTypeOf<DefaultsOf<"Accordion">>().toHaveProperty("chevron");
  expectTypeOf<FixedBy<typeof Accordion>>().toHaveProperty("chevron");
  expectTypeOf<DefaultsOf<"AccordionControl">>().not.toHaveProperty("chevron");
  expectTypeOf<FixedBy<typeof AccordionControl>>().not.toHaveProperty("chevron");
  expectTypeOf<DefaultsOf<"Alert">["title"]>().toEqualTypeOf<string | false | undefined>();
  expectTypeOf<FixedBy<typeof Alert>["title"]>().toEqualTypeOf<string | false | undefined>();
  expectTypeOf<DefaultsOf<"Notification">["action"]>().toEqualTypeOf<string | false | undefined>();
  expectTypeOf<DefaultsOf<"Blockquote">["cite"]>().toEqualTypeOf<string | false | undefined>();
  expectTypeOf<FixedBy<typeof Blockquote>["cite"]>().toEqualTypeOf<string | false | undefined>();
  expectTypeOf<DefaultsOf<"Alert">>().not.toHaveProperty("icon");
  expectTypeOf<{ title: false }>().toExtend<DefaultsOf<"Button">>();
  expectTypeOf<{ title: false }>().toExtend<FixedBy<typeof AccordionControl>>();
});

type ReceivedBy<Form> = Form extends (theme: never, props: infer Props, context: never) => unknown
  ? Props
  : never;
type ContextOf<Form> = Form extends (theme: never, props: never, context: infer Context) => unknown
  ? Context
  : never;

test("the function form of classes and styles receives the props that hold no element", () => {
  type Button = ReceivedBy<NonNullable<ButtonProps["classes"]>>;
  expectTypeOf<Button>().toHaveProperty("disabled");
  expectTypeOf<Button>().not.toHaveProperty("children");
  expectTypeOf<Button>().not.toHaveProperty("leftSection");
  expectTypeOf<Button>().not.toHaveProperty("rightSection");
  type Styles = ReceivedBy<NonNullable<ButtonProps["styles"]>>;
  expectTypeOf<Styles>().not.toHaveProperty("children");
  type Tab = ReceivedBy<NonNullable<TabsTabProps["classes"]>>;
  expectTypeOf<Tab>().toHaveProperty("value");
  expectTypeOf<Tab>().not.toHaveProperty("leftSection");
});

test("a function of classes, styles and vars receives the context of its component, in the prop and in the theme", () => {
  type Forms<Props extends { classes?: unknown; styles?: unknown; vars?: unknown }> =
    | ContextOf<NonNullable<Props["classes"]>>
    | ContextOf<NonNullable<Props["styles"]>>
    | ContextOf<NonNullable<Props["vars"]>>;
  type OfThePill = { readonly size: PillProps["size"]; readonly withinInput: boolean };
  type OfTheInput = {
    readonly offsetTop: boolean | undefined;
    readonly offsetBottom: boolean | undefined;
  };
  expectTypeOf<Forms<GroupProps>>().toEqualTypeOf<{ readonly childWidth: string }>();
  expectTypeOf<Forms<PillProps>>().toEqualTypeOf<OfThePill>();
  expectTypeOf<Forms<PillGroupProps>>().toEqualTypeOf<OfThePill>();
  expectTypeOf<Forms<FloatingIndicatorProps>>().toEqualTypeOf<{
    readonly shouldReduceMotion: boolean;
  }>();
  expectTypeOf<Forms<MarqueeProps>>().toEqualTypeOf<{ readonly copiesCount: number }>();
  expectTypeOf<Forms<InputProps>>().toEqualTypeOf<OfTheInput>();
  expectTypeOf<Forms<TextInputProps>>().toEqualTypeOf<OfTheInput | undefined>();
  expectTypeOf<Forms<PinInputProps>>().toEqualTypeOf<OfTheInput | undefined>();
  expectTypeOf<Forms<ComboboxSearchProps>>().toEqualTypeOf<OfTheInput | undefined>();
  expectTypeOf<Forms<ComboboxProps>>().toEqualTypeOf<OfTheInput | undefined>();
  expectTypeOf<Forms<ButtonProps>>().toEqualTypeOf<undefined>();
  expectTypeOf<Forms<EditableProps>>().toEqualTypeOf<undefined>();
  expectTypeOf<Forms<NonNullable<Entries["Group"]>>>().toEqualTypeOf<Forms<GroupProps>>();
  expectTypeOf<Forms<NonNullable<Entries["TextInput"]>>>().toEqualTypeOf<Forms<TextInputProps>>();
});

test("Accordion chevron takes text, a function, null and false", () => {
  expectTypeOf<string>().toExtend<NonNullable<AccordionProps["chevron"]>>();
  expectTypeOf<number>().toExtend<NonNullable<AccordionProps["chevron"]>>();
  expectTypeOf<() => JSX.Element>().toExtend<NonNullable<AccordionProps["chevron"]>>();
  expectTypeOf<null>().toExtend<AccordionProps["chevron"]>();
  expectTypeOf<false>().toExtend<AccordionProps["chevron"]>();
  expectTypeOf<JSX.Element>().not.toExtend<NonNullable<AccordionProps["chevron"]>>();
});

test("a part whose behaviour measures it takes a style string, as every root does", () => {
  type StyleOf<Props extends { style?: unknown }> = NonNullable<Props["style"]>;
  expectTypeOf<StyleOf<CollapseProps>>().toEqualTypeOf<StyleOf<ButtonProps>>();
  expectTypeOf<StyleOf<AccordionPanelProps>>().toEqualTypeOf<StyleOf<ButtonProps>>();
  expectTypeOf<StyleOf<TabsIndicatorProps>>().toEqualTypeOf<StyleOf<ButtonProps>>();
  expectTypeOf<string>().toExtend<StyleOf<CollapseProps>>();
});

type Other = NonNullable<OsechiTheme["other"]>;

test("a theme's other takes any key and reads one that is not declared as unknown", () => {
  expectTypeOf<{ heroHeight: string; links: { docs: string } }>().toExtend<Other>();
  expectTypeOf<Other["heroHeight"]>().toEqualTypeOf<unknown>();
});

test("a theme's cursorType and fontWeights take no other name", () => {
  expectTypeOf<{ cursorType: "grab" }>().not.toExtend<OsechiTheme>();
  expectTypeOf<{ medium: "600" }>().toExtend<NonNullable<OsechiTheme["fontWeights"]>>();
  expectTypeOf<NonNullable<OsechiTheme["fontWeights"]>>().not.toHaveProperty("semibold");
});
