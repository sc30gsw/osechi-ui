# Roadmap

Osechi UI is a component library for Solid 2.0, styled with StyleX. This page says what will come before v1.0, what will come after it, and which choices wait on purpose.

The reference is the existing component library, written for another framework, whose components, hooks and tests Osechi UI rebuilds for Solid. The visual reference is the design system whose tokens set the default look of the components.

## v1.0

The work comes in this order. Each step has a status: not started, in progress or merged. A step lists the components it adds after its name, and the hooks it adds on a `Hooks` line under it. A step may be marked merged only when the build exports every component and hook it lists; a part that a component carries as a static member goes with that component. A step that lists a component or hook the build already exports is not marked not started. A step that adds no component and no hook names, on the line under it, the test that shows it merged, and is merged exactly when that test exists and `vp run verify` lists it. A step not yet merged may leave that line out.

1. **Provider and layout** (merged): OsechiProvider, ColorSchemeScript, Box, Center, Container, Flex, Grid, Group, SimpleGrid, Space, Stack.
2. **UI SDK seam** (merged): Tabs.
3. **`#/` subpath imports** (merged).
   - Merged when: `tests/rules/subpath-imports.test.ts` exists and `vp run verify` lists it.
4. **Storybook** (merged).
   - Merged when: `apps/storybook/tests/stories-in-verify.test.ts` exists and `vp run verify` lists it.
5. **Buttons and basic display** (in progress): Button, UnstyledButton, CloseButton, IconButton, CopyButton, FileButton, Toggle, Link, Text, Title, Highlight, List, Divider, Paper, VisuallyHidden, Loader, Badge, Avatar, Card, Image, BackgroundImage, Indicator, NumberFormatter, Code, DownloadTrigger, Persona.
6. **Input basics** (in progress): Input, InputBase, TextInput, Textarea, PasswordInput, NumberInput, PinInput, Fieldset, Checkbox, Radio, Switch, Chip, Slider, RangeSlider, NativeSelect.
7. **Overlays** (in progress): Modal, Drawer, Dialog, Overlay, LoadingOverlay, Popover, Tooltip, Menu, Transition, Collapse, Accordion, Spoiler, Portal, OptionalPortal, FocusTrap, RemoveScroll.
   - Hooks: `createCollapse`, `createDrawersStack`, `createHorizontalCollapse` and `createReducedMotion`.
8. **Combobox and the inputs on it** (not started): Combobox, Select, Autocomplete, MultiSelect, Cascader, ComboboxPopover, Pill, PillsInput, TagsInput, FileInput.
   - Hooks: `createCombobox`, `createComboboxTargetProps`, `createPillsReorder` and `createVirtualizedCombobox`.
9. **Navigation** (not started): Breadcrumbs, Burger, NavLink, Pagination, Stepper, TableOfContents, FloatingIndicator.
10. **Feedback and data** (not started): Alert, EmptyState, Progress, Skeleton, Table, ScrollArea, Scroller.
11. **AppShell and Splitter** (not started): AppShell, Splitter.
    - Hooks: `createAppShellResize`.
12. **More display and data** (not started): AspectRatio, Blockquote, Kbd, Mark, Typography, ThemeIcon, ColorSwatch, DataList, Timeline, Tree, FlatTreeNode, Marquee, RollingNumber, OverflowList, RingProgress, SemiCircleProgress, Stat, QRCode, Tilt, CompareSlider.
    - Hooks: `createTree`.
13. **More inputs** (not started): SegmentedControl, Rating, ColorInput, ColorPicker, AlphaSlider, HueSlider, AngleSlider, JsonInput, MaskInput, PhoneInput, Mentions, TreeSelect, ColorWheel.
14. **More overlays and layers** (not started): HoverCard, Notification, Affix, FloatingWindow, Tour, ActionBar, Menubar, Toolbar.
15. **Right-to-left** (merged): DirectionProvider.
    - Hooks: `createDirection`.
16. **Hooks that need no component** (in progress).
    - Hooks: `createBrowserLanguage`, `createClipboard`, `createCountdown`, `createDebouncedCallback`, `createDebouncedState`, `createDebouncedValue`, `createDelayedHover`, `createDocumentTitle`, `createDrag`, `createEyeDropper`, `createFavicon`, `createFileDialog`, `createFloatingWindow`, `createFullscreenDocument`, `createFullscreenElement`, `createHash`, `createHovered`, `createIdle`, `createInterval`, `createLocalStorage`, `createLogger`, `createLongPress`, `createMask`, `createMatches`, `createMouse`, `createMousePosition`, `createMove`, `createNetwork`, `createOrientation`, `createOs`, `createPagination`, `createPreferredColorScheme`, `createPreferredLanguages`, `createRadialMove`, `createRovingIndex`, `createScrollIntoView`, `createScrollSpy`, `createScroller`, `createSelection`, `createSessionStorage`, `createSplitter`, `createThrottledCallback`, `createThrottledState`, `createThrottledValue`, `createTilt` and `createTimeout`.
17. **Dates** (not started): DatesProvider, Day, WeekdaysRow, Month, PickerControl, YearsList, MonthsList, QuartersList, CalendarHeader, DecadeLevel, YearLevel, QuarterLevel, MonthLevel, LevelsGroup, DecadeLevelGroup, YearLevelGroup, QuarterLevelGroup, MonthLevelGroup, Calendar, DatePicker, WeekPicker, MonthPicker, QuarterPicker, YearPicker, MiniCalendar, HiddenDatesInput, TimeValue, TimeGrid, TimeInput, TimePicker, PickerInputBase, DateInput, MaskedDateInput, DatePickerInput, WeekPickerInput, MonthPickerInput, QuarterPickerInput, YearPickerInput, DateTimePicker, InlineDateTimePicker.
    - Hooks: `createDatesInput`, `createDatesState`, `createFocusAfterLevelChange`, `createPendingControlFocus` and `createUncontrolledDates`.
18. **Modals manager** (not started): ModalsProvider.
    - Hooks: `createModals`.
19. **Carousel** (not started): Carousel.
20. **Dropzone** (not started): Dropzone.
21. **The remaining functions** (not started).
22. **Agent skills and text files for agents** (not started).
23. **Reference coverage and look match** (not started).

The UI SDK seam is the behaviour layer: `Tabs` builds on it, and every new behaviour component will. Storybook is where components are reviewed, and adds no component. Modal will move onto UI SDK's Dialog.

Step 16 runs beside the steps above it, and its hooks do not wait for a component.

Steps 17 to 20 each add a package. Part of a package can start before the steps above it are merged, as [Packages](#packages) says.

Step 22 comes after the steps before it are merged. It first measures, by the same task with and without a skill, which mistakes a skill prevents. It then ships only the skills that the measurement justifies, under `skills/<name>/SKILL.md` in the package that each belongs to, and the generated `llms.txt` files built from the component specs and types. Each such package adds `skills` to its `files`.

These are the candidates. The measurement decides which of them ship, and none is promised:

- Using Osechi UI: the components, the props, the styles API (`classes`, `styles`, `unstyled`) and Solid 2.0 habits.
- Theming: `OsechiProvider`, `createTheme`, the tokens and the colour scheme.
- Forms: `@osechi/form`.
- Combobox: Combobox, Select, Autocomplete, MultiSelect and TagsInput.
- Testing: how to test an app built with Osechi UI.
- Custom components: building on the UI SDK seam.
- One skill for each of `@osechi/dates`, `@osechi/modals`, `@osechi/carousel` and `@osechi/dropzone`.

There is no skill for each component. The component specs and types give those facts, as `llms.txt`.

Step 23 comes last, before v1.0 is published. Each component's own pull request already measures how closely its computed look matches the visual reference. Step 23 adds the summary of those measurements across every component, and one new measurement: the share of the reference's behaviours that a contract covers and that holds. Its pull request sets the threshold for each number, and lists each component below a threshold with the reason.

### How a step is built

Each component that a step adds is built in a pull request of its own, and so is each hook or group of hooks that share a purpose, from the reference's source and tests and the visual reference's design. Every one meets the same standard:

- Every behaviour of the reference becomes a scenario (one situation and what the user sees in it), a contract (one sentence that states the behaviour so that a test can check it), and a test of the built library that passes.
- Behaviour that changes over time, such as which item is open or where focus goes, is a TLA+ model. The TLC model checker visits every state the model can reach, and a test replays those states against the code. A fact that holds at any moment, such as the attributes a part renders, is a spec entry: one row that a test checks in Chromium, Firefox and WebKit.
- A component has every feature of the reference. When UI SDK or StyleX practice builds a feature differently from the reference, the component follows UI SDK and StyleX, and its pull request records the difference.
- The default look is measured against the visual reference, not compared by eye.

The components and hooks that are already built are audited again to this standard, one pull request each. That audit changes no step's status.

### Hooks

Every hook of the reference ships in v1.0 as a primitive that matches it, except nine. A primitive is a `create` function that a component or an app calls for one piece of state or one browser behaviour. `@osechi/primitives`, `@osechi/core` or the package that needs it exports it. Eight of the nine work around the reference's rendering model, which Solid does not share: they run code after an update, force a render, make an id, tell the first render, pick the effect for the server or the browser, merge refs, tell whether the component is mounted, and compare an effect's inputs shallowly. The ninth fetches data, and Solid 2.0 loads data on its own, so a fetch hook has nothing to add. A hook that is not built yet goes to step 16, whether or not a component uses it. The one exception is a hook that holds or reads the state of a component, such as `createCombobox`: it goes to the step of that component, because only the component can show that it works.

`@osechi/core` already owns `createColorScheme`, which sets the provider's colour scheme, so `createPreferredColorScheme` is a working name. So are the names of the hooks that the reference exports but does not document: `createComboboxTargetProps`, `createDelayedHover`, `createHovered`, `createPillsReorder` and the five of step 17.

### Functions

The reference also documents plain functions, which keep no state. A function ships in the pull request that builds or audits the component or hook it serves. For example, the function that reads a stored value without a hook ships with `createLocalStorage`, and the functions that filter and move tree nodes ship with Tree. Step 21 holds the documented functions that serve no single component or hook:

- Theme functions, which read the current theme, merge themes and give the default theme.
- Value functions, such as the ones that clamp a number, list a range of numbers, make a random id and convert pixels to `rem`.

A function that serves only the reference's rendering model, such as one that merges refs or recognises an element, has no counterpart.

### Packages

These packages will ship with v1.0:

- `@osechi/form`, with `createForm`.
- `@osechi/dates`, on Temporal and Intl. Of the components in step 17, these wait for others and the rest wait for none:
  - TimePicker waits for Popover, ScrollArea and an Input that can render an element other than a text field.
  - PickerInputBase, MaskedDateInput and the five inputs whose names end in PickerInput wait for Popover and the same Input.
  - DateInput waits for Popover.
  - DateTimePicker and InlineDateTimePicker wait for TimePicker, IconButton and Text.
- `@osechi/modals`, which opens a modal from a function call, such as a confirmation or a modal that the app registered. It waits for no other component.
- `@osechi/carousel`, on UI SDK's carousel. It waits for VisuallyHidden.
- `@osechi/dropzone`, an area that takes dropped files, with a full-screen form and lists of file types. It waits for LoadingOverlay.

The packages that add components build them on `@osechi/core/authoring`, an entry that gives a component its default props from the theme and its styles API. The first of these packages to land adds that entry, and an app can build its own components with it.

## After v1.0

These will follow v1.0. A library named as a candidate is not chosen yet: the choice is made when that work starts.

- Notifications.
- Spotlight.
- Charts. TanStack Charts is a candidate to build them on.
- A rich text editor. Lexical is a candidate to build it on.
- Code highlighting.
- A navigation progress bar.
- A scheduler.
- An emoji picker.
- A lightbox, which shows images and videos over the whole screen.

## Revisits

A revisit is a choice deferred on purpose. Each one says why not now and gives a condition. The weekly `Newest releases` workflow evaluates every condition against the npm registry and fails, naming the revisit, once one is met.

### ReactiveScript

`@reactivescript/compiler` and `@reactivescript/runtime` make a Solid language whose compiler refuses reactive mistakes.

- Why not now: It is experimental: 0.x, first published 2026-11-09, so under semver any release may break it. Compiled `.rx` adds a runtime package that every consumer would install. It does not fit the library's Babel and StyleX build or its TypeScript 7 rules.
- When it is reconsidered: for the playground first, not the library source.
- Condition: a stable release old enough to install under the repository's `minimumReleaseAge` exists for `solid-js@^2.0.0` and `@reactivescript/compiler@>=1.0.0`.

### Storybook's idle-callback workaround

`apps/storybook/.storybook/manager.ts` adds `requestIdleCallback` and `cancelIdleCallback` to Storybook's interface where the engine has none.

- Why not now: Storybook's interface calls `requestIdleCallback` with no fallback when a story finishes, and `cancelIdleCallback` when it has `requestIdleCallback` and args change. WebKit has neither, so without the entry the call throws and the accessibility panel stops there. Storybook 11 is still a prerelease, and the prerelease the catalog pins makes the call.
- When it is reconsidered: on a stable Storybook 11. Remove the manager entry if its interface guards the call, and keep it with a new condition if it does not.
- Condition: a stable release old enough to install under the repository's `minimumReleaseAge` exists for `storybook@^11.0.0`.
