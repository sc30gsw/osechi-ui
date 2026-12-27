import type { Children, Fixture, Props } from "#/spec/format.ts";
import { fixture, unbuilt } from "#/spec/fixtures.ts";

export const drawer = (props: Props = {}, children: Children = "Body"): Fixture =>
  unbuilt("Drawer", { label: "Places", opened: true, ...props }, children);

type Parts = Readonly<
  Partial<Record<"root" | "overlay" | "content" | "close" | "body" | "footer", Props>>
>;

export const drawerOfParts = (given: Parts = {}): Fixture =>
  unbuilt("Drawer.Root", { opened: true, ...given.root }, [
    unbuilt("Drawer.Overlay", given.overlay ?? {}),
    unbuilt("Drawer.Content", given.content ?? {}, [
      fixture("Drawer.Header", {}, [
        fixture("Drawer.Title", {}, "Places"),
        unbuilt("Drawer.CloseButton", given.close ?? {}),
      ]),
      unbuilt("Drawer.Body", given.body ?? {}, "Body"),
      unbuilt("Drawer.Footer", given.footer ?? {}, "Footer"),
    ]),
  ]);

const longerThanASpeedLasts = 1000;

/** Each step takes the milliseconds since the step before, a second unless given, after which the finger is at rest. */
export type Pull = {
  readonly to: (x: number, y: number, after?: number) => void;
  readonly letGo: (after?: number) => void;
  readonly cancel: () => void;
};

export function pullOn(target: Element): Pull {
  const { left, top, width, height } = target.getBoundingClientRect();
  const from = { x: left + width / 2, y: top + height / 2 };
  let at = Math.round(performance.now());
  let last = from;
  const tell = (type: string, after: number) => {
    at += after;
    const event = new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      composed: true,
      button: 0,
      isPrimary: true,
      pointerId: 1,
      clientX: last.x,
      clientY: last.y,
    });
    Object.defineProperty(event, "timeStamp", { value: at });
    target.dispatchEvent(event);
  };
  tell("pointerdown", 0);
  return {
    to: (x, y, after = longerThanASpeedLasts) => {
      last = { x: from.x + x, y: from.y + y };
      tell("pointermove", after);
    },
    letGo: (after = longerThanASpeedLasts) => tell("pointerup", after),
    cancel: () => tell("pointercancel", 0),
  };
}
