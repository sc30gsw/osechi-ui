# Textarea

A `Textarea` takes text of several lines. With `autosize` it is as high as its text, between the rows its app allows.

## Sub-features

- `textarea-fixed`: without `autosize` the field keeps its height and its text scrolls.
- `textarea-autosize`: with it the field grows and shrinks with its text, stays between `minRows` and `maxRows`, and takes its first height again on a form reset.
- `textarea-bottom-section`: a count of the characters shows inside the border, under the text.
- `textarea-resize`: the user drags the corner of a field with `resize`, and of no other.
- `textarea-agent` lets an agent of UI SDK fill a textarea whose text the app holds.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Textarea` section below the text inputs.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Height.** Type four lines into the field without `autosize`, then into the one with it, type six lines into the one with two to four rows, and press `Clear the textareas`. `apps/playground/tests/textarea.e2e.ts` drives "keep their height without autosize, and with it follow the text between their least and greatest rows".
- **Count and drag.** Type into the field that counts, then drag the corner of the field without `resize` and of the one with it. `apps/playground/tests/textarea.e2e.ts` drives "shows the count of the characters inside the border, and is dragged to another height only with resize".
- **Agent.** On the development page, whose sections `AgentFields` holds, ask an agent to fill `Counts its characters`. `apps/playground/tests/dev/agent-text-inputs.e2e.ts` drives "fills a textarea whose text the app holds, and the app counts the characters".

## Gotchas

- Chromium, and the other engines in their current releases, size the text with `field-sizing`. The path of an engine that lacks it is held by `packages/core/tests/textarea.browser.test.tsx`, not by this drive.
