import { expect } from "vite-plus/test";
import { branch } from "#/spec/branch.ts";
import type { PrimitiveBrowserEnv, PrimitiveSpec } from "#/spec/format.ts";
import {
  errorsOnTheWindow,
  inArea,
  mouse,
  optionsThatLoad,
  placedArea,
  stopsPropagation,
} from "#/spec/pointer.ts";
import { readOnTheServer } from "#/spec/server.ts";
import type { TiltOptions } from "#/src/index.ts";

const level = ["mouse", 0, 0];

function turned(beta: number | null, gamma: number | null): void {
  window.dispatchEvent(Object.assign(new Event("deviceorientation"), { beta, gamma }));
}

function tilting(
  { library, mount, flush }: Pick<PrimitiveBrowserEnv, "library" | "mount" | "flush">,
  options?: TiltOptions,
) {
  const element = placedArea();
  const { ref, roll, tilt, source } = mount(() => library.createTilt<HTMLElement>(options));
  const reads = () => {
    flush();
    return [source(), roll(), tilt()];
  };
  return { element, ref, reads };
}

function tiltingOn(
  env: Pick<PrimitiveBrowserEnv, "library" | "mount" | "flush">,
  options?: TiltOptions,
) {
  const on = tilting(env, options);
  on.ref(on.element);
  env.flush();
  return on;
}

export const createTiltSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createTilt.initial.level",
      says: "is level, from the mouse, before its ref has an element and until the mouse moves",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { element, ref, reads } = tilting(env);
        expect(reads()).toEqual(level);
        ref(element);
        expect(reads()).toEqual(level);
      },
    },
    {
      id: "createTilt.mouse.from-the-centre",
      says: "gives how far the mouse is from the element's centre, as a share of its height and width, positive above and to the right",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { element, reads } = tiltingOn(env);
        mouse(element, "mousemove", inArea(0.75, 0.25));
        expect(reads()).toEqual(["mouse", 0.25, 0.25]);
        mouse(element, "mousemove", inArea(0, 1));
        expect(reads()).toEqual(["mouse", -0.5, -0.5]);
        mouse(element, "mousemove", inArea(0.5, 0.5));
        expect(reads()).toEqual(level);
      },
    },
    {
      id: "createTilt.mouse.no-size",
      says: "does not change while the element has no width or no height",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { element, reads } = tiltingOn(env);
        element.style.width = "0";
        mouse(element, "mousemove", inArea(0.75, 0.25));
        expect(reads()).toEqual(level);
        Object.assign(element.style, { width: "200px", height: "0" });
        mouse(element, "mousemove", inArea(0.75, 0.25));
        expect(reads()).toEqual(level);
      },
    },
    {
      id: "createTilt.mouse.adjust",
      says: "gives what mouseRollAdjust and mouseTiltAdjust make of the plain values, and follows a signal they read",
      status: "holds",
      env: "browser",
      check: (env) => {
        const [factor, setFactor] = env.createSignal(2);
        const { element, reads } = tiltingOn(env, {
          mouseRollAdjust: (value) => value * factor(),
          mouseTiltAdjust: (value) => value * 4,
          deviceOrientationRollAdjust: () => 100,
          deviceOrientationTiltAdjust: () => 100,
        });
        mouse(element, "mousemove", inArea(0.75, 0.25));
        expect(reads()).toEqual(["mouse", 0.5, 1]);
        setFactor(4);
        expect(reads()).toEqual(["mouse", 1, 1]);
      },
    },
    {
      id: "createTilt.leave.resets",
      says: "is level again when the mouse leaves the element",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { element, reads } = tiltingOn(env);
        mouse(element, "mousemove", inArea(0.75, 0.25));
        mouse(element, "mouseleave");
        expect(reads()).toEqual(level);
      },
    },
    {
      id: "createTilt.leave.reset-off",
      says: "keeps the last values when the mouse leaves with resetOnLeave false or with trackWindow",
      status: "holds",
      env: "browser",
      check: (env) => {
        for (const options of [{ resetOnLeave: false }, { trackWindow: true }]) {
          const { element, reads } = tiltingOn(env, options);
          mouse(element, "mousemove", inArea(0.75, 0.25));
          mouse(element, "mouseleave");
          expect(reads()).toEqual(["mouse", 0.25, 0.25]);
        }
      },
    },
    {
      id: "createTilt.window.tracks",
      says: "follows the mouse anywhere on the page with trackWindow",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { reads } = tiltingOn(env, { trackWindow: true });
        mouse(window, "mousemove", inArea(0.75, 0.25));
        expect(reads()).toEqual(["mouse", 0.25, 0.25]);
        mouse(document.body, "mousemove", inArea(2, 0.5));
        expect(reads()).toEqual(["mouse", 0, 1.5]);
      },
    },
    {
      id: "createTilt.window.live",
      says: "follows a change of trackWindow and keeps the last values until the mouse moves",
      status: "holds",
      env: "browser",
      check: (env) => {
        const [trackWindow, setTrackWindow] = env.createSignal(false);
        const { element, reads } = tiltingOn(env, { trackWindow });
        mouse(window, "mousemove", inArea(0.75, 0.25));
        expect(reads()).toEqual(level);
        setTrackWindow(true);
        env.flush();
        mouse(window, "mousemove", inArea(0.75, 0.25));
        expect(reads()).toEqual(["mouse", 0.25, 0.25]);
        setTrackWindow(false);
        env.flush();
        mouse(window, "mousemove", inArea(0.5, 0.5));
        expect(reads()).toEqual(["mouse", 0.25, 0.25]);
        mouse(element, "mousemove", inArea(0.5, 0.5));
        expect(reads()).toEqual(level);
      },
    },
    {
      id: "createTilt.window.loading",
      says: "takes trackWindow for off and resetOnLeave for on while they load, with no error, and follows them once they are there",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { later, load } = optionsThatLoad(env.flush);
        const element = placedArea();
        const { ref, roll, tilt } = env.mount(() =>
          env.library.createTilt<HTMLElement>({
            trackWindow: later(true),
            resetOnLeave: later(false),
          }),
        );
        ref(element);
        env.flush();
        const seen: number[][] = [];
        const take = (type: string, target: EventTarget, place = inArea(0.75, 0.25)) => {
          mouse(target, type, place);
          env.flush();
          seen.push([roll(), tilt()]);
        };
        const errors = await errorsOnTheWindow(() => {
          take("mousemove", element);
          take("mousemove", document, inArea(1, 0));
          take("mouseleave", element);
        });
        await load();
        take("mousemove", document);
        take("mouseleave", element);
        expect({ errors, seen }).toEqual({
          errors: [],
          seen: [
            [0.25, 0.25],
            [0.25, 0.25],
            [0, 0],
            [0.25, 0.25],
            [0.25, 0.25],
          ],
        });
      },
    },
    {
      id: "createTilt.orientation.reads",
      says: "gives beta and gamma as shares of 90 degrees once the device reports them, and names deviceOrientation as the source",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { reads } = tiltingOn(env);
        turned(45, -90);
        expect(reads()).toEqual(["deviceOrientation", -0.5, -1]);
        turned(null, 45);
        expect(reads()).toEqual(["deviceOrientation", 0, 0.5]);
        turned(45, null);
        expect(reads()).toEqual(["deviceOrientation", -0.5, 0]);
      },
    },
    {
      id: "createTilt.orientation.empty-first",
      says: "takes a first report that is empty or flat for no sensor, and a later flat one for a level device",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { reads } = tiltingOn(env);
        for (const [beta, gamma] of [
          [null, null],
          [0, 0],
          [0, null],
          [null, 0],
        ] as const) {
          turned(beta, gamma);
          expect(reads()).toEqual(level);
        }
        turned(45, 90);
        turned(0, 0);
        expect(reads()).toEqual(["deviceOrientation", 0, 0]);
      },
    },
    {
      id: "createTilt.orientation.wins",
      says: "ignores the mouse once the device reports its orientation",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { element, reads } = tiltingOn(env);
        turned(90, 90);
        mouse(element, "mousemove", inArea(0.75, 0.25));
        expect(reads()).toEqual(["deviceOrientation", -1, 1]);
        mouse(element, "mouseleave");
        expect(reads()).toEqual(["deviceOrientation", -1, 1]);
      },
    },
    {
      id: "createTilt.orientation.adjust",
      says: "gives what deviceOrientationRollAdjust and deviceOrientationTiltAdjust make of the plain values, and leaves the mouse's functions out",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { reads } = tiltingOn(env, {
          deviceOrientationRollAdjust: (value) => value * 2,
          deviceOrientationTiltAdjust: (value) => value + 1,
          mouseRollAdjust: () => 100,
          mouseTiltAdjust: () => 100,
        });
        turned(45, 45);
        expect(reads()).toEqual(["deviceOrientation", -1, 1.5]);
      },
    },
    {
      id: "createTilt.orientation.needs-an-element",
      says: "reads no orientation while its ref has no element",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { reads } = tilting(env);
        turned(45, 45);
        expect(reads()).toEqual(level);
      },
    },
    {
      id: "createTilt.events.stopped",
      says: "hears a move that a widget inside stopped",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { element, reads } = tiltingOn(env);
        const inner = document.createElement("span");
        element.append(inner);
        stopsPropagation(inner, ["mousemove"]);
        mouse(inner, "mousemove", inArea(0.75, 0.25));
        expect(reads()).toEqual(["mouse", 0.25, 0.25]);
      },
    },
    {
      id: "createTilt.ref.moves",
      says: "is level once its ref moves to another element, and follows that element alone",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { element, ref, reads } = tiltingOn(env);
        const second = placedArea();
        mouse(element, "mousemove", inArea(0.75, 0.25));
        ref(second);
        expect(reads()).toEqual(level);
        mouse(element, "mousemove", inArea(0.75, 0.25));
        expect(reads()).toEqual(level);
        mouse(second, "mousemove", inArea(0.75, 0.25));
        expect(reads()).toEqual(["mouse", 0.25, 0.25]);
      },
    },
    {
      id: "createTilt.ref.element-removed",
      says: "is level once the branch that rendered its element is gone, while its own owner lives",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { element, ref, reads } = tilting(env);
        const leave = branch(() => ref(element));
        env.flush();
        mouse(element, "mousemove", inArea(0.75, 0.25));
        expect(reads()).toEqual(["mouse", 0.25, 0.25]);
        leave();
        element.remove();
        env.flush();
        expect(reads()).toEqual(level);
      },
    },
    {
      id: "createTilt.lifecycle.dispose",
      says: "hears neither the element nor the device once its owner is disposed",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { element, reads } = tiltingOn(env);
        env.unmount();
        mouse(element, "mousemove", inArea(0.75, 0.25));
        turned(45, 45);
        expect(reads()).toEqual(level);
      },
    },
    {
      id: "createTilt.server.initial-value",
      says: "is level, after the mouse's adjust functions, on the server and reads no browser global there",
      status: "holds",
      env: "server",
      check: (env) => {
        const read = readOnTheServer(env, (see) => {
          const { roll, tilt, source } = env.library.createTilt({
            mouseTiltAdjust: (value) => value + 1,
          });
          see(roll(), tilt(), source());
        });
        expect(read).toEqual({ touched: [], seen: [0, 1, "mouse"] });
      },
    },
  ],
};
