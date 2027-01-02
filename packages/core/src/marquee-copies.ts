import { createMutationObserver } from "@osechi/primitives";
import { createEffect, createSignal, onSettled } from "solid-js";

const defaultRepeat = 4;
const tolerance = 0.02;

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
  const { height, width } = getComputedStyle(element);
  return Number.parseFloat(isVertical ? height : width) || 0;
}

function roomIn(root: HTMLElement, isVertical: boolean): number {
  const style = getComputedStyle(root);
  const around = isVertical
    ? [style.paddingTop, style.paddingBottom, style.borderTopWidth, style.borderBottomWidth]
    : [style.paddingLeft, style.paddingRight, style.borderLeftWidth, style.borderRightWidth];
  const length = lengthOf(root, isVertical);
  return style.boxSizing === "border-box"
    ? around.reduce((rest, width) => rest - Number.parseFloat(width), length)
    : length;
}

function roomToFill(root: HTMLElement, strip: HTMLElement, isVertical: boolean): number {
  const room = roomIn(root, isVertical);
  if (lengthOf(strip, isVertical) > room + tolerance) return room;
  const position = strip.style.getPropertyValue("position");
  strip.style.setProperty("position", "absolute");
  const roomOfItsOwn = roomIn(root, isVertical);
  strip.style.setProperty("position", position);
  return roomOfItsOwn;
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
    const measure = () => {
      const { columnGap, rowGap } = getComputedStyle(strip);
      const gap = Number.parseFloat(isVertical ? rowGap : columnGap) || 0;
      const length = lengthOf(group, isVertical);
      const step = length === 0 ? 0 : length + gap;
      setToFill(copiesToFill(roomToFill(root, strip, isVertical), step));
    };
    let nextFrame: number | undefined;
    const sizes = new ResizeObserver((changed) => {
      if (changed.some(({ target }) => target === root)) return measure();
      nextFrame ??= requestAnimationFrame(() => {
        nextFrame = undefined;
        measure();
      });
    });
    for (const each of [root, strip, group]) sizes.observe(each);
    measure();
    return () => {
      if (nextFrame !== undefined) cancelAnimationFrame(nextFrame);
      sizes.disconnect();
    };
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
