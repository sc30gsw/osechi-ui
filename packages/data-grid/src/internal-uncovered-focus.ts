import type { ComponentProps } from "@solidjs/web";

type FocusInHandler = NonNullable<ComponentProps<"table">["onFocusIn"]>;

function scrollInPanel(control: HTMLElement | SVGElement) {
  const block = control.style.getPropertyValue("scroll-margin-block");
  const inline = control.style.getPropertyValue("scroll-margin-inline");
  control.style.scrollMarginBlock =
    "var(--data-grid-row-inset-top) var(--data-grid-row-inset-bottom)";
  control.style.scrollMarginInline = "var(--data-grid-start-width) var(--data-grid-end-width)";
  control.scrollIntoView({ block: "nearest", inline: "nearest" });
  control.style.scrollMarginBlock = block;
  control.style.scrollMarginInline = inline;
}

export const uncoverFocused = ((event) => {
  const { target } = event;
  if (!target.matches(":focus-visible")) return;
  const cell = target.closest("td, th");
  if (!cell || !event.currentTarget.contains(cell)) return;
  if (cell.parentElement?.hasAttribute("data-expanded-row")) scrollInPanel(target as HTMLElement);
  else cell.scrollIntoView({ block: "nearest", inline: "nearest" });
}) satisfies FocusInHandler;
