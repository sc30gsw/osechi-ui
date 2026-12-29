import { createMutationObserver } from "@osechi/primitives";
import { createEffect, createSignal, onSettled } from "solid-js";

const defaultRepeat = 4;

const takesFocus =
  'a[href], area[href], button, input, select, textarea, iframe, summary, audio[controls], video[controls], [tabindex], [contenteditable]:not([contenteditable="false"])';

export function copiesAsked(repeat: number | undefined): number {
  return repeat === undefined || !Number.isFinite(repeat)
    ? defaultRepeat
    : Math.max(1, Math.floor(repeat));
}

export function copiesToFill(available: number, step: number): number {
  return step > 0 ? Math.ceil(available / step) + 1 : 0;
}

function lengthOf(element: HTMLElement, isVertical: boolean): number {
  const { height, width } = element.getBoundingClientRect();
  return isVertical ? height : width;
}

function roomIn(root: HTMLElement, content: HTMLElement, isVertical: boolean): number {
  const position = content.style.getPropertyValue("position");
  content.style.setProperty("position", "absolute");
  const style = getComputedStyle(root);
  const [length, before, after] = isVertical
    ? [root.clientHeight, style.paddingTop, style.paddingBottom]
    : [root.clientWidth, style.paddingLeft, style.paddingRight];
  const room = length - Number.parseFloat(before) - Number.parseFloat(after);
  content.style.setProperty("position", position);
  return room;
}

export function createCopies(props: {
  readonly repeat: () => number | undefined;
  readonly isVertical: () => boolean;
  readonly root: () => HTMLElement | undefined;
}) {
  const [toFill, setToFill] = createSignal(0);
  let content: HTMLElement | undefined;
  createEffect(props.isVertical, (isVertical) => {
    const root = props.root();
    const strip = content;
    const group = strip?.firstElementChild;
    if (
      root === undefined ||
      strip === undefined ||
      !(group instanceof HTMLElement) ||
      typeof ResizeObserver === "undefined"
    ) {
      return undefined;
    }
    const sizes = new ResizeObserver(() => {
      const { columnGap, rowGap } = getComputedStyle(strip);
      const gap = Number.parseFloat(isVertical ? rowGap : columnGap) || 0;
      const length = lengthOf(group, isVertical);
      const step = length === 0 ? 0 : length + gap;
      setToFill(copiesToFill(roomIn(root, strip, isVertical), step));
    });
    sizes.observe(root);
    sizes.observe(group);
    return () => sizes.disconnect();
  });
  const leaveTheTabOrder = () => {
    for (const element of content?.querySelectorAll(":scope > [aria-hidden]") ?? []) {
      for (const stop of element.querySelectorAll(takesFocus)) {
        if (stop.getAttribute("tabindex") !== "-1") stop.setAttribute("tabindex", "-1");
      }
    }
  };
  const watch = createMutationObserver<HTMLElement>(leaveTheTabOrder, {
    attributeFilter: ["tabindex", "href", "contenteditable", "controls"],
    childList: true,
    subtree: true,
  });
  onSettled(leaveTheTabOrder);
  return {
    count: () => Math.max(copiesAsked(props.repeat()), toFill()),
    contentRef: (element: HTMLElement) => {
      content = element;
      watch(element);
    },
  };
}
