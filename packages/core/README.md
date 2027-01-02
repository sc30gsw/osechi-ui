# @osechi/core

The components of Osechi UI, a component library for Solid 2.0. The components are written in StyleX and ship as JSX source with their styles compiled to plain class names and one stylesheet, so a consumer needs no StyleX build setup and installs no StyleX package. The headless layer is the platform where it has one: a modal is a `<dialog>`. `Tabs` takes it from UI SDK.

## Components

The package exports each component below with its props type, such as `AccordionProps`. Each member a component carries, such as `Accordion.Item`, is exported under its own name too, such as `AccordionItem`.

- `Accordion`, with `AccordionProps`, carries `Accordion.Item`, `Accordion.Control`, `Accordion.Panel`, `Accordion.Chevron`
- `Affix`, with `AffixProps`
- `Alert`, with `AlertProps`
- `AlphaSlider`, with `AlphaSliderProps`
- `AngleSlider`, with `AngleSliderProps`
- `AppShell`, with `AppShellProps`, carries `AppShell.Header`, `AppShell.Navbar`, `AppShell.Main`, `AppShell.Aside`, `AppShell.Footer`, `AppShell.Section`
- `AspectRatio`, with `AspectRatioProps`
- `Autocomplete`, with `AutocompleteProps`
- `Avatar`, with `AvatarProps`, carries `Avatar.Group`
- `BackgroundImage`, with `BackgroundImageProps`
- `Badge`, with `BadgeProps`
- `Blockquote`, with `BlockquoteProps`
- `Box`, with `BoxProps`
- `Breadcrumbs`, with `BreadcrumbsProps`, carries `Breadcrumbs.Ellipsis`
- `Burger`, with `BurgerProps`
- `Button`, with `ButtonProps`, carries `Button.Group`, `Button.GroupSection`
- `Card`, with `CardProps`, carries `Card.Section`
- `Cascader`, with `CascaderProps`
- `Center`, with `CenterProps`
- `Checkbox`, with `CheckboxProps`, carries `Checkbox.Group`, `Checkbox.Card`, `Checkbox.Indicator`
- `Chip`, with `ChipProps`, carries `Chip.Group`
- `CloseButton`, with `CloseButtonProps`
- `Code`, with `CodeProps`
- `Collapse`, with `CollapseProps`
- `ColorSwatch`, with `ColorSwatchProps`
- `ComboboxChevron`, with `ComboboxChevronProps`
- `ComboboxClearButton`, with `ComboboxClearButtonProps`
- `ComboboxDropdown`, with `ComboboxDropdownProps`
- `ComboboxEmpty`, with `ComboboxEmptyProps`
- `ComboboxFooter`, with `ComboboxFooterProps`
- `ComboboxGroup`, with `ComboboxGroupProps`
- `ComboboxHeader`, with `ComboboxHeaderProps`
- `ComboboxOption`, with `ComboboxOptionProps`
- `ComboboxOptions`, with `ComboboxOptionsProps`
- `ComboboxSearch`, with `ComboboxSearchProps`
- `CompareSlider`, with `CompareSliderProps`
- `Container`, with `ContainerProps`
- `DataList`, with `DataListProps`, carries `DataList.Item`, `DataList.ItemLabel`, `DataList.ItemValue`
- `Divider`, with `DividerProps`
- `Drawer`, with `DrawerProps`, carries `Drawer.Root`, `Drawer.Overlay`, `Drawer.Content`, `Drawer.Header`, `Drawer.Title`, `Drawer.CloseButton`, `Drawer.Body`, `Drawer.Footer`
- `Editable`, with `EditableProps`, carries `Editable.Area`, `Editable.Preview`, `Editable.Input`, `Editable.Textarea`, `Editable.Control`, `Editable.EditTrigger`, `Editable.SubmitTrigger`, `Editable.CancelTrigger`
- `EmptyState`, with `EmptyStateProps`, carries `EmptyState.Indicator`, `EmptyState.Title`, `EmptyState.Description`, `EmptyState.Actions`
- `Fieldset`, with `FieldsetProps`
- `FileInput`, with `FileInputProps`
- `FlatTreeNode`, with `FlatTreeNodeProps`
- `Flex`, with `FlexProps`
- `FloatingIndicator`, with `FloatingIndicatorProps`
- `Grid`, with `GridProps`, carries `Grid.Col`
- `Group`, with `GroupProps`
- `Highlight`, with `HighlightProps`
- `HueSlider`, with `HueSliderProps`
- `IconButton`, with `IconButtonProps`, carries `IconButton.Group`, `IconButton.GroupSection`
- `Image`, with `ImageProps`
- `ImageCropper`, with `ImageCropperProps`, carries `ImageCropper.Viewport`, `ImageCropper.Image`, `ImageCropper.Controls`
- `Indicator`, with `IndicatorProps`
- `Input`, with `InputProps`, carries `Input.Wrapper`, `Input.ClearButton`, `Input.Label`, `Input.Description`, `Input.Error`, `Input.Success`, `Input.Placeholder`
- `InputBase`, with `InputBaseProps`
- `JsonInput`, with `JsonInputProps`
- `Kbd`, with `KbdProps`
- `Link`, with `LinkProps`
- `List`, with `ListProps`, carries `List.Item`
- `Loader`, with `LoaderProps`
- `LoadingOverlay`, with `LoadingOverlayProps`
- `Mark`, with `MarkProps`
- `Marquee`, with `MarqueeProps`
- `MaskInput`, with `MaskInputProps`
- `MenuDivider`, with `MenuDividerProps`
- `MenuDropdown`, with `MenuDropdownProps`
- `MenuItem`, with `MenuItemProps`
- `MenuLabel`, with `MenuLabelProps`
- `Modal`, with `ModalProps`, carries `Modal.Root`, `Modal.Overlay`, `Modal.Content`, `Modal.Header`, `Modal.Title`, `Modal.CloseButton`, `Modal.Body`, `Modal.Stack`
- `MultiSelect`, with `MultiSelectProps`
- `NativeSelect`, with `NativeSelectProps`
- `NavLink`, with `NavLinkProps`
- `Notification`, with `NotificationProps`
- `NumberFormatter`, with `NumberFormatterProps`
- `NumberInput`, with `NumberInputProps`
- `OverflowList`, with `OverflowListProps`
- `Overlay`, with `OverlayProps`
- `Pagination`, with `PaginationProps`, carries `Pagination.Root`, `Pagination.Control`, `Pagination.Dots`, `Pagination.First`, `Pagination.Last`, `Pagination.Next`, `Pagination.Previous`, `Pagination.Items`, `Pagination.Label`
- `Paper`, with `PaperProps`
- `PasswordInput`, with `PasswordInputProps`
- `Persona`, with `PersonaProps`, carries `Persona.Avatar`, `Persona.Presence`, `Persona.Text`
- `PhoneInput`, with `PhoneInputProps`
- `Pill`, with `PillProps`, carries `Pill.Group`
- `PillsInput`, with `PillsInputProps`, carries `PillsInput.Field`
- `PinInput`, with `PinInputProps`
- `PopoverDropdown`, with `PopoverDropdownProps`
- `PopoverScrollArea`, with `PopoverScrollAreaProps`
- `Progress`, with `ProgressProps`, carries `Progress.Root`, `Progress.Section`, `Progress.Label`
- `QRCode`, with `QRCodeProps`
- `Radio`, with `RadioProps`, carries `Radio.Group`, `Radio.Card`, `Radio.Indicator`
- `RangeSlider`, with `RangeSliderProps`
- `Rating`, with `RatingProps`
- `RingProgress`, with `RingProgressProps`
- `RollingNumber`, with `RollingNumberProps`
- `ScrollArea`, with `ScrollAreaProps`, carries `ScrollArea.Autosize`
- `Scroller`, with `ScrollerProps`
- `SegmentedControl`, with `SegmentedControlProps`
- `Select`, with `SelectProps`
- `SemiCircleProgress`, with `SemiCircleProgressProps`
- `SimpleGrid`, with `SimpleGridProps`
- `Skeleton`, with `SkeletonProps`
- `Slider`, with `SliderProps`
- `Space`, with `SpaceProps`
- `Splitter`, with `SplitterProps`, carries `Splitter.Pane`
- `Spoiler`, with `SpoilerProps`
- `Stack`, with `StackProps`
- `Stat`, with `StatProps`, carries `Stat.Label`, `Stat.Value`, `Stat.Diff`, `Stat.Icon`, `Stat.Countdown`
- `Stepper`, with `StepperProps`, carries `Stepper.Step`, `Stepper.Completed`
- `Switch`, with `SwitchProps`, carries `Switch.Group`
- `Table`, with `TableProps`, carries `Table.Thead`, `Table.Tbody`, `Table.Tfoot`, `Table.Tr`, `Table.Th`, `Table.Td`, `Table.Caption`, `Table.ScrollContainer`, `Table.DataRenderer`
- `TableOfContents`, with `TableOfContentsProps`
- `Tabs`, with `TabsProps`, carries `Tabs.Indicator`, `Tabs.List`, `Tabs.Tab`, `Tabs.Panel`
- `TagsInput`, with `TagsInputProps`
- `Text`, with `TextProps`
- `TextInput`, with `TextInputProps`
- `Textarea`, with `TextareaProps`
- `ThemeIcon`, with `ThemeIconProps`
- `Tilt`, with `TiltProps`, carries `Tilt.Layer`
- `Timeline`, with `TimelineProps`, carries `Timeline.Item`
- `Timer`, with `TimerProps`, carries `Timer.Segment`, `Timer.Separator`, `Timer.Control`, `Timer.parse`
- `Title`, with `TitleProps`
- `Toggle`, with `ToggleProps`
- `Tooltip`, with `TooltipProps`, carries `Tooltip.Group`, `Tooltip.Floating`
- `Tree`, with `TreeProps`
- `Typography`, with `TypographyProps`
- `UnstyledButton`, with `UnstyledButtonProps`
- `VisuallyHidden`, with `VisuallyHiddenProps`

## Build it

From the repository root, with the Vite+ CLI (`vp`). Without a global `vp`, put `pnpm exec` in front of each command.

```bash
vp install
```

```bash
vp run -r build
```

`build.ts` runs Babel with the StyleX plugin through `build-pipeline.ts` and writes `dist/*.jsx` (StyleX compiled away, JSX kept), the declarations `dist/*.d.ts` (`tsc` over the sources, rewritten by `build-declarations.ts` so they name no StyleX type and no `#/` path; a type error does not stop the build, since `vp check` reports it), and `dist/styles.css` (the layer order, the SDK's hidden rule inside `@layer ui-sdk`, then every other rule inside `@layer osechi`) and `dist/tailwind.css`, the entry for a Tailwind v4 app that the bullet on layers below describes. A consumer imports the components from `@osechi/core` and the stylesheet from `@osechi/core/styles.css`, or, in a Tailwind v4 app, `@osechi/core/tailwind.css`. An app that uses few components can load less CSS, as "Load the CSS of the components you use" says. The stylesheet sets no page font: the page's text keeps the app's font, and the library's own text takes `--osechi-font-family`, as the font bullet below says.

## Build your own parts

An app builds parts of its own on the same behaviour as this library, UI SDK, from `@osechi/core/ui-sdk`. It installs `@osechi/core` and nothing more.

The entry holds `createBehaviour`, which is this library's, and every name of `@ui-sdk/core` but those of its `/testing`, which are in `@osechi/core/testing`, and of its `/renderer`. The SDK's guide works for the names and the options of `@ui-sdk/core`: import each from `@osechi/core/ui-sdk`. The names of `@ui-sdk/solid` are not in the entry. Where the guide uses its `createParts`, `usePart` or `usePrimitive`, use `createBehaviour` and `behaviour.slot`. `createParts` of `@osechi/core/authoring` shares only the name.

This dialog has the look of `Button` and `Paper`:

```tsx
import { Button, Paper } from "@osechi/core";
import { createBehaviour, dialog } from "@osechi/core/ui-sdk";
import { Portal } from "@solidjs/web";
import { Show } from "solid-js";

export function DeleteDialog(props: { onAsk: () => void }) {
  const behaviour = createBehaviour(dialog, () => ({}));
  return (
    <>
      <Button {...behaviour.slot("trigger", { own: () => ({ onClick: () => props.onAsk() }) })}>
        Delete
      </Button>
      <Show when={behaviour.present("content")}>
        <Portal>
          <Paper p="md" {...behaviour.slot("content")}>
            <h2 {...behaviour.slot("title")}>Delete the file?</h2>
            <Button {...behaviour.slot("close")}>Keep it</Button>
          </Paper>
        </Portal>
      </Show>
    </>
  );
}
```

- **`createBehaviour(primitive, options)`** makes one instance. `options` is a function, so a prop or a signal that it reads stays in step.
- **`behaviour.slot(name, { props, own })`** gives the attributes, the handlers and the `ref` of one part. Spread them on an element or on a component of this library, such as `Tabs.Tab`.
  - `props` is a function that gives what the slot asks for, such as the `value` of a tab. The types say which slot needs it.
  - `own` is a function that gives your own handlers, `ref`, `class`, `style` and `id` for that element. Your handler runs first, and `event.preventDefault()` in it stops the SDK's. Give them in `own`, not beside the spread, where one of the two would replace the other. A value that changes, such as a class from a signal, is followed. Read each signal inside `props` or `own`. The `ref` that `own` gives first is called once for each element, so make a `ref` that comes from a function, such as `createClickOutside(...)`, in the body of your component and name it in `own`. One made inside `own` stops working when a value there changes.
- **`behaviour.present(name)`** says whether the part is on the page now, for the `when` of a `Show`.
- **`behaviour.api`** holds the methods of the instance, for your handlers. JSX does not follow what such a method returns. To show the state, take it from the option that reports it, such as `onPressedChange`, into a signal.
- **A behaviour that the SDK lacks** is one you write with `definePrimitive`, `createRovingFocus`, `createTypeahead` and its other helpers, and give to `createBehaviour`.
- **A part with `classes`, `styles`, style props and default props from the theme** takes its props from `createParts` of `@osechi/core/authoring`, which `behaviour.bind` joins to the slots. Style it with plain CSS through its stable classes, such as `osechi-Star-root`. StyleX is not needed.

```tsx
import { createParts, type ElementProps } from "@osechi/core/authoring";
import { createBehaviour, toggle } from "@osechi/core/ui-sdk";
import { createSignal } from "solid-js";

const parts = { root: {}, icon: {} };

export function Star(props: ElementProps<"button", typeof parts, object>) {
  const [pressed, setPressed] = createSignal(false);
  const behaviour = createBehaviour(toggle, () => ({ onPressedChange: setPressed }));
  const { root, part } = behaviour.bind(createParts("Star", parts, props, { keep: ["children"] }), {
    root: { slot: "root" },
  });
  return (
    <button {...root}>
      <span {...part("icon")}>{pressed() ? "★" : "☆"}</span>
      {props.children}
    </button>
  );
}
```

### Style them with your own CSS

A part takes its look from your `class`, whichever tool writes it. The SDK brings no look. Its state is on the element, as `aria-pressed`, `data-open` and the like, so a style can follow it.

With Tailwind CSS, in an app that imports `@osechi/core/tailwind.css`:

```tsx
<button
  {...behaviour.slot("root", {
    own: () => ({ class: "rounded-full px-3 aria-pressed:bg-amber-300" }),
  })}
>
  Favourite
</button>
```

With StyleX, in an app that has the StyleX plugin in its own build:

```tsx
const styles = stylex.create({
  star: {
    color: "black",
    backgroundColor: {
      default: "white",
      ":is([aria-pressed='true'])": "gold",
    },
  },
});

<button {...behaviour.slot("root", { own: () => stylex.attrs(styles.star) })}>Favourite</button>;
```

Both work the same on a component of this library: on `Button`, your class beats the library's own look.

The names, options and slots from the SDK follow the SDK's version, which is a beta. A release of this library that moves to a newer SDK can change them. An app that uses only the components of this library is not affected, and its bundle holds nothing of this entry.

## Test your own parts and pages

`@osechi/core/testing` holds the test tools of UI SDK, every name of `@ui-sdk/core/testing`, and `checkAgentReach`. Import it only in tests.

`checkPattern` presses the keys that an ARIA pattern asks for, and fails with a list of what is wrong:

```tsx
import { checkPattern, settle } from "@osechi/core/testing";
import { render } from "@solidjs/web";

render(() => <PlanTabs />, document.body);
await settle();
await checkPattern(document.querySelector('[role="tablist"]')!, "tabs");
```

`checkAgentReach` fails with a list of the links, buttons and fields that a person can use on the page and an agent cannot:

```tsx
import { AgentFields } from "@osechi/core/agent";
import { checkAgentReach, settle } from "@osechi/core/testing";
import { createAgent } from "@osechi/core/ui-sdk";
import { render } from "@solidjs/web";

const agent = createAgent();
render(
  () => (
    <AgentFields>
      <SettingsPage />
    </AgentFields>
  ),
  document.body,
);
await settle();
checkAgentReach(agent);
// Controls that an agent cannot use: 1. ...
// - <button type="button"> "Save"
```

- Make the agent before the page renders, as the SDK asks.
- Run the test in a browser. The check reads what the page lays out.
- It checks what the page shows now. Open a dialog, a menu or a tab first to check what is in it.
- Give an element as the second argument to check only what is inside it.
- Some components of this library are not in reach of an agent yet, and the check lists them too. "How it is built" below names the ones that are, under `AgentFields`.
- Put `data-agent-hidden` on what no agent should use. The agent does not see it, and the check leaves it out.
- An agent finds a button by its text. Give two plain buttons of one dialog different texts. An agent can press neither of two with the same text, and the check does not list them.
- An agent lists 100 components at once. On a longer page the check asks for a smaller part.

## Load the CSS of the components you use

`@osechi/core/styles.css` holds the CSS of every component. An app that uses a few of them can import the base and one file for each component instead:

```ts
import "@osechi/core/styles/base.css";
import "@osechi/core/styles/Button.css";
import "@osechi/core/styles/Tabs.css";
```

- Import `base.css` first. It holds the tokens, the colours, the colour schemes, the style props, `Box` and `UnstyledButton`, which other components often render as, and the settings of `Flex` and `Space` that work as style props do. Every app needs it.
- A component's file has the name of its export, and holds the CSS of the components it is made of too. `Modal.css` holds the CSS of its overlay and its close button. Import a file for each component that your own code names.
- After the base, the files can load in any order, and one can load later, with a page that needs it.
- An app that renders one component of the library as another, such as `<Button component={Link}>`, imports `styles.css`. The styles of both meet on one element there, and a file that loads later can change which one wins. Rendering as an element, such as `component="a"`, or as `Box` or `UnstyledButton`, whose rules are in the base, has no such limit.
- In a Tailwind v4 app, use `@osechi/core/tailwind.css`, which takes the whole stylesheet.
- Take either these files or `styles.css`, not both.
- Other libraries of this repository, such as `@osechi/dates`, use components of this one without a list of them. With one of those, import `styles.css`.
- Measured with the files joined and gzipped: one `Button` needs 59% of the whole stylesheet, `Button`, `TextInput`, `Modal`, `Tabs` and `Text` together 72%, ten 77% and twenty 97%. So an app that uses about twenty components or more takes `styles.css`.

## How it is built

- It ships JSX source under a `solid` export condition. This is the library model the Solid Vite plugin documents.
- Each component's `stylex.create` block compiles to plain class strings at build time. `createParts` in `src/parts.ts`, with `src/part-sources.ts`, joins the class strings of a compiled part itself. No file in `src` calls `stylex.attrs` or `stylex.props`, and the build drops the `@stylexjs/stylex` imports that the StyleX plugin leaves unused, so `dist` names no StyleX package.
- Every component, `Box` included, gets the props of its root and of each other part from one `createParts` call, so it takes every style prop and every prop that hides it, such as `hiddenFrom` and `lightHidden`, with no code of its own. Its root carries one stable class, `osechi-<Component>-root`, unless `component` names another component. A provider's `classNamesPrefix` writes another word in place of `osechi`, and `withStaticClasses={false}` leaves these names out. A part named in either way carries `osechi-part` too, which the stylesheet knows the library's parts by. `Button.classes` keeps the default names. Each component exports its props type, such as `ButtonProps<T>` or `AccordionProps`, for a wrapper to use.
- Every component takes `classes` and `styles`, keyed by its parts, and `unstyled`. Its parts are the keys of its `stylex.create` block, `root` among them, and each part carries the stable class `osechi-<Component>-<part>`. A class that `classes` names for a part beats the library's style on that part, as a plain `class` does on the root. A declaration that `styles` names for a part is written inline on it, and on the root the consumer's `style` beats `styles.root`. A declaration whose value is `undefined` or `null`, in `styles` or in `style`, sets nothing and replaces nothing. `unstyled` drops the library's look from every part and keeps the stable classes, the style props, `classes`, `styles`, `class`, `style` and the value each of the component's own layout props sets, except a prop that styles its children. On `Tabs` it does the same to the list, the tabs, the indicator and the panels. `unstyled` also keeps the motion of a `Collapse` and of an `Accordion.Panel`, given on either, on `Accordion` or in the theme: the panel still changes its size and its opacity over `transitionDuration`, cuts its content while it moves, and changes at once under `prefers-reduced-motion: reduce`.
- It compiles with its own class name prefix, `sx`, so its classes cannot collide with a consumer who also uses StyleX. The build then shortens each compiled class to `sx`, a stamp of the build's stylesheet and a number, which compresses better than a hash. The stamp keeps two versions of the library on one page apart. These names can change with any release, so select a part by its stable class, `osechi-<Component>-<part>`.
- A consumer who compiles StyleX passes `stylex.attrs(styles.name).class` through `class` or `classes`, and it beats the library's style, as a plain class does. A `OsechiProvider` whose theme's `primaryColor` names another palette, scoped to a wrapper by `cssVariablesSelector`, themes the components inside it; under nested providers the nearest one's primary wins, on its wrapper and in every scheme island inside it. A `primaryColor` that names no palette, or the primary itself, leaves the primary as it was, and in the browser Solid's development build warns of it. `apps/stylex-consumer` builds with the StyleX Vite plugin, whose output is unlayered, and its tests check all three in each installed engine, with the library's stylesheet before the consumer's and after it.
- Its peers are Solid and `@osechi/primitives`, whose `createUncontrolled` holds the selected tab whether the app controls it or not. Every library of this repository ships at one version, and `@osechi/core` peers `@osechi/primitives` at exactly that version, so a consumer installs both at one release. One who also uses the primitives directly gets one copy of them. Beyond its peers it has the runtime dependencies `scripts/runtime-dependencies.json` allows, each with its reason. They install with the library, a consumer lists none of them and needs no build setup for them, and an app that renders only `Button` bundles none of their code.
- A style prop, such as `mt="md"` on `Box` or any other component, writes only the custom property `--sx-mt` into `style`. The class `sx-mt` in `osechi.style-props`, ordered after `osechi.components`, which holds the StyleX layers, reads it, so a style prop beats a component default and loses to a consumer's plain class and `style`. A CSS-wide keyword, `initial`, `inherit`, `revert` or `revert-layer` in any case and with spaces around it, and `-moz-initial` as `initial`, takes a class of its own, such as `sx-ta-initial` or `sx-pos-md-inherit`, in the same layer and media query, which sets the property itself. Only `initial` on a property that is not inherited, such as `pos`, needs none: its custom property takes it as no value, as it takes `unset`. So `ta="initial"` gives `start` inside a centred parent, and `pos="inherit"` takes the parent's position. Variables sit in the same layer, so `revert-layer` on a property a variable also feeds, such as `mih` on `Space`'s `h`, reverts the variable's value as well. `unset` needs no class: the `--sx-` custom property, registered not to inherit, takes it as no value, so the property that reads it is unset. `hiddenFrom` and `visibleFrom` sit in the same layer, so a consumer's class that sets `display` beats them too. `lightHidden` and `darkHidden` sit in `osechi.color-scheme`, the next layer, and lose to a consumer's class the same way. They hide an element in the scheme of the nearest ancestor that carries `data-osechi-color-scheme`, light where none does: each scheme sets an inherited custom property that the prop's class reads into `display`, as `none` or as `revert-layer`, which leaves the `display` to the layers before, so an element that is shown keeps its own. An element with both props is hidden in every scheme.
- A style prop with one value wins over the theme's `styles` and `vars` for a component, which are written inline: what the prop's property covers is left out of the theme's style, as `p` covers `padding-left`, and a property that only overlaps the theme's, such as `pt` over `padding`, is written after it. The same holds for a component made of another: `c` on `Link` wins over the theme's styles for `Text`. A style prop from the theme's `defaultProps` wins in the same way. A value for each breakpoint loses to the theme's styles, and `classes`, `styles` and `style` win as they do anywhere.
- `hiddenFrom`, `visibleFrom`, `lightHidden` and `darkHidden` win over a `display` in the root's `style` or in its `styles`, and on `Link` over one the theme's `styles` give `Text`, which it is made of: `createParts` writes that value as the fallback of the custom property that hides, such as `display: var(--sx-light-hidden,flex)`. So a `display` the browser does not know, or the second of a pair in a string of which it knows only the first, gives `inline` there instead of being skipped, and an `!important` on it has no effect. Every other declaration in a component's own `style` or `styles` wins over a style prop.
- Each `--sx-` custom property is registered with `@property` and `inherits: false`, inside the `style-props` layer. A registration applies to the whole page, and a consumer's own unlayered registration of the same name would win. So a value the browser rejects leaves the margin unset instead of taking an ancestor `Box`'s `mt`.
- The stylesheet starts with `@layer ui-sdk, osechi;`, so every rule of the library beats the SDK's rules, which sit in `ui-sdk`, except the SDK's `!important` declarations. A consumer who orders layers itself, by naming `osechi` in an `@layer` statement before the library's stylesheet or by importing the stylesheet into a layer, decides where `ui-sdk` falls, and names `ui-sdk` before `osechi`, or before the layer it imports into. A Tailwind v4 app imports `@osechi/core/tailwind.css` in place of the stylesheet, before or after `@import "tailwindcss"`, and writes no order statement: the entry states Tailwind's order, `@layer theme, base, components, utilities;`, and imports the stylesheet into Tailwind's `components`, so the library beats Tailwind's reset in `base`, and a utility class and an unlayered rule of the app beat the library. The `<style>` that `OsechiProvider` writes for a theme, and the one a component writes for its container queries, set only custom properties, outside every cascade layer, so they beat the library's defaults whether the page links its stylesheet before or after the markup and whatever order the app states. The theme's rules have no specificity, so an unlayered rule of the app's own on the same element still beats them, and a layered one does not. An app that orders its own layers imports the stylesheet and writes `@layer ui-sdk, theme, base, osechi, components, utilities;` first, the SDK's layer first as the SDK's `layer.css` asks, in its stylesheet, before the imports of Tailwind and of the library, and then the order is the same whichever it imports first. With neither the entry nor that statement the order follows the imports: the library imported before Tailwind ranks below its reset, which clears a Button's background, and imported after it ranks above its `utilities`, which then lose to the library. `apps/playground/tests/tailwind-consumer.test.ts` builds the six setups, the entry, the app's statement and neither, each imported before and after Tailwind, with Tailwind's command line, and renders a provider's theme and a container `Grid` with the entry's build in `<head>` and after the markup.
- Next, inside `ui-sdk`, it holds the rule the SDK writes at run time to keep a hidden part of a behaviour component hidden, `display: none !important` on a hidden element with a `data-slot`, narrowed to an element whose `class` starts with the stable class prefix, `osechi-`, or holds it after a space. `build.ts` reads that rule from the SDK's package and adds the narrowing through `:where()`, so it adds no specificity. The server's markup is hidden by it before any script runs, when a style prop, a consumer's class or a consumer's `style` without `!important` gives the part a `display`, and an element of another library with a `data-slot` is left alone, one whose class holds `osechi-` inside a word included. Once a behaviour component hydrates, the SDK adds its own rule, which reaches every hidden element with a `data-slot` on the page.
- The last layer inside `osechi`, `hidden`, hides a `hidden` element whose `class` starts with the stable class prefix or holds it after a space, so a part with no slot, such as a `Box`, that is hidden stays hidden when a class of the library's or a style prop gives it a `display`. It leaves an element with `hidden="until-found"` to the browser. A consumer's own class or `style` that sets `display` on such a part beats that rule, as it beats every rule of the library.
- An app whose page an agent of UI SDK works on puts `AgentFields` from `@osechi/core/agent` around the part the agent may fill. The agent, which the app makes with the SDK's own `createAgent`, then finds `TextInput`, `Textarea`, `JsonInput`, `MaskInput`, `NumberInput`, `PhoneInput` and `TimeInput` by their labels, reads them, fills them and clears them. It finds `NativeSelect` too, reads its options and chooses one by its value or its label, or a list of them with `multiple`. It fills and clears `PinInput`, but never reads its code. It turns `Checkbox`, `Switch` and `Checkbox.Card` on and off, and chooses a `Radio` or `Radio.Card` that stands outside a group. It finds a `Radio.Group` as one field, reads its options and chooses one by its value or its label. It presses `UnstyledButton`, `Link`, `NavLink`, `Burger`, the steps of a `Stepper`, `Timer.Control` and a `Button` that is a link. It presses every other `Button` with or without `AgentFields`. It turns a `Pagination` with the same buttons as a person, and reads its page, its first and its last page. Where two of them stand on one page, give their buttons different names with `getItemProps`. It gives a `Rating` with an `aria-label` a rating. It finds two parts of `@osechi/dates` as well: it fills and clears a `TimePicker`, and reads the times of a `TimeGrid` that has an `aria-label` and a `role`, and chooses one. For a check, a switch, a radio, a rating or a time of a `TimeGrid`, the answer to a request says whether the app took it. For a `TimePicker`, it says whether the time went into the fields. Outside `AgentFields` the agent sees none of the parts named here but a `Button` that is no link. The entry is apart from `@osechi/core`, so an app without an agent does not load the code that tells the SDK.
- Another component library of this repository writes its components with `@osechi/core/authoring`, which holds `createParts`, its helpers and prop types, `createBehaviour`, and `bindSlot`, which merges a component's own handlers under the ones it is given. A field is made on `InputBase` from `@osechi/core`: `InputBaseOwnProps` and `inputFamily` give its props and the theme entries it reads, `wraps: Object.keys(InputBase.classes)` hands `createParts`' styles, classes and attributes of each part to it, `stableClassesLike` gives its `classes` from those of `InputBase`, or from the `styles` of a component whose `styles` name every part, and `callHandler` runs a caller's handler beside its own. It reads the tokens and constants from `@osechi/core/authoring/<name>.stylex`, where `<name>` is `tokens`, `statuses`, `primary-colors`, `variant-colors`, `focus-ring`, `default-radius`, `target-size` or `writing-direction`, since StyleX reads a value only through a specifier that ends in `.stylex`. Its `build.ts` calls `buildExtension` from `component-library.ts`. Its stylesheet states the same layer order and holds only its own rules, in `osechi.extensions.<name>`, after `osechi.components` and before `osechi.style-props`, where its styles' class names start with `sx<name>-` and its variables' with `sx-`, as the core's do. So a page links it beside `@osechi/core/styles.css`, before or after it: its components beat the core components they are made of, and a style prop, a consumer's class and `style` beat both.
- Every variable's rules come first. The style props' rules follow in order of shorthand depth, then breakpoint: every `m` rule, then every `mx` and `my` rule, then every `mt`, `mb`, `ml`, `mr`, `ms` and `me` rule. So `<Box p={{ base: "xs", md: "lg" }} pt={0}>` keeps its top padding at 0 at md and above.
- A component's own props that set its layout, such as the minimum size `Space` takes from `h` and `w`, are its variables: rows that its `Component.variables.ts` gives `defineVariables` from `src/variables.ts`, under the name of the component that owns them. The component names, in the `variables` option of its `createParts` call, the prop or the function of its props that gives each variable of its group, and the type of that option requires every one. `createParts` keeps the props it names off the root and turns each value into an `sx-` class and the `--sx-` custom property it reads, the same way as a style prop, at its base and, for a responsive row, at each breakpoint. A row that names the `property` it alone feeds on the root, such as `min-height` there or `flex-wrap` for `Flex`'s `wrap`, sets that property from its class, and a CSS-wide keyword sets it as a style prop's keyword does. So a value and a keyword at different breakpoints apply each at its own, and a style prop on the same property beats both. A row that names a property a shorthand of another row also sets, such as `Flex`'s `rowGap` beside its `gap`, names that row in `within`, and its rules come after every rule of that row, so `rowGap` beats a `gap` given at any breakpoint. A row that names no property, such as `Group`'s `gap`, which its children's width also reads, sets the custom property named for it, such as `--group-gap`, which the component's own styles read, and a CSS-wide keyword given to its prop reaches only its `--sx-` custom property. A row may carry child rules, which style the children of the element that carries its class, or the children of a child they name, from a layer nested first in `style-props`, so a style prop on a child still beats them. `unstyled` drops only a row that carries child rules, value and keyword alike, and keeps every other row, so `<Space unstyled h={24} />` keeps its minimum height.
- A theme's `breakpoints` gives a breakpoint another width, `{ md: "50em" }`, or adds one of the app's own, `{ tablet: "56em" }`, which `OsechiBreakpoints` types. A media query takes no custom property, so the stylesheet's own rules cannot follow it. The provider therefore renders one `<style>` more, `data-osechi-rules="breakpoints"`, which holds the rules of every style prop, `hiddenFrom`, `visibleFrom` and responsive variable of the core at the theme's widths, about 13 kB with gzip, in the layer `breakpoints`, after `style-props`. The components below the provider take the classes of those rules, which carry a hash of the breakpoints, so two themes with other breakpoints on one page do not reach each other, and a provider that leaves the breakpoints of the one around it alone renders nothing. A component library's own responsive variables are not among these rules: it gives `createQueryContainer` the result of `themeWidthsOf(theme())` and renders `rules()`, which sit in the same layer, as `Carousel` does, or its values keep the library's widths. The provider's `<style>` also repeats the rules that hide a `hidden` part, `lightHidden` and `darkHidden`, so they still beat a `display` where the app imports the stylesheet into a layer, as `@osechi/core/tailwind.css` does. There these rules sit outside that layer, in a top-level `osechi`, so a style prop below such a provider beats a utility and the app's own later layers, and an unlayered rule of the app still beats it. Such an app places its stylesheet in `<head>`, before the markup.
- A responsive variable can follow a container's width instead of the viewport's, as `SimpleGrid` does with `type="container"`. Its values are then keyed by container widths, such as `"30em"`, which no stylesheet can know in advance, or by breakpoints, whose widths are the theme's, the ones the style props use, applied to the container and written in `rem`, so the container's font size does not move it. It is the same width as in a media query while the font size of `html` is the browser's own: with 10px on `html`, `62em` is 620px in a container query and 992px in a media query. A `Grid` with `type="container"` and no `breakpoints` uses those widths too. A media query is never the fallback. The component renders its root inside its `container` part, an element with `container-type: inline-size`. A `SimpleGrid` names that container `simple-grid` and a `Grid` names it `osechi-grid`, so a page's own `@container simple-grid (min-width: 30em)` rule can query it. It renders its `<style>` before the container part, with the rules for the variables it places. A `Grid` writes the rules for every responsive variable of its columns at every width, once, whatever its columns place, and a `Grid.Col` writes none, so a column that waits inside a `Loading`, errors or arrives in a later chunk of a streamed page finds its rules already in the page. The `<style>` carries `data-osechi-rules` and puts its rules outside every cascade layer, so they beat the column's own values in the stylesheet wherever the page links it and whatever layer order the app states. Its classes carry a scope from `createUniqueId`, so two grids on one page, one nested in the other, take nothing from each other. The rules hold only class names, property names and each width the type of the prop accepts, written back as a number and its unit, and no other value a consumer gives.
- Its tokens are the CSS custom properties `--osechi-*` in `src/tokens.stylex.ts`. A colour token is written `light-dark(<light>, <dark>)`, each value in OKLCH. A shadow token is a list of shadows, each of `inset` or nothing, lengths in rem, and a colour written as a colour token's is. The font tokens are font-family lists: `--osechi-font-family`, a system font stack, `--osechi-font-family-monospace`, and `--osechi-font-family-headings`, which holds the same stack as the first. A theme sets them as `fontFamily`, `fontFamilyMonospace` and `headings.fontFamily`, and a `fontFamily` without a `headings.fontFamily` sets the headings' too. A name of the app's own in a theme's `spacing`, `fontSizes`, `lineHeights`, `radius` or `shadows` adds a token of that name, as `--osechi-spacing-huge`, and the style props and the components take the name where they take a size of the scale. The headings also take `--osechi-font-weight-headings` and `--osechi-text-wrap-headings`, which a theme sets as `headings.fontWeight` and `headings.textWrap`, and each of `h1` to `h6` its own `--osechi-font-weight-h1` to `--osechi-font-weight-h6` over the first, unset by default. The line heights of `h1` to `h6` are factors of the font size, so a heading given another size keeps its lines apart. Every other size token is a length in rem, so it measures the same wherever it is used. The font sizes and line heights hold the heading sizes `h1` to `h6` beside `xs` to `xl`, so `fz="h1"` takes the first heading's size, a theme's `headings.sizes` sets the font size, line height and weight of each, and a theme sets the shadows under `shadows`. A theme's `fontWeights` sets `--osechi-font-weight-regular`, 400, which text takes, `--osechi-font-weight-medium`, 500, which labels, buttons and the titles of an `Alert` and a `Modal` take, and `--osechi-font-weight-bold`, 700, which no component reads and an app's own styles can. Its `scale` sets `--osechi-scale`, 1, which multiplies each length in rem that the library writes, the size tokens among them, and each number of pixels an app gives, `"16px"` too. It is for a page whose `html` has a font size other than 16px. A length an app writes in another unit, a length in a string that is written into the style as it is, such as one that `top`, `lh`, `flex`, `bg` or `shadow` takes, a number of pixels inside `calc()`, a number that places or draws, as a `Popover`'s `offset` and the `size` of a `SemiCircleProgress`, the distance a transition moves, a size of the theme, and the widths at which a style starts stay as written. Its `cursorType` sets `--osechi-cursor-type`, `pointer`, the cursor over what a press acts on, but for a `Dropzone`, which keeps `pointer`. Its `disabledOpacity` sets `--osechi-disabled-opacity`, 0.5, the opacity of a disabled part. Its `fontSmoothing` sets `--osechi-font-smoothing-webkit` and `--osechi-font-smoothing-mac`, unset by default, which one rule gives to every part of the library, so a part takes the page's own smoothing until a theme says otherwise, and the page's text beside the parts keeps its own. Its `focusRing`, `focusClassName` and `activeClassName` set no token: each part under the provider takes them from the theme, whatever `cssVariablesSelector` and `withCssVariables` are. `focusRing` shows the ring at the keyboard's focus with `auto`, at a press's too with `always` and never with `never`. `focusClassName` puts a class of the app's on each part that has the ring, in place of the ring, and `activeClassName` puts one on each part that moves as it is pressed, such as a `Button`, a `Day`, or an `Avatar` or a `Card` that is a link or a button, while it is not disabled, loading or static, in place of that movement. An `Input` and a `ScrollArea` mark their focus in their own way, which none of these reach. Its `other` holds the app's own values, typed by `OsechiThemeOther`, which the library does not read.
- The colour scheme is the attribute `data-osechi-color-scheme`, `light`, `dark` or `auto`, on any element. The build writes no `light-dark()`: each colour and shadow token's default is its light value, and an element with the attribute sets every colour and shadow token to the value of its scheme, and `color-scheme` with it, so native controls follow; `auto` follows `prefers-color-scheme` with no script. A build tool that lowers `light-dark()`, as Vite's minifier does for its default targets, would otherwise resolve every token at `:root`, and a scheme set on an inner element would not reach the tokens. With no attribute the scheme is light. Since an element with the attribute sets those tokens itself, a consumer who overrides one on `:root` and nests schemes sets the override on `[data-osechi-color-scheme]` too. A theme's `shadows` and colours reach such an element by themselves.
- A provider inside another merges its theme over the outer provider's. With `inherit={false}` it starts from the library's defaults, so no key, `components` entry or palette of the outer theme reaches the components below it. Give it a `cssVariablesSelector` of its own, as in `<OsechiProvider inherit={false} cssVariablesSelector=".widget">`, and it also writes the library's tokens there, so the outer theme's values for them do not reach what it selects, while the custom properties of a palette the outer theme adds still do. Give each such provider a selector that no other uses: of two side by side that share one, the later writes the library's tokens over the earlier's theme. Under `:root`, the default, or `:host` it writes no library token and the outer theme's stay. Only those two strings count as the page's selector, so `:root, :host` as one string gets the library's tokens for the whole page. A provider inside no other has no outer theme to take back, and writes its own theme alone. The colour scheme, the nonce, `env`, `classNamesPrefix` and `withStaticClasses` pass on either way, and `inherit` is read reactively.
- `useTheme()` gives a component of the app's own the theme of the providers around it, as a function that follows them: `useTheme()().other`. It holds what the providers give and none of the library's defaults. `defaultTheme` holds the library's sizes, shadows, breakpoints and fonts, but no colour, which `getThemeColor` reads, and `mergeThemes(defaultTheme, theme)` fills an app's theme in, outside a component too. `mergeThemes` puts each theme over the ones before it as a provider inside another does, so a component's entry in `components` replaces the earlier one as a whole. `rem(16)` gives pixels as a length that follows the theme's `scale`, `em(768)` one for a media query, which reads no custom property, and `px` the pixels of either.
- `isNumberLike`, `camelToKebabCase`, `findClosestNumber`, `getDefaultZIndex`, `keys`, `filterProps`, `deepMerge`, `closeOnEscape` and `noop` are plain functions for a component of the app's own. `deepMerge` merges plain objects at every depth, and `mergeThemes` is the one for themes.
- `OsechiProvider` takes `defaultColorScheme` (`light` unless given), `forceColorScheme`, `colorSchemeManager` (a `localStorageColorSchemeManager()` of its own, on the page's one key, unless given) and `getRootElement` (`<html>` unless given), which it reads tracked, so the accessor of a signal serves an element that mounts later. After hydration it reads its manager and then writes the computed scheme, `auto` resolved, on the root element. While nothing is stored it follows its default, and it follows the system and its manager. On the server it writes nothing, so a server-rendered page hydrates without a mismatch. Under `forceColorScheme` its controls do nothing; it still follows its manager, so it gives the stored scheme as soon as the force is lifted. A provider inside another owns a scheme only when it is given `getRootElement`: without it, it passes on the scheme of the provider around it, as it does the nonce, and a scheme prop it is given throws. A manager has the reference's shape: `get(defaultValue)`, which gives the stored scheme or the default, `set(value)`, `clear()`, `subscribe(onUpdate)` and `unsubscribe()`; it serves one provider, and the one in local storage also tells the managers of its key on the page, and another page's, of a set and of a clear, the clear as the default it was last asked for. `createColorScheme()` gives `colorScheme`, `setColorScheme`, `toggleColorScheme` and `clearColorScheme`, and `createComputedColorScheme()` the scheme `auto` resolves to.
- The selected `Tabs.Tab` draws its own mark: the line of `default`, the short line of `inset`, the pill of `pills`, `pill-compact` and `contained`, or the edge of `outline` and `enclosed`, open towards the panel. When the selection moves, `Tabs.List` draws that mark while it slides from the old tab to the new one, and then takes its element away. The element is a `Tabs.Indicator`, the last child of the list, so the theme styles both under `components.TabsIndicator`; `{ styles: { root: { "transition-duration": "0s" } } }` there moves the mark at once, and so does `{ defaultProps: { unstyled: true } }`. A list that holds a `Tabs.Indicator` adds no second one. Nothing slides in a `Tabs` of `outline`, in an `unstyled` `Tabs` or `Tabs.List`, to an `unstyled` tab, to a tab with a `variant` of its own, or under `prefers-reduced-motion: reduce`. A `--tabs-color` or `--tabs-radius` that you set on one tab reaches the mark at rest and not while it slides; the tab's `color` reaches both.
- `DirectionProvider` gives the components below it a direction, `ltr` or `rtl`, and `createDirection()` reads it as `dir`, an accessor, beside `setDirection(dir)` and `toggleDirection()`; outside a provider it reads `ltr`, and its setters do nothing. The provider starts from `initialDirection` (`ltr` unless given), which the server renders. With `detectDirection` (on unless `false` is given) it takes the `dir` of `<html>` after hydration and follows each later change of that attribute, while it is `ltr` or `rtl`. A `detectDirection` turned on after the provider mounts follows only the changes that come after it, and does not read `<html>` again. `setDirection` and `toggleDirection` write the new direction on `<html>` as `dir`, unless `<html>` already has it, so the page's layout and the provider agree. Nested providers share the one `dir` on `<html>`. Each keeps its own direction, and a direction that one of them writes reaches the other only while the other detects it. The components read their direction from the layout, not from the provider, so a `dir` on `<html>` or on any element around a component mirrors it. Their styles use logical sides, the `Tabs` indicator takes the position that the SDK measures for the active tab, and `Tabs` reads the computed direction of its list for the arrow keys.
- `ColorSchemeScript`, rendered in `<head>`, sets the stored scheme on `<html>` before the first paint, or the default when nothing is stored or the storage throws, as the provider does after it. It carries the nonce of the provider around it unless it is given its own, so a page with a separate nonce for scripts passes that one as `nonce`. Its element carries `data-osechi-script`, so a page or a tool finds it with `script[data-osechi-script]`. The app writes `data-osechi-color-scheme` on `<html>` itself, so the page has its scheme with scripts off too: `<html {...osechiHtmlProps}>` writes `light`, and an app with another default writes its own value under `colorSchemeAttribute`, as the playground's `src/Document.tsx` does. Hydration leaves the scheme the script wrote in place.
- The library paints no page background and sets no page font. No selector of its stylesheet, of a `<style>` a component renders, or of the provider's under its default selector, `:root`, has an element type as its subject, but for the content of a `Typography`, whose rules sit in the layer `typography` below the components' and leave out every part of the library, so no rule selects `<body>` or `<html>` by its type, and a rule that needs no class, such as the token defaults on `:root`, declares only custom properties and `color-scheme`; `packages/core/tests/page-rules.ts` reads both from every selector. The page's text keeps the app's font, or the browser's own when the app sets none. What shows the library's own text, or is a native control the library styles, takes `font-family: var(--osechi-font-family)` from a style the library sets on it or on the part around it, which `unstyled` drops, and what holds the app's content inherits the page's font, as do `UnstyledButton`, `Checkbox.Card` and `Radio.Card`, the exceptions among native controls. Which part of each component does which is the table in `packages/core/tests/font-family.browser.test.tsx`. Because the library sets the font on those parts or just around them, a `font-family` on an ancestor does not reach them, and neither does `ff`, or a class or a style that sets `font-family`, on the root of a component that holds them, such as `TextInput`, `Input.Wrapper`, `Tabs`, `Accordion`, `Button.Group` or `Modal`: `<TextInput ff="monospace" label="Name" />` shows its label and its field in the token's font. To give them another font, set `--osechi-font-family` on that root, such as `styles={{ root: { "--osechi-font-family": "Georgia, serif" } }}`, or on any element around it, or give the theme a `fontFamily`, which the provider writes as `--osechi-font-family` under its `cssVariablesSelector`; each reaches every such part under it and leaves the text beside them alone. To change one part, give that part a class or a style through `classes` or `styles`. On a component whose root takes the token, such as `Button`, `ff`, a class or a style on it beats the token. An app that took its page font from the library before sets it itself, such as `body { font-family: var(--osechi-font-family) }`. An app that sets its own page font, such as `body { font-family: Inter }`, and wants the library's text in that font too, also gives it to the token: the theme's `fontFamily`, or `--osechi-font-family` on `:root`. An app paints the page itself with the tokens, `background-color: var(--osechi-color-body)` and `color: var(--osechi-color-text)` on `<body>`, as the playground's `src/app.css` does. Until it does, a page with the scheme on `<html>` shows the browser's own page colours for that scheme, not the tokens.
- A component that takes `color`, `variant` and `autoContrast` types them `ColorProps<Variant>`, with `Variant` the variants of the table it offers, a subset of the exported `ColorVariant`, which a bare `ColorProps` offers in full, and passes `{ color: { variants: [...], default: <its default variant> } }` to `createParts`, which refuses by type props whose `variant` takes one the list leaves out; a `variant` the list does not hold, given at run time, falls back to the default. A component without the `color` option may have a `variant` of its own. The `color` option sits beside `keep`, the props it keeps off the root, and `variables`, and reads the five slots of `variantColors` in `src/variant-colors.stylex.ts`: background, hover, colour, border and background image. The palettes, `orange` among them, the shades `0` to `9` and `contrast`, and the primary are the lists of `src/color-table.ts`. The build compiles one class per palette, which sets the shades, and one rule per variant of the variant table, on `data-variant`, so naming a palette writes nothing at run time. A shade such as `red.3`, or a CSS colour, writes one custom property, `--osechic-color`, which every variant reads where the table says: `filled` paints it solid and hovers 90% of it toward its text, `light` tints with 15% of it and hovers with 20%, `outline` draws its text and border in it and hovers with 5%, `subtle` draws its text in it and hovers with 12%, `transparent` draws only its text in it, `white` paints the surface and draws its text in it, and `gradient` paints it under the gradient, each mixed in OKLab toward transparent unless named otherwise. A palette's `filled` paints its shade 6 and hovers with its shade 7; a theme's `primaryShade`, one shade or one per scheme, picks another and its next darker (8 for 9) for the hover, for every palette, and the provider writes it under its selector. `gradient` takes `{ from, to, deg }`, each a colour of the forms `color` takes, `dimmed` or `bright`, a palette giving the shade its `filled` variant paints, and the theme's `defaultGradient` gives what it leaves out, from `#228be6` to `#15aabf` at 45 degrees unless given. With a CSS colour, the `light` text is 70% of it toward the page's text. `autoContrast` is on unless `false` is given: the text on a palette's solid shade is the palette's `contrast`, which a theme's `primaryShade` computes again for the shade it picks, and on a shade such as `red.6` or any other colour, black or white, whichever contrasts more with it; with `autoContrast={false}` the text is white. A theme's `autoContrast` is the default of a component given none, and its `luminanceThreshold` is the luminance above which the text on a theme palette, on a shade such as `red.6` and on a CSS colour is black, the WCAG crossover of about 0.179 unless given, one constant for the CSS and the colour functions; a library palette given without a shade keeps its own `contrast` unless a `primaryShade` is given. Its `white` and `black` set `--osechi-color-white` and `--osechi-color-black`, which the library reads with `#fff` and `#000` in their place: what `color="white"` and `color="black"` paint, the text of `autoContrast={false}`, and the `contrast` the provider computes for a theme palette whose filled shade is a hex, `rgb()` or `hsl()` colour, while the text on a shade such as `red.6` or a CSS colour stays pure black or white. For a shade the colour functions cannot read, such as a keyword, `var()`, `lab()` or `color-mix()`, the provider writes the CSS that picks black or white in the browser. A theme's `surfaces` gives each scheme its backgrounds, `light` and `dark` with `page`, `panel`, `panel2`, `sunken`, `muted` and `input`, and the provider writes them under its selector as the tokens the parts read: `--osechi-color-body`, `--osechi-color-surface` with `overlay`, the shades of a surface under the pointer and those of a field on it, `--osechi-color-segment`, `--osechi-color-fill`, `--osechi-color-surface-muted` and `--osechi-color-surface-input` with its two shades under the pointer and the thin line a field on a surface has around it. The last ones, `--osechi-color-track` and `--osechi-color-success` are unset in the library's stylesheet, and a part that reads one names the token it paints without it. A style prop takes a surface by name, as `bg="surface-panel"`, unless a palette of the theme has that name. A theme's `colors` adds palettes: ten or more colours from shade 0, or a `virtualColor({ name, light, dark })` whose `name` is its key, that takes one palette's shades in the light scheme and another's in the dark, each a library palette, a list of the same `colors` or another virtual colour of `colors`, which stands for the palette it takes in that scheme; virtual colours that lead back to themselves write nothing. The provider writes each as `--osechi-color-<name>-0` to `--osechi-color-<name>-9` and `--osechi-color-<name>-contrast` under its selector and every scheme island below it, with the palette's class for a name the library has none for, so `color`, `primaryColor` and a gradient's stops name it. A name of the library's replaces that palette, and the provider writes again the primary and each virtual colour that point at it, since a custom property resolves where it is declared. A name that is `primary`, a CSS colour keyword of no library palette, or one whose palette class the library uses, `shade`, `custom` or `white-text`, and shades that name the palette's own tokens, write nothing; such an entry in an inner provider's `colors` hides the outer provider's palette of the same name below it, so `color` reads that name as the primary. Every reader takes the palettes from one parse of the merged theme's `colors`, so a provider inside another reads the outer provider's palettes, paints its own at the merged `primaryShade`, and writes every palette of the merged theme's `colors` again when it gives `white`, `black`, `luminanceThreshold` or `primaryShade`, and the `contrast` of every library palette and the primary's pointers too when the merged theme has a `primaryShade`. A palette's class always reads its `contrast` token. A consumer types the names by adding them to the `OsechiPalettes` interface of `@osechi/core`. `getThemeColor`, `parseThemeColor`, `getContrastColor`, `getPrimaryContrastColor`, `getVirtualColorContrast` and `getGradient` read a colour with the parser the components use, so text that names no colour is the theme's primary colour, and give in JS what a filled Button paints under the same theme, save that `getContrastColor` gives the theme's `black` or `white` token for a hex, `rgb()` or `hsl()` colour, where the Button paints pure black or white on a shade or a CSS colour; for a palette given without a shade it gives the palette's `contrast` token, which the Button reads. The primary is a palette whose tokens, `--osechi-color-primary-0` to `--osechi-color-primary-contrast`, point at the primary palette, `blue`, on `:root` and `[data-osechi-color-scheme]`, and a theme's `primaryColor` re-points them; they are read by every part that draws the primary, so a rule that sets them re-themes them all; a hand override sets every one of them, since one shade alone leaves the hover, the light variant and the text in the old primary. Since every element with `data-osechi-color-scheme` points them at the primary palette again, a hand override of `--osechi-color-primary-*` on a wrapper is reset inside each scheme island below it, and the override is set on those islands too; a theme's `primaryColor`, which `createTheme` types and the provider writes, reaches the islands below its selector, so it needs no such rule. A CSS colour is a hex colour of 3, 4, 6 or 8 digits, a call of one of the colour functions of `src/css-colors.ts` spelled in lower case, or one of its colour keywords, the CSS named colours, the system colours such as `CanvasText` and `AccentColor`, `transparent`, and `currentColor` or `currentcolor`, as the list spells them; `contrast-color()` is among the functions and paints only in a browser that supports it; names are matched as written, not without regard to case as CSS does. `OsechiColor` types the same forms, so the compiler refuses a typo such as `bleu`, `RGB(1 2 3)` and `#zzz`, but it checks only the first three digits of a hex colour, since a type of every count of digits is a union too large for the compiler, so `#12345` passes the compiler and falls back at run time, and it reads neither a colour function's arguments nor a `;`, `{` or `}`. A value that is none of these, `inherit`, `Red` and a hex colour of 5 or 7 digits included, falls back to the primary palette; in the browser, Solid's development build warns of it in the console, and the server and a production build stay silent. A custom variant is a rule of the consumer's for its own `data-variant` value. `size` and `radius` are the component's variables, so a key reads its scale's token and a number is pixels in rem. A theme's `defaultRadius` takes the same forms and is written under the provider's selector as `--osechi-radius-default`, which a component with a `radius` prop reads in place of its own default when it is given no `radius`. A `control-height` step is 0.25rem shorter from the visual reference's md breakpoint, 48rem.
- The default look follows the visual reference: its page colours, its solid, hover and soft colours for the palettes it names, and the OKLCH utility palette it is built on for the others, its radii, sizes, shadows and type on the scales the props name. A few of its solid colours fall below 4.5:1 with their text, the muted text on the page, such as the label of `Divider`, the placeholder of `Editable` and the quote of a `Typography`, falls just below it in the light scheme, and the fill of a ticked `Checkbox` or a chosen `Radio` in `gray`, `green`, `lime` or `yellow` falls below 3:1 on the page while its icon does not on the fill, as the files of `tests/support/contrast-exceptions` list. The track of a `Switch` that is off stands about 1.1:1 from its thumb and from the page, and only the place of the thumb and its shadow show the state. An app that needs AA there overrides those tokens, through the theme or on `[data-osechi-color-scheme]`. The contrast is promised only for the colours the library chooses: the default theme, and a palette named as `color`, such as `color="red"`, in every variant. A theme's `primaryColor` other than the default `blue` is the app's choice, so its contrast is the app's to check, as with a given colour; the demos in `apps` choose palettes whose solid shade meets 3:1 against the page in both schemes, which `tests/rules/demo-themes.test.ts` holds. A shade (`color="red.6"`) or a CSS colour (`color="#..."`) is painted with the mixes above whatever its contrast, which is then the app's to check; those files never list it.
- The modal's backdrop reads `--osechi-color-backdrop` inside `::backdrop`, which inherits it from the dialog only in a 2024 engine: Chromium 122, Firefox 120 or Safari 17.4 or later.
- With a headless component library underneath, Solid's development build reported two diagnostics that could not be fixed from this side. On `<details>` it reports none.

## Not covered

- A consumer passing StyleX style objects, rather than the classes `stylex.attrs` compiles them to, to `class` or `classes`. `styles` takes inline declarations only.
- A precompiled entry for tools that do not know the `solid` condition
- Installing the library from the registry
- A menu on the Popover API. A modal on `<dialog>` is built and checked in `apps/playground/tests/modal-protocol.e2e.ts`.
- A modal that is open when the page first loads. The server renders it closed, and it opens after hydration.
- `aria-invalid` on a text input. Its error look follows `:user-invalid`, and nothing mirrors that state to assistive technology yet.
- A style-prop value that holds a comment opener `/*` or an unclosed quote. It is kept, and in server-rendered markup it can hide the declarations that follow it in `style`, the consumer's included.
