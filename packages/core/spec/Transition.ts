import { expect, vi } from "vite-plus/test";
import { fixture, framesDrawn, givesBackItsEntry, unbuilt } from "#/spec/fixtures.ts";
import {
  type Fixture,
  type FunctionSpec,
  type PropsOf,
  type Reference,
  type Rendered,
  styledChild,
} from "#/spec/format.ts";

const reference = {
  props: [
    "mounted",
    "transition",
    "duration",
    "exitDuration",
    "timingFunction",
    "keepMounted",
    "enterDelay",
    "exitDelay",
    "onEnter",
    "onEntered",
    "onExit",
    "onExited",
    "children",
  ],
  parts: [],
  variables: [],
  exports: ["Transition"],
  factory: false,
} as const satisfies Reference;

type Given = PropsOf<"Transition">;

const handlers = { onEnter: vi.fn(), onEntered: vi.fn(), onExit: vi.fn(), onExited: vi.fn() };
const length = 60;
const delay = 100;
const never = 60_000;

function transition(props: Given): Fixture {
  return fixture("Transition", { duration: length, ...handlers, ...props }, styledChild);
}

const keptHidden = { mounted: false, keepMounted: true } as const;
const keptShown = { mounted: true, keepMounted: true } as const;

function heard(see: () => string): string[] {
  const calls: string[] = [];
  for (const [name, handler] of Object.entries(handlers)) {
    handler.mockReset();
    handler.mockImplementation(() => calls.push(`${name} ${see()}`));
  }
  return calls;
}

const opacityOf = (root: HTMLElement) => () => `at ${root.style.opacity}`;

const visibilityOf = (root: HTMLElement) => () => (root.checkVisibility() ? "shown" : "hidden");

function waitedFor(ms: number): () => string {
  const start = performance.now();
  return () => (performance.now() - start > ms - 1 ? "after" : "early");
}

async function hears(calls: readonly string[], expected: readonly string[]): Promise<void> {
  await vi.waitFor(() => expect(calls, "the handlers").toEqual(expected), { timeout: 5000 });
}

async function withTimersByHand(check: (allRun: () => Promise<void>) => Promise<void>) {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  try {
    await check(async () => {
      await framesDrawn();
      while (vi.getTimerCount() > 0) {
        vi.runAllTimers();
        await framesDrawn();
      }
    });
  } finally {
    vi.useRealTimers();
  }
}

const hiddenTransition = (props: { keepMounted?: boolean } = {}) =>
  fixture("Transition", { mounted: false, ...props }, styledChild);

type Look = readonly [shown: string, hidden: string, origin: string];

const looks = {
  fade: ["", "", ""],
  "fade-up": ["translateY(0px)", "translateY(30px)", ""],
  "fade-down": ["translateY(0px)", "translateY(-30px)", ""],
  "fade-left": ["translateX(0px)", "translateX(30px)", ""],
  "fade-right": ["translateX(0px)", "translateX(-30px)", ""],
  scale: ["scale(1)", "scale(0)", "center top"],
  "scale-y": ["scaleY(1)", "scaleY(0)", "center top"],
  "scale-x": ["scaleX(1)", "scaleX(0)", "left center"],
  "skew-up": [
    "translateY(0px) skew(0deg, 0deg)",
    "translateY(-20px) skew(-10deg, -5deg)",
    "center top",
  ],
  "skew-down": [
    "translateY(0px) skew(0deg, 0deg)",
    "translateY(20px) skew(-10deg, -5deg)",
    "center bottom",
  ],
  "rotate-left": [
    "translateY(0px) rotate(0deg)",
    "translateY(20px) rotate(-5deg)",
    "center bottom",
  ],
  "rotate-right": ["translateY(0px) rotate(0deg)", "translateY(20px) rotate(5deg)", "center top"],
  "slide-down": ["translateY(0px)", "translateY(-100%)", "center top"],
  "slide-up": ["translateY(0px)", "translateY(100%)", "center bottom"],
  "slide-left": ["translateX(0px)", "translateX(100%)", "left center"],
  "slide-right": ["translateX(0px)", "translateX(-100%)", "right center"],
  pop: ["scale(1)", "scale(0.9) translateY(10px)", "center center"],
  "pop-bottom-left": ["scale(1)", "scale(0.9) translateY(10px)", "left bottom"],
  "pop-bottom-right": ["scale(1)", "scale(0.9) translateY(10px)", "right bottom"],
  "pop-top-left": ["scale(1)", "scale(0.9) translateY(-10px)", "left top"],
  "pop-top-right": ["scale(1)", "scale(0.9) translateY(-10px)", "right top"],
} as const satisfies Readonly<Record<Extract<Given["transition"], string>, Look>>;

function asWrittenBack(transform: string): string {
  const { style } = document.createElement("div");
  style.transform = transform;
  return style.transform;
}

function eachLook(
  { root, update }: Pick<Rendered, "root" | "update">,
  side: 0 | 1,
): { readonly found: unknown; readonly wanted: unknown } {
  const { style } = root;
  const found = Object.keys(looks).map((name) => {
    update({ transition: name });
    const origin = style.transformOrigin.replace(/ 0px$/, "");
    return [name, style.opacity, style.transform, origin];
  });
  const wanted = Object.entries(looks).map(([name, look]) => [
    name,
    side === 0 ? "1" : "0",
    asWrittenBack(look[side]),
    look[2],
  ]);
  return { found, wanted };
}

const custom = {
  in: { opacity: "1", color: "rgb(1, 2, 3)" },
  out: { opacity: "0.25", color: "rgb(4, 5, 6)" },
  common: { "transform-origin": "10px 20px" },
  transitionProperty: "opacity, color",
} as const;

export const transitionSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    {
      id: "Transition.export.component",
      says: "the library exports Transition",
      about: "export Transition",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ exports }) => {
        expect(typeof exports.Transition, "Transition").toBe("function");
      },
      status: "holds",
    },
    {
      id: "Transition.statics.extend-with-props",
      says: "Transition.extend gives back the entry it is given, and Transition.withProps gives a Transition whose unset props are the ones it fixes, the caller's winning",
      about: "export Transition",
      fixture: fixture("Box", {}),
      assert: ({ beside, container, exports }) => {
        givesBackItsEntry(exports, "Transition");
        const withProps = { keepMounted: true };
        beside({ ...hiddenTransition(), withProps });
        expect(container.textContent, "with the fixed keepMounted").toBe("Content");
        beside({ ...hiddenTransition({ keepMounted: false }), withProps });
        expect(container.textContent, "with the caller's keepMounted beside it").toBe("Content");
      },
      status: "holds",
      decision: "Q505",
    },
    {
      id: "Transition.theme.defaults",
      says: "a theme's defaultProps of Transition fill the props a Transition is given none of, and its own win",
      about: "export Transition",
      fixture: fixture("Box", {}),
      assert: ({ beside, container }) => {
        const components = { Transition: { defaultProps: { keepMounted: true } } };
        const provider = { props: { theme: { components } } };
        beside({ ...hiddenTransition(), provider });
        expect(container.textContent, "with the theme's keepMounted").toBe("Content");
        beside({ ...hiddenTransition({ keepMounted: false }), provider });
        expect(container.textContent, "with the caller's keepMounted beside it").toBe("Content");
      },
      status: "holds",
      decision: "Q505",
    },
    {
      id: "Transition.mounted.shown",
      says: "a Transition given mounted renders its child, shown, and calls no handler",
      about: "prop mounted",
      fixture: transition({ mounted: true }),
      assert: async ({ root, beside }) => {
        const calls = heard(opacityOf(root));
        expect(root.textContent, "the child").toBe("Content");
        expect(root.checkVisibility(), "shown").toBe(true);
        expect(root.style.opacity, "in its in styles").toBe("1");
        await withTimersByHand(async (allRun) => {
          beside(transition({ mounted: true }));
          await allRun();
        });
        expect(calls, "the handlers").toEqual([]);
      },
      status: "holds",
    },
    {
      id: "Transition.mounted.hidden",
      says: "a Transition given mounted={false} renders nothing",
      about: "prop mounted",
      fixture: fixture("Box", {}, [fixture("Transition", { mounted: false }, styledChild)]),
      assert: ({ root }) => {
        expect(root.childElementCount, "the child").toBe(0);
      },
      status: "holds",
    },
    {
      id: "Transition.mounted.removed-after-exit",
      says: "a Transition no longer mounted removes its child once its exit has ended, and not before",
      about: "prop onExited",
      fixture: transition({ mounted: true }),
      assert: async ({ root, update }) => {
        const calls = heard(() => (root.isConnected ? "in the document" : "removed"));
        update({ mounted: false });
        expect(root.isConnected, "in the document as the exit starts").toBe(true);
        await hears(calls, ["onExit in the document", "onExited in the document"]);
        await vi.waitFor(() => expect(root.isConnected, "in the document").toBe(false));
      },
      status: "holds",
    },
    {
      id: "Transition.keep-mounted.hidden",
      says: "a Transition given mounted={false} and keepMounted keeps its child in the document, hidden",
      about: "prop keepMounted",
      fixture: transition(keptHidden),
      assert: ({ root }) => {
        expect(root.textContent, "the child").toBe("Content");
        expect(root.checkVisibility(), "shown").toBe(false);
      },
      status: "holds",
    },
    {
      id: "Transition.children.style",
      says: "a Transition with keepMounted renders its child once, and the style it hands the child follows the enter and the exit",
      about: "prop children",
      fixture: transition(keptHidden),
      assert: async ({ root, container, update }) => {
        const calls = heard(visibilityOf(root));
        update({ mounted: true });
        await hears(calls, ["onEnter shown", "onEntered shown"]);
        update({ mounted: false });
        await hears(calls, ["onEnter shown", "onEntered shown", "onExit shown", "onExited shown"]);
        await vi.waitFor(() => expect(root.checkVisibility(), "shown").toBe(false));
        expect(container.contains(root), "the same child").toBe(true);
      },
      status: "holds",
    },
    {
      id: "Transition.transition.default",
      says: "a Transition with no transition given fades: it transitions opacity alone",
      about: "prop transition",
      fixture: transition({ mounted: true }),
      assert: ({ root }) => {
        expect(root.style.transitionProperty, "transition-property").toBe("opacity");
        expect(root.style.transform, "transform").toBe("");
      },
      status: "holds",
    },
    {
      id: "Transition.transition.in",
      says: "a shown Transition rests at the in styles of the transition it names, for each of the 21 names",
      about: "prop transition",
      fixture: transition(keptShown),
      assert: (rendered) => {
        const { found, wanted } = eachLook(rendered, 0);
        expect(found, "name, opacity, transform, origin").toEqual(wanted);
      },
      status: "holds",
    },
    {
      id: "Transition.transition.out",
      says: "an exiting Transition goes to the out styles of the transition it names, for each of the 21 names",
      about: "prop transition",
      fixture: transition({ ...keptShown, exitDuration: never }),
      assert: async (rendered) => {
        const calls = heard(opacityOf(rendered.root));
        rendered.update({ mounted: false });
        await hears(calls, ["onExit at 0"]);
        const { found, wanted } = eachLook(rendered, 1);
        expect(found, "name, opacity, transform, origin").toEqual(wanted);
      },
      status: "holds",
    },
    {
      id: "Transition.transition.custom",
      says: "a Transition takes the styles of a transition: in while shown, out while hidden, common in both, and the properties it transitions",
      about: "prop transition",
      fixture: transition({ ...keptShown, transition: custom, exitDuration: never }),
      assert: async ({ root, update }) => {
        const { style } = root;
        const seen = () =>
          [style.opacity, style.color, style.transformOrigin, style.transitionProperty].join("; ");
        const calls = heard(seen);
        const both = "10px 20px; opacity, color";
        expect(seen().replace(" 0px;", ";"), "shown").toBe(`1; rgb(1, 2, 3); ${both}`);
        update({ mounted: false });
        await vi.waitFor(() =>
          expect(
            calls.map((call) => call.replace(" 0px;", ";")),
            "exiting",
          ).toEqual([`onExit 0.25; rgb(4, 5, 6); ${both}`]),
        );
      },
      status: "holds",
    },
    {
      id: "Transition.transition.unknown",
      says: "a transition the table does not name gives the child no style and throws nothing",
      about: "prop transition",
      fixture: unbuilt("Transition", { mounted: true, transition: "spin" }, styledChild),
      assert: ({ root }) => {
        expect(root.style.length, "the child's declarations").toBe(0);
        expect(root.checkVisibility(), "shown").toBe(true);
      },
      status: "holds",
    },
    {
      id: "Transition.duration.default",
      says: "a Transition with no duration given takes 250 milliseconds",
      about: "prop duration",
      fixture: fixture("Transition", { mounted: true }, styledChild),
      assert: ({ root }) => {
        expect(root.style.transitionDuration, "transition-duration").toBe("250ms");
      },
      status: "holds",
    },
    {
      id: "Transition.duration.declared",
      says: "the child declares the duration of the side it shows: duration while shown, also when it changes, and exitDuration while it exits",
      about: "prop duration",
      fixture: transition({ ...keptShown, duration: 90, exitDuration: 70 }),
      assert: async ({ root, update }) => {
        const calls = heard(() => root.style.transitionDuration);
        expect(root.style.transitionDuration, "shown").toBe("90ms");
        update({ duration: 80 });
        expect(root.style.transitionDuration, "shown, changed").toBe("80ms");
        update({ mounted: false });
        await hears(calls, ["onExit 70ms", "onExited 70ms"]);
      },
      status: "holds",
    },
    {
      id: "Transition.duration.waited",
      says: "a Transition waits its duration from onEnter to onEntered",
      about: "prop duration",
      fixture: transition({ ...keptHidden, duration: 200 }),
      assert: async ({ update }) => {
        const times: number[] = [];
        const calls = heard(() => {
          times.push(performance.now());
          return "called";
        });
        update({ mounted: true });
        await hears(calls, ["onEnter called", "onEntered called"]);
        const [started = 0, ended = 0] = times;
        expect(ended - started, "milliseconds").toBeGreaterThan(195);
      },
      status: "holds",
    },
    {
      id: "Transition.exit-duration.default",
      says: "a Transition with no exitDuration given exits over its duration",
      about: "prop exitDuration",
      fixture: transition({ ...keptShown, duration: 90 }),
      assert: async ({ root, update }) => {
        const calls = heard(() => root.style.transitionDuration);
        update({ mounted: false });
        await hears(calls, ["onExit 90ms", "onExited 90ms"]);
      },
      status: "holds",
    },
    {
      id: "Transition.duration.zero",
      says: "a Transition of duration 0 shows and hides its child in the update that changes mounted, with no styles, and calls both handlers before the next frame",
      about: "prop duration",
      fixture: transition({ ...keptHidden, duration: 0 }),
      assert: async ({ root, update }) => {
        const calls = heard(visibilityOf(root));
        update({ mounted: true });
        expect(root.style.length, "the child's declarations").toBe(0);
        await Promise.resolve();
        expect(calls, "the handlers of the enter").toEqual(["onEnter shown", "onEntered shown"]);
        calls.length = 0;
        update({ mounted: false });
        expect(root.checkVisibility(), "shown").toBe(false);
        await Promise.resolve();
        expect(calls, "the handlers of the exit").toEqual(["onExit hidden", "onExited hidden"]);
      },
      status: "holds",
    },
    {
      id: "Transition.timing.default",
      says: "a Transition given no timing function, or an empty one, declares the library's",
      about: "prop timingFunction",
      fixture: fixture("Box", {}, [
        fixture("Transition", { mounted: true }, styledChild),
        fixture("Transition", { mounted: true, timingFunction: "" }, styledChild),
      ]),
      assert: ({ root }) => {
        const [bare, empty] = [...root.children].map((child) =>
          child instanceof HTMLElement ? child.style.transitionTimingFunction : undefined,
        );
        expect(bare, "with none given").toMatch(/^var\(/);
        expect(empty, "with an empty one").toBe(bare);
      },
      status: "holds",
    },
    {
      id: "Transition.timing.given",
      says: "a Transition declares the timing function it is given",
      about: "prop timingFunction",
      fixture: transition({ mounted: true, timingFunction: "ease-in" }),
      assert: ({ root }) => {
        expect(root.style.transitionTimingFunction, "timing function").toBe("ease-in");
      },
      status: "holds",
    },
    {
      id: "Transition.phases.enter",
      says: "a Transition that enters shows its child in its out styles, calls onEnter and moves it to its in styles",
      about: "prop onEnter",
      fixture: transition(keptHidden),
      assert: async ({ root, update }) => {
        const calls = heard(opacityOf(root));
        update({ mounted: true });
        expect(root.checkVisibility(), "shown in the update").toBe(false);
        await vi.waitFor(() => expect(calls[0], "the first handler").toBe("onEnter at 0"));
        await vi.waitFor(() => expect(root.style.opacity, "opacity").toBe("1"));
      },
      status: "holds",
    },
    {
      id: "Transition.phases.entered",
      says: "a Transition calls onEntered once, after onEnter, with its child in its in styles",
      about: "prop onEntered",
      fixture: transition(keptHidden),
      assert: async ({ root, update }) => {
        const calls = heard(opacityOf(root));
        await withTimersByHand(async (allRun) => {
          update({ mounted: true });
          await allRun();
        });
        expect(calls, "the handlers").toEqual(["onEnter at 0", "onEntered at 1"]);
      },
      status: "holds",
    },
    {
      id: "Transition.phases.exit",
      says: "a Transition that exits moves its child to its out styles, calls onExit and, at the end, onExited",
      about: "prop onExit",
      fixture: transition(keptShown),
      assert: async ({ root, update }) => {
        const calls = heard(opacityOf(root));
        update({ mounted: false });
        expect(root.style.opacity, "opacity in the update").toBe("1");
        await hears(calls, ["onExit at 0", "onExited at 0"]);
      },
      status: "holds",
    },
    {
      id: "Transition.delay.enter",
      says: "a Transition waits enterDelay, its child hidden, before it enters",
      about: "prop enterDelay",
      fixture: transition({ ...keptHidden, enterDelay: delay }),
      assert: async ({ root, update }) => {
        const calls = heard(waitedFor(delay));
        update({ mounted: true });
        expect(root.checkVisibility(), "shown").toBe(false);
        await hears(calls, ["onEnter after", "onEntered after"]);
        expect(root.checkVisibility(), "shown").toBe(true);
      },
      status: "holds",
    },
    {
      id: "Transition.delay.exit",
      says: "a Transition waits exitDelay, its child in its in styles, before it exits",
      about: "prop exitDelay",
      fixture: transition({ ...keptShown, exitDelay: delay }),
      assert: async ({ root, update }) => {
        const calls = heard(waitedFor(delay));
        update({ mounted: false });
        expect(root.style.opacity, "opacity").toBe("1");
        await hears(calls, ["onExit after", "onExited after"]);
      },
      status: "holds",
    },
    {
      id: "Transition.delay.instant",
      says: "a Transition that exits in no time after a delay leaves its child in its in styles until the delay ends, then hides it and calls both handlers",
      about: "prop exitDelay",
      fixture: transition({ ...keptShown, exitDuration: 0, exitDelay: 60 }),
      assert: async ({ root, update }) => {
        const calls = heard(() => `at ${root.style.opacity} over ${root.style.transitionDuration}`);
        update({ mounted: false });
        await hears(calls, ["onExit at 1 over 60ms", "onExited at 1 over 60ms"]);
        await vi.waitFor(() => expect(root.checkVisibility(), "shown").toBe(false));
      },
      status: "holds",
    },
    {
      id: "Transition.interrupt.flip-back",
      says: "a Transition whose mounted flips back before its child moved leaves the child as it was and calls no handler",
      about: "prop mounted",
      fixture: transition({ ...keptHidden, enterDelay: 30 }),
      assert: async ({ root, update }) => {
        const calls = heard(opacityOf(root));
        await withTimersByHand(async (allRun) => {
          update({ mounted: true });
          update({ mounted: false });
          await allRun();
        });
        expect(calls, "the handlers").toEqual([]);
        expect(root.checkVisibility(), "shown").toBe(false);
      },
      status: "holds",
    },
    {
      id: "Transition.interrupt.reverse",
      says: "a Transition mounted again while it exits enters again and never calls the onExited it did not reach",
      about: "prop onExited",
      fixture: transition({ ...keptShown, exitDuration: 1000 }),
      assert: async ({ root, update }) => {
        const calls = heard(opacityOf(root));
        update({ mounted: false });
        await hears(calls, ["onExit at 0"]);
        update({ mounted: true });
        await hears(calls, ["onExit at 0", "onEnter at 0", "onEntered at 1"]);
      },
      status: "holds",
    },
    {
      id: "Transition.lifecycle.removed",
      says: "a Transition that leaves the page while it runs calls no more handlers, also when its own onEnter takes it away",
      about: "prop onEntered",
      fixture: transition(keptHidden),
      assert: async ({ root, update, leave }) => {
        const calls = heard(() => {
          leave();
          return root.isConnected ? "in the document" : "removed";
        });
        await withTimersByHand(async (allRun) => {
          update({ mounted: true });
          await allRun();
        });
        expect(calls, "the handlers").toEqual(["onEnter removed"]);
      },
      status: "holds",
    },
    {
      id: "Transition.env.test",
      says: "a Transition under env test shows and hides its child in the update that changes mounted, with no styles and no delay",
      about: "prop mounted",
      fixture: {
        ...transition({ ...keptHidden, enterDelay: never, exitDelay: never }),
        provider: { props: { env: "test" } },
      },
      assert: ({ root, update }) => {
        update({ mounted: true });
        expect(root.checkVisibility(), "shown").toBe(true);
        expect(root.style.length, "the child's declarations").toBe(0);
        update({ mounted: false });
        expect(root.checkVisibility(), "shown").toBe(false);
      },
      status: "holds",
    },
    {
      id: "Transition.env.handlers",
      says: "a Transition under env test calls its handlers before the next frame, whatever its delay and its duration",
      about: "prop onEnter",
      fixture: {
        ...transition({ ...keptHidden, duration: never, enterDelay: never }),
        provider: { props: { env: "test" } },
      },
      assert: async ({ root, update }) => {
        const calls = heard(visibilityOf(root));
        update({ mounted: true });
        await Promise.resolve();
        expect(calls, "the handlers").toEqual(["onEnter shown", "onEntered shown"]);
      },
      status: "holds",
    },
    {
      id: "Transition.reduced-motion.followed",
      says: "a Transition where the user asks for reduced motion shows and hides its child with no styles, and calls its handlers before the next frame",
      about: "prop duration",
      media: { reducedMotion: true },
      fixture: transition(keptHidden),
      assert: async ({ root, update }) => {
        const calls = heard(visibilityOf(root));
        update({ mounted: true });
        expect(root.style.length, "the child's declarations").toBe(0);
        await Promise.resolve();
        expect(calls, "the handlers").toEqual(["onEnter shown", "onEntered shown"]);
      },
      status: "holds",
    },
  ],
};
