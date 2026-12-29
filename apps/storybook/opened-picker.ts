import type { Played } from "#/calendar-stories.tsx";

export const openedPicker = {
  "aria-label": "When",
  closeOnChange: false,
  popoverProps: { opened: true, withinPortal: false },
} as const;

export function openedAs<Story extends { readonly args?: object }>(story: Story) {
  return { ...story, args: { ...openedPicker, ...story.args } };
}

export function playOf(story: { readonly play?: (context: never) => unknown }) {
  return story.play as (context: Played) => Promise<void>;
}
