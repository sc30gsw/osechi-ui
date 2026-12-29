import type { Played } from "#/calendar-stories.tsx";

export const openedInput = {
  "aria-label": "When",
  popoverProps: { opened: true, withinPortal: false },
} as const;

export const openedPicker = { ...openedInput, closeOnChange: false } as const;

export function openedAs<Story extends { readonly args?: object }>(
  story: Story,
  opened: object = openedPicker,
) {
  return { ...story, args: { ...opened, ...story.args } };
}

export function playOf(story: { readonly play: (context: never) => unknown }) {
  return story.play as (context: Played) => Promise<void>;
}
