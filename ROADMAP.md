# Roadmap

Osechi UI is a component library for Solid 2.0, styled with StyleX. This page says what will come before v1.0, what will come after it, and which choices wait on purpose.

The reference is the existing component library, written for another framework, whose components, hooks and tests Osechi UI rebuilds for Solid. The visual reference is the design system whose tokens set the default look of the components.

## v1.0

The work comes in this order. Each step has a status: not started, in progress or merged. A step lists the components it adds after its name, and the hooks it adds on a `Hooks` line under it. A step may be marked merged only when the build exports every component and hook it lists; a part that a component carries as a static member goes with that component. A step that lists a component or hook the build already exports is not marked not started. A step that adds no component and no hook names, on the line under it, the test that shows it merged, and is merged exactly when that test exists and `vp run verify` lists it. A step not yet merged may leave that line out.

1. **Provider and layout** (merged): OsechiProvider, HeadlessOsechiProvider, ColorSchemeScript, Box, Center, Container, Flex, Grid, Group, SimpleGrid, Space, Stack.
2. **UI SDK seam** (merged): Tabs.
3. **`#/` subpath imports** (merged).
   - Merged when: `tests/rules/subpath-imports.test.ts` exists and `vp run verify` lists it.
4. **Storybook** (merged).
   - Merged when: `apps/storybook/tests/stories-in-verify.test.ts` exists and `vp run verify` lists it.
5. **Buttons and basic display** (in progress): Button, UnstyledButton, CloseButton, CloseIcon, IconButton, CopyButton, FileButton, Toggle, Link, Text, Title, Highlight, List, Divider, Paper, VisuallyHidden, Loader, Badge, Avatar, Card, Image, BackgroundImage, Indicator, NumberFormatter, FileSize, Code, DownloadTrigger, Persona.
6. **Input basics** (in progress): Input, InputBase, TextInput, Textarea, PasswordInput, NumberInput, PinInput, Fieldset, Checkbox, CheckIcon, Radio, RadioIcon, Switch, Chip, Slider, RangeSlider, NativeSelect.
   - Hooks: `createPinInput`.
7. **Overlays** (in progress): Modal, Drawer, Dialog, Overlay, LoadingOverlay, Popover, Tooltip, Menu, Transition, Collapse, Accordion, Spoiler, Portal, OptionalPortal, FocusTrap, RemoveScroll.
   - Hooks: `createAccordion`, `createCollapse`, `createDrawer`, `createDrawerCloseGuard`, `createDrawersStack`, `createDrawerStackContext`, `createHorizontalCollapse`, `createModal`, `createModalCloseGuard`, `createModalsStack`, `createModalStackContext` and `createReducedMotion`.
8. **Combobox and the inputs on it** (in progress): Combobox, Select, Autocomplete, MultiSelect, Cascader, ComboboxPopover, Pill, PillsInput, TagsInput, FileInput.
   - Hooks: `createAutocomplete`, `createCombobox`, `createComboboxTargetProps`, `createMultiSelect`, `createPillsReorder`, `createSelect`, `createTagsInput` and `createVirtualizedCombobox`.
9. **Navigation** (in progress): Breadcrumbs, Burger, NavLink, Pagination, Stepper, TableOfContents, FloatingIndicator.
   - Hooks: `createStepper`.
10. **Feedback and data** (in progress): Alert, EmptyState, Progress, Skeleton, Table, ScrollArea, Scroller.
11. **AppShell and Splitter** (in progress): AppShell, Splitter.
    - Hooks: `createAppShellResize`.
12. **More display and data** (in progress): AspectRatio, Blockquote, Kbd, Mark, Typography, ThemeIcon, ColorSwatch, DataList, Timeline, Tree, FlatTreeNode, Marquee, RollingNumber, OverflowList, RingProgress, SemiCircleProgress, Stat, QRCode, Tilt, CompareSlider, Timer.
    - Hooks: `createTimer` and `createTree`.
13. **More inputs** (in progress): SegmentedControl, Rating, ColorInput, ColorPicker, AlphaSlider, HueSlider, AngleSlider, JsonInput, MaskInput, PhoneInput, Mentions, TreeSelect, ColorWheel, Editable, ImageCropper.
    - Hooks: `createEditable` and `createImageCropper`.
14. **More overlays and layers** (in progress): HoverCard, Notification, Affix, FloatingWindow, Tour, ActionBar, Menubar, Toolbar.
    - Hooks: `createMenubar`.
15. **Right-to-left** (merged): DirectionProvider.
    - Hooks: `createDirection`.
16. **Hooks that need no component** (merged).
    - Hooks: `createBroadcastChannel`, `createBrowserLanguage`, `createClipboard`, `createCountdown`, `createDebouncedCallback`, `createDebouncedEffect`, `createDebouncedState`, `createDebouncedValue`, `createDelayedHover`, `createDocumentTitle`, `createDrag`, `createEyeDropper`, `createFavicon`, `createFileDialog`, `createFloatingWindow`, `createFormField`, `createFullscreenDocument`, `createFullscreenElement`, `createHash`, `createHoldRepeat`, `createHoldRepeatHandlers`, `createHovered`, `createIdle`, `createInterval`, `createLocalStorage`, `createLogger`, `createLongPress`, `createMask`, `createMatches`, `createMouse`, `createMousePosition`, `createMove`, `createNetwork`, `createOrientation`, `createOs`, `createPagination`, `createPreferredColorScheme`, `createPreferredLanguages`, `createRadialMove`, `createRovingIndex`, `createScroller`, `createScrollIntoView`, `createScrollSpy`, `createSelection`, `createSessionStorage`, `createSplitter`, `createThrottledCallback`, `createThrottledEffect`, `createThrottledState`, `createThrottledValue`, `createTilt` and `createTimeout`.
17. **Dates** (in progress): DatesProvider, Day, WeekdaysRow, Month, PickerControl, CalendarHeader, Calendar, DatePicker, WeekPicker, MonthPicker, QuarterPicker, YearPicker, MiniCalendar, HiddenDatesInput, TimeValue, TimeGrid, TimeInput, TimePicker, PickerInputBase, DateInput, MaskedDateInput, DatePickerInput, WeekPickerInput, MonthPickerInput, QuarterPickerInput, YearPickerInput, DateTimePicker, InlineDateTimePicker.
    - Hooks: `createCalendar`, `createDateInput`, `createDatePickerInput`, `createDateTimePicker`, `createInlineDateTimePicker`, `createMaskedDateInput`, `createMonthPickerInput`, `createQuarterPickerInput`, `createTimePicker`, `createWeekPickerInput` and `createYearPickerInput`.
18. **Modals manager** (merged): ModalsProvider.
    - Hooks: `createModals`.
19. **Carousel** (merged): Carousel.
20. **Dropzone** (merged): Dropzone.
21. **Data grid** (in progress): DataGrid.
    - Hooks: `createDataGrid`, `createDataGridColumnFilter` and `createDataGridState`.
22. **The remaining functions** (in progress).
23. **Agent skills and text files for agents** (not started).
24. **Reference coverage and look match** (not started).
25. **Good points of other component libraries** (in progress): SkipLink, Meter, Item, Listbox, NavigationMenu, ColorSchemeToggle, StatusIcon, HoldConfirm, UndoButton, SendButton, ExpandingStatus, DeviceFrame, SlideConfirm, SwipeActions, Glass.
26. **Final audit** (not started).

The UI SDK seam is the behaviour layer: `Tabs` builds on it, and every new behaviour component will. Storybook is where components are reviewed, and adds no component. Modal will move onto UI SDK's Dialog.

Step 16 runs beside the steps above it, and its hooks do not wait for a component.

Steps 17 to 21 each add a package. Part of a package can start before the steps above it are merged, as [Packages](#packages) says.

Step 23 comes after the steps before it are merged. It first measures, by the same task with and without a skill, which mistakes a skill prevents. It then ships only the skills that the measurement justifies, under `skills/<name>/SKILL.md` in the package that each belongs to, and the generated `llms.txt` files built from the component specs and types. Each such package adds `skills` to its `files`.

These are the candidates. The measurement decides which of them ship, and none is promised:

- Using Osechi UI: the components, the props, the styles API (`classes`, `styles`, `unstyled`) and Solid 2.0 habits.
- Theming: `OsechiProvider`, `createTheme`, the tokens and the colour scheme.
- Forms: `@osechi/form`.
- Combobox: Combobox, Select, Autocomplete, MultiSelect and TagsInput.
- Testing: how to test an app built with Osechi UI.
- Custom components: building on the UI SDK seam.
- One skill for each of `@osechi/dates`, `@osechi/modals`, `@osechi/carousel`, `@osechi/dropzone` and `@osechi/data-grid`.

There is no skill for each component. The component specs and types give those facts, as `llms.txt`.

Step 24 comes after the steps before it are merged. Each component's own pull request already measures how closely its computed look matches the visual reference. Step 24 adds the summary of those measurements across every component, and one new measurement: the share of the reference's behaviours that a contract covers and that holds. Its pull request sets the threshold for each number, and lists each component below a threshold with the reason.

Step 25 comes after step 24 has measured how much of the reference is covered. It adds what other component libraries do better than the reference, or have and the reference lacks. The maintainer picked these from a comparison of their newest releases. They are built in this order, so that each one finds what it needs already built:

- A filter for Select and the other searchable inputs that finds a word typed in another kind of kana, in another width or without its accents.
- A checkbox that selects every checkbox of its group.
- Closed content of Accordion, Collapse and Tabs that the browser's find in page can reach and open.
- An alert dialog as a role of Modal, for an action that cannot be undone.
- SkipLink, which takes a keyboard user past the navigation to the main content.
- A limit on the end of a date range that depends on its start.
- Overlays that leave the on-screen keyboard closed when a touch opens them, and a Drawer that keeps its field above that keyboard.
- One Popover, Tooltip, Menu or Modal that many targets share.
- Meter, which shows an amount, where Progress shows how far a task has come.
- Item, a row with a picture, a title, a description and actions.
- A NumberInput whose value changes as its label is dragged.
- A group of Pills that the keyboard moves through, selects and removes.
- Listbox, a list of options that is always open. It uses the filter above.
- NavigationMenu, whose panels hold the links of a site. It moves between panels as the shared Popover above moves between targets.
- A Drawer pulled in from the edge of the screen, after the Drawer's change for the keyboard.
- A navbar of AppShell that folds to its icons.
- Chat components, in a package of their own.
- Ten components that move as part of what they do, in `@osechi/animated`:
  - ColorSchemeToggle, a button from which the new colour scheme spreads over the page. The animation can be turned off.
  - StatusIcon, a mark that turns from waiting to running to done, failed or cancelled.
  - HoldConfirm, a button that acts only after it is held, for an action that is hard to take back.
  - UndoButton, which acts at a press and offers to take it back for some seconds.
  - SendButton, which shows that it sends, that it sent or that it failed.
  - ExpandingStatus, a short status that grows in place into its details.
  - DeviceFrame, the outline of a phone, a tablet or a browser window around an image, a video or a page.
  - SlideConfirm, a handle that is slid to the end of its track to confirm.
  - SwipeActions, rows that are pulled aside to show their actions.
  - Glass, a surface that blurs and bends what is behind it.
- Finer behaviour for notifications, such as one that turns from loading to done. It is built with Notifications, which follow v1.0, so step 25 does not wait for it.

The components of `@osechi/animated` do not wait for step 24, because the reference has none of them. They are built beside the earlier steps. Each one works without a pointer and without motion too.

The API of the reference comes first, so an addition keeps its prop names and scales and changes no default of a component that matches it. Each addition is built in a pull request of its own, to the standard of [How a step is built](#how-a-step-is-built). Where the reference has no such behaviour, the contracts come from the APG pattern, UI SDK and the behaviour that the comparison recorded. Step 25 is merged when each addition above, except the last, is on `main`. The last of those pull requests measures the numbers of step 24 again.

Step 26 comes last, and v1.0 is published only after it. It audits every component, hook, function and package again, including those already audited, because the code and the libraries it stands on will have moved. The numbers that step 25 measured again are where it starts. It asks:

- Does each part match the newest release of the reference in API and behaviour, except for the differences its pull request records, and of the visual reference in look?
- Does each part follow current guidance for the web platform, WCAG 2.2 AA and the APG pattern in Chromium, Firefox and WebKit?
- Is every behaviour that UI SDK offers built on it, with no second copy?
- Does every behaviour that changes over time have a model that a test holds the code to, and does each check fail when the code is broken on purpose?
- Is each library used as its own source and documentation intend, with its strengths and not against them: UI SDK, Solid 2.0, StyleX, fast-check, fallow, Vite+ and every other dependency?

A finding is fixed so that the mistake cannot come back: by design first, then by types, lint, a structure check, a model or a test. Prose and human review are the last resort. The audit ends when, on one commit of `main`, every name that the packages export has an audit record, every finding is fixed or accepted with its reason, no contract still waits for a missing feature, and every test, model and check passes. Step 26 adds a check that fails on an exported name that has no record.

### How a step is built

Each component that a step adds is built in a pull request of its own, and so is each hook or group of hooks that share a purpose, from the reference's source and tests and the visual reference's design. Every one meets the same standard:

- Every behaviour of the reference becomes a scenario (one situation and what the user sees in it), a contract (one sentence that states the behaviour so that a test can check it), and a test of the built library that passes.
- Behaviour that changes over time, such as which item is open or where focus goes, is a model in TypeScript. The tla-ts model checker visits every state the model can reach, and a test replays those states against the code. A fact that holds at any moment, such as the attributes a part renders, is a spec entry: one row that a test checks in Chromium, Firefox and WebKit.
- A component has every feature of the reference. When UI SDK or StyleX practice builds a feature differently from the reference, the component follows UI SDK and StyleX, and its pull request records the difference.
- The default look is measured against the visual reference, not compared by eye.

The components and hooks that are already built are audited again to this standard, one pull request each. That audit changes no step's status.

### Hooks

Every hook of the reference ships in v1.0 as a primitive that matches it, except twelve. A primitive is a `create` function that a component or an app calls for one piece of state or one browser behaviour. `@osechi/primitives`, `@osechi/core` or the package that needs it exports it. Eight of the twelve work around the reference's rendering model, which Solid does not share: they run code after an update, force a render, make an id, tell the first render, pick the effect for the server or the browser, merge refs, tell whether the component is mounted, and compare an effect's inputs shallowly. The ninth fetches data, and Solid 2.0 loads data on its own, so a fetch hook has nothing to add. The last three subscribe a component to a value of a form, to whether it changed and to whether it was touched. In Solid, reading these from the form subscribes already. A hook that is not built yet goes to step 16, whether or not a component uses it. The one exception is a hook that works only with its component, such as `createCombobox` or `createAccordion`: it goes to the step of that component, because only the component can show that it works.

`@osechi/core` already owns `createColorScheme`, which sets the provider's colour scheme, so `createPreferredColorScheme` is a working name. So are the names of four hooks that the reference exports without a page of documentation: `createComboboxTargetProps`, `createDelayedHover`, `createHovered` and `createPillsReorder`.

`createVirtualRows` of `@osechi/core` is our own. The reference has no hook for it. It draws only the rows of a long `Table` that are in view.

### Functions

The reference also documents plain functions, which keep no state. A function ships in the pull request that builds or audits the component or hook it serves. For example, the function that reads a stored value without a hook ships with `createLocalStorage`, and the functions that filter and move tree nodes ship with Tree. Step 22 holds the documented functions that serve no single component or hook:

- Theme functions, which read the current theme, merge themes and give the default theme.
- Colour generation: `generateColors`, `generateColorsMap` and `generateColorFormats` of `@osechi/colors-generator`.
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
- `@osechi/carousel`, on UI SDK's carousel.
- `@osechi/dropzone`, an area that takes dropped files, with a full-screen form and lists of file types. It waits for no other component.
- `@osechi/chat`, the messages of a conversation and a list that follows the newest one. It is part of step 25.
- `@osechi/animated`, components that move as part of what they do, such as a button that is held to confirm. It is part of step 25. It installs no motion library.
- `@osechi/colors-generator`, which makes the ten shades of a theme colour out of one colour. It is part of step 22 and waits for no component.
- `@osechi/data-grid`, a table that sorts, filters, groups and edits its rows, and can render only the rows on the screen. Its toolbar, filters, column menu, footer and cell editing wait for Menu, Select, NumberInput, SegmentedControl and Pagination. Its rows, sorting, grouping and row selection wait for no other component.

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

A revisit is a choice deferred on purpose. Each one says why not now and gives a condition. The daily `Newest releases` workflow evaluates every condition against the npm registry and fails, naming the revisit, once one is met.

### ReactiveScript

`@reactivescript/compiler` and `@reactivescript/runtime` make a Solid language whose compiler refuses reactive mistakes.

- Why not now: It is experimental: 0.x, first published 2026-11-09, so under semver any release may break it. Compiled `.rx` adds a runtime package that every consumer would install. It does not fit the library's Babel and StyleX build or its TypeScript 7 rules.
- When it is reconsidered: for the playground first, not the library source.
- Condition: a stable release old enough to install under the repository's `minimumReleaseAge` exists for `solid-js@^2.0.0` and `@reactivescript/compiler@>=1.0.0`.
