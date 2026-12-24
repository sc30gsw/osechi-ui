import { onTestFinished } from "vite-plus/test";
import type { PrimitiveBrowserEnv } from "#/spec/format.ts";

type FullscreenPage = {
  readonly enter: (element: Element) => void;
  readonly leave: () => void;
  readonly refuse: (element: Element) => void;
  readonly shown: () => Element | undefined;
};

type Name = string;

export const standardNames = {
  element: "fullscreenElement",
  enter: "requestFullscreen",
  exit: "exitFullscreen",
  change: "fullscreenchange",
  error: "fullscreenerror",
};

export const vendorNames: readonly Readonly<Record<keyof typeof standardNames, Name>>[] = [
  {
    element: "webkitFullscreenElement",
    enter: "webkitRequestFullscreen",
    exit: "webkitExitFullscreen",
    change: "webkitfullscreenchange",
    error: "webkitfullscreenerror",
  },
  {
    element: "mozFullScreenElement",
    enter: "mozRequestFullscreen",
    exit: "mozCancelFullScreen",
    change: "mozfullscreenchange",
    error: "mozfullscreenerror",
  },
  {
    element: "msFullscreenElement",
    enter: "msRequestFullscreen",
    exit: "msExitFullscreen",
    change: "msfullscreenchange",
    error: "msfullscreenerror",
  },
];

const everyName = [standardNames, ...vendorNames];

export function fullscreenPage(
  { replaced }: Pick<PrimitiveBrowserEnv, "replaced">,
  names: Readonly<Record<keyof typeof standardNames, Name>> = standardNames,
): FullscreenPage {
  const replace = (target: object, name: Name, value: unknown) => {
    onTestFinished(replaced(target as Record<Name, unknown>, name, value));
  };
  for (const { element, enter, exit } of everyName) {
    replace(document, element, undefined);
    replace(document, exit, undefined);
    replace(Element.prototype, enter, undefined);
  }
  const stack: Element[] = [];
  const show = () =>
    replaced(document as unknown as Record<Name, unknown>, names.element, stack.at(-1) ?? null);
  const send = (target: EventTarget, type: string) =>
    target.dispatchEvent(new Event(type, { bubbles: true, composed: true }));
  const page: FullscreenPage = {
    enter: (element) => {
      stack.push(element);
      show();
      send(element, names.change);
    },
    leave: () => {
      const left = stack.pop();
      show();
      if (left) send(left.isConnected ? left : document, names.change);
    },
    refuse: (element) => {
      send(element, names.error);
    },
    shown: () => stack.at(-1),
  };
  show();
  replace(Element.prototype, names.enter, function (this: Element) {
    page.enter(this);
    return Promise.resolve();
  });
  replace(document, names.exit, () => {
    page.leave();
    return Promise.resolve();
  });
  return page;
}
