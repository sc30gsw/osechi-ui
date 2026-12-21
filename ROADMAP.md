# Roadmap

Osechi UI is a component library for Solid 2.0, styled with StyleX. This page says what will come before v1.0, what will come after it, and which choices wait on purpose.

## v1.0

The work comes in this order. Each step has a status: not started, in progress or merged. A step that adds components may be marked merged only when the build exports every one of them; a part that a component carries as a static member goes with that component. A step that lists a component the build already exports is not marked not started. A step that adds no component says on the line under it which test shows it merged, and is merged exactly when that test exists and `vp run verify` lists it.

1. **Layout** (merged): Box, Center, Container, Flex, Grid, Group, SimpleGrid, Space, Stack.
2. **UI SDK seam** (merged): Tabs.
3. **`#/` subpath imports** (merged).
   - Merged when: `tests/rules/subpath-imports.test.ts` exists and `vp run verify` lists it.
4. **Storybook** (merged).
   - Merged when: `apps/storybook/tests/stories-in-verify.test.ts` exists and `vp run verify` lists it.
5. **Buttons and basic display** (in progress): Button, UnstyledButton, CloseButton, IconButton, CopyButton, FileButton, Toggle, Link, Text, Title, Highlight, List, Divider, Paper, VisuallyHidden, Loader, Badge, Avatar, Card, Image, BackgroundImage, Indicator, NumberFormatter, Code, DownloadTrigger, Persona.
6. **Input basics** (in progress): Input, InputBase, TextInput, Textarea, PasswordInput, NumberInput, PinInput, Fieldset, Checkbox, Radio, Switch, Chip, Slider, NativeSelect.
7. **Overlays** (in progress): Modal, Drawer, Dialog, Overlay, LoadingOverlay, Popover, Tooltip, Menu, Transition, Collapse, Accordion, Spoiler, Portal, FocusTrap.
8. **Combobox and the inputs on it** (not started): Combobox, Select, Autocomplete, MultiSelect, Cascader, ComboboxPopover, Pill, PillsInput, TagsInput, FileInput.
9. **Navigation** (not started): Breadcrumbs, Burger, NavLink, Pagination, Stepper, TableOfContents, FloatingIndicator.
10. **Feedback and data** (not started): Alert, EmptyState, Progress, Skeleton, Table, ScrollArea, Scroller.
11. **AppShell and Splitter** (not started): AppShell, Splitter.
12. **More display and data** (not started): AspectRatio, Blockquote, Kbd, Mark, Typography, ThemeIcon, ColorSwatch, DataList, Timeline, Tree, Marquee, RollingNumber, OverflowList, RingProgress, SemiCircleProgress, Stat, QRCode, Tilt, CompareSlider.
13. **More inputs** (not started): SegmentedControl, Rating, ColorInput, ColorPicker, AngleSlider, JsonInput, MaskInput, PhoneInput, Mentions, TreeSelect, ColorWheel.
14. **More overlays and layers** (not started): HoverCard, Notification, Affix, FloatingWindow, Tour, ActionBar, Menubar, Toolbar.
15. **Right-to-left** (not started): DirectionProvider.
16. **The remaining hooks** (not started).
17. **Agent skills and text files for agents** (not started).
18. **Reference coverage and look match** (not started).

The UI SDK seam is the behaviour layer: `Tabs` builds on it, and every new behaviour component will. Storybook is where components are reviewed, and adds no component. Modal will move onto UI SDK's Dialog. Step 15 also carries the primitive that reads the direction, `createDirection`, so a page's `dir` reaches every component that depends on it and v1.0 supports right-to-left layouts.

Step 17 comes after steps 1 to 16 are merged. It first measures, by the same task with and without a skill, which mistakes a skill prevents. It then ships only the skills that the measurement justifies, under `skills/<name>/SKILL.md` in the package that each belongs to, and the generated `llms.txt` files built from the component specs and types. Each such package adds `skills` to its `files`.

These are the candidates. The measurement decides which of them ship, and none is promised:

- Using Osechi UI: the components, the props, the styles API (`classes`, `styles`, `unstyled`) and Solid 2.0 habits.
- Theming: `OsechiProvider`, `createTheme`, the tokens and the colour scheme.
- Forms: `@osechi/form`.
- Combobox: Combobox, Select, Autocomplete, MultiSelect and TagsInput.
- Testing: how to test an app built with Osechi UI.
- Custom components: building on the UI SDK seam.
- One skill for each of `@osechi/dates`, `@osechi/modals`, `@osechi/carousel` and `@osechi/dropzone`.

There is no skill for each component. The component specs and types give those facts, as `llms.txt`.

Step 18 comes last, before v1.0 is published. It adds two measurements: the share of the reference's behaviours that a contract covers and that holds, and, for each component, how closely its computed look matches the visual reference. Its pull request sets the threshold for each number, and lists each component below a threshold with the reason.

### How a step is built

Each component and hook that a step adds is built in a pull request of its own, from the reference's source and tests and the visual reference's design. Every one meets the same standard:

- Every behaviour of the reference becomes a scenario, a contract that states it, and a test of the built library that passes.
- Stateful behaviour is a TLA+ model that TLC checks. A stateless fact is a spec entry.
- A component has the reference's features. Where the reference writes a feature in a way that UI SDK or StyleX practice does not, the component follows UI SDK and StyleX, and its pull request records the difference.
- The default look is measured against the visual reference, not compared by eye.

The components and hooks that are already built are audited again to this standard, one pull request each. That audit changes no step's status.

### Hooks

Every hook of the reference ships in v1.0 as a primitive of `@osechi/primitives` that matches it, except the nine that only work around the reference's rendering model. A hook that is not built yet comes with the first step whose component uses it, and step 16 holds the hooks that no component of steps 1 to 15 uses. These are the hooks that are not built yet:

- Step 5: `createClipboard`.
- Step 6: `createMove`.
- Step 7: `createCollapse`, `createReducedMotion`.
- Step 8: `createTimeout`.
- Step 9: `createPagination`, `createScrollSpy`.
- Step 10: `createDebouncedCallback`, `createScroller`.
- Step 11: `createSplitter`.
- Step 12: `createCountdown`, `createTilt`.
- Step 13: `createEyeDropper`, `createMask`, `createRadialMove`.
- Step 14: `createFloatingWindow`.
- Step 16: `createBrowserLanguage`, `createColorScheme`, `createDebouncedState`, `createDebouncedValue`, `createDocumentTitle`, `createDrag`, `createFavicon`, `createFileDialog`, `createFullscreen`, `createHash`, `createIdle`, `createInterval`, `createLocalStorage`, `createLogger`, `createLongPress`, `createMouse`, `createNetwork`, `createOrientation`, `createOs`, `createRovingIndex`, `createScrollIntoView`, `createSelection`, `createSessionStorage`, `createThrottledCallback`, `createThrottledState`, `createThrottledValue`.

### Packages

These packages will ship with v1.0:

- `@osechi/form`, with `createForm`.
- `@osechi/dates`, on Temporal and Intl.
- `@osechi/modals`.
- `@osechi/carousel`, on UI SDK's carousel.
- `@osechi/dropzone`.

## After v1.0

These will follow v1.0:

- Notifications.
- Spotlight.
- Charts.
- A rich text editor.
- Code highlighting.
- A navigation progress bar.
- A scheduler.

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
