# Playground verification map

This directory is the maintained source for verifying what a user and a consumer's code meet in the playground. Read the index before you drive, then use the matching feature file as the recipe.

## Baseline preconditions

- Launch and teardown follow `Launch` in `../SKILL.md`. A `vp test` run builds the packages and starts the production server on a port the system gives.
- Run `Doctor` in `../SKILL.md` first, and again after any failed drive.
- Never drive a server that this run did not start.

## A change to any of these reaches this map

- `apps/playground`
- `apps/stylex-consumer`
- `e2e.config.ts`
- `e2e.agents.config.ts`
- `e2e.dev.config.ts`
- `e2e.stylex.config.ts`
- `packages/carousel/src`
- `packages/core/build-pipeline.mjs`
- `packages/core/src`
- `packages/dates/src`
- `packages/form/src`
- `packages/modals/src`
- `packages/primitives/src`
- `scripts/app-server.ts`
- `tests/support`

Step 3 of `open-pull-request` reads this list.

## Driving conventions

- Find elements by role and accessible name first.
- Open a page only through `opened`, or in an e2e test through the `hydrated` fixture.
- Read the names a test shares with a section from its setups module.
- Compare values, never pixels.
- A drive that is recorded as evidence verifies one component at a time: `focusOn` hides the rest of the page and names the component, each feature is switched off and then on, `caption` says before and after what the viewer should see change, and each side is asserted. `apps/playground/tests/overlay.e2e.ts` is the model.
- Merge the files of the features you drive into one `vp test` run, so that one server serves them all, and the e2e files into one `vp run e2e run`.

## Proof and skip reporting

- A feature is driven when each of its sub-features maps to a test that passed in each installed engine.
- Record the report's path and the files you ran with the outcome.
- An engine that is not installed is `verified-unreachable`, with `vp exec playwright install --with-deps <engine>` as its prerequisite.
- Do not report a skipped entry point as verified through a different path.

## Noted apps

- The library installed from its tarball outside the workspace, which `tests/tarball-consumer.test.ts` checks. No feature here drives it.

## Feature entry contract

Each feature file starts with an H1 title, which the list under Features links it by, and one paragraph that describes what the user sees. Then come exactly four H2 sections in this order:

1. `Sub-features` lists short IDs, with one line for each behaviour.
2. `How to get to it (user POV)` lists every way a user reaches the feature.
3. `Driving it with the playground's tests` starts with `Preconditions:`, then pairs each user action with the test file that drives it and the result a user sees.
4. `Gotchas` lists traps that can waste or invalidate a run, and what the drive leaves out.

## Features

<!-- `node scripts/feature-index.ts` writes the list from here to the end marker, one link for each feature file beside this one, by its title. -->
- [Accordion](./accordion.md)
- [Affix](./affix.md)
- [Alert](./alert.md)
- [autofocus](./autofocus.md)
- [BackgroundImage](./background-image.md)
- [Badge](./badge.md)
- [Button groups](./button-groups.md)
- [Button in a form and in a group](./button-in-a-form-and-a-group.md)
- [UnstyledButton and Loader](./buttons-and-loader.md)
- [CalendarHeader](./calendar-header.md)
- [Calendar](./calendar.md)
- [Card](./card.md)
- [Carousel](./carousel.md)
- [Checkbox](./checkbox.md)
- [CloseButton](./close-button.md)
- [Code](./code.md)
- [Collapse](./collapse.md)
- [Colour scheme](./color-scheme.md)
- [ColorSwatch](./color-swatch.md)
- [Colour functions](./colour-functions.md)
- [Colour and variants](./colour-variants.md)
- [Consumer styling](./consumer-styling.md)
- [CopyButton](./copy-button.md)
- [Core hooks](./core-hooks.md)
- [CSS variables resolver](./css-variables.md)
- [Date functions](./date-functions.md)
- [MonthLevel, YearLevel, QuarterLevel and DecadeLevel](./date-levels.md)
- [MonthsList, QuartersList and YearsList](./date-lists.md)
- [Day](./day.md)
- [Direction](./direction.md)
- [Disabled field](./disabled-field.md)
- [Divider](./divider.md)
- [Dropzone](./dropzone.md)
- [Fieldset](./fieldset.md)
- [Form](./form.md)
- [IconButton](./icon-button.md)
- [Image](./image.md)
- [Input](./input.md)
- [Layout](./layout.md)
- [LevelsGroup, MonthLevelGroup, YearLevelGroup, QuarterLevelGroup and DecadeLevelGroup](./level-groups.md)
- [Link](./link.md)
- [List hooks](./list-hooks.md)
- [List](./list.md)
- [LoadingOverlay](./loading-overlay.md)
- [Mark](./mark.md)
- [Modal that loads](./modal-loading.md)
- [Modal built from parts](./modal-parts.md)
- [Modal stack](./modal-stack.md)
- [Modal](./modal.md)
- [Modals manager](./modals-manager.md)
- [Month](./month.md)
- [NativeSelect](./native-select.md)
- [Overlay](./overlay.md)
- [Page load](./page-load.md)
- [Paper](./paper.md)
- [PickerControl](./picker-control.md)
- [Pill](./pill.md)
- [PinInput](./pin-input.md)
- [Popover](./popover.md)
- [Portal](./portal.md)
- [Primitives](./primitives.md)
- [Progress](./progress.md)
- [Theme from the defaults](./provider-inherit.md)
- [Radio](./radio.md)
- [Scheme change fade](./scheme-fade.md)
- [Search a ScrollArea with the keyboard](./scroll-area-search.md)
- [ScrollArea](./scroll-area.md)
- [SemiCircleProgress](./semi-circle-progress.md)
- [Size, radius and motion](./size-radius-motion.md)
- [Skeleton](./skeleton.md)
- [Tabs looks](./tabs-looks.md)
- [Tabs](./tabs.md)
- [Text input](./text-input.md)
- [Text](./text.md)
- [Textarea](./textarea.md)
- [Theme and nonce](./theme-and-nonce.md)
- [Theme colours](./theme-colours.md)
- [Theme defaults](./theme-defaults.md)
- [Looks and sizes of the app's own](./theme-extend.md)
- [TimeInput](./time-input.md)
- [Title](./title.md)
- [Toggle](./toggle.md)
- [Value and state hooks](./value-hooks.md)
- [VisuallyHidden](./visually-hidden.md)
- [Weekdays](./weekdays.md)
<!-- End of the written list. -->
