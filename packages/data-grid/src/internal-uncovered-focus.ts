import type { ComponentProps } from "@solidjs/web";

type FocusInHandler = NonNullable<ComponentProps<"table">["onFocusIn"]>;

export const uncoverFocused = ((event) => {
  const { target } = event;
  if (!target.matches(":focus-visible")) return;
  const cell = target.closest("td, th");
  if (cell && event.currentTarget.contains(cell))
    cell.scrollIntoView({ block: "nearest", inline: "nearest" });
}) satisfies FocusInHandler;
