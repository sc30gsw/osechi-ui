import { expect, vi } from "vite-plus/test";
import { handedOnEntriesOf } from "#/spec/button-members.ts";
import { atRest, fixture, inTheBrowser, unbuilt } from "#/spec/fixtures.ts";
import type {
  FunctionEntry,
  FunctionSpec,
  Props,
  PropsOf,
  Reference,
  Rendered,
} from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

const reference = {
  props: [
    "onConfirm",
    "holdDuration",
    "hint",
    "pendingLabel",
    "doneLabel",
    "failedLabel",
    "status",
    "resetAfter",
    "onError",
    "onClick",
    "autoContrast",
    "children",
    "color",
    "disabled",
    "fullWidth",
    "gradient",
    "justify",
    "leftSection",
    "loaderProps",
    "radius",
    "rightSection",
    "size",
    "variant",
  ],
  parts: ["root", "inner", "label", "section", "messages", "message", "icons", "icon", "loader"],
  variables: [],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

type HoldConfirmEntry = FunctionEntry<typeof reference>;
type Given = PropsOf<"HoldConfirm">;

const {
  renderRoot: _renderRoot,
  vars: _vars,
  "static varsResolver": _varsResolver,
  ...sharedStatuses
} = layoutStatuses;

const label = "Delete";
const hint = "Hold to delete";

const button = (props: Partial<Given> = {}) =>
  fixture("HoldConfirm", { hint, onConfirm: () => undefined, ...props }, label);

const unbuiltButton = (props: Props) =>
  unbuilt("HoldConfirm", { hint, onConfirm: () => undefined, leftSection: "$", ...props }, label);

const pendingButton = (props: Props) => unbuiltButton({ status: "pending", ...props });

type Hands = {
  readonly pass: (ms: number) => Promise<unknown>;
  readonly pointer: (type: string, init?: PointerEventInit) => void;
  readonly key: (type: "keydown" | "keyup", key: string) => KeyboardEvent;
  readonly press: () => Promise<unknown>;
  readonly hold: (ms: number) => Promise<unknown>;
};

async function withHands(root: HTMLElement, use: (hands: Hands) => Promise<void>): Promise<void> {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] });
  const pass = (ms: number) => vi.advanceTimersByTimeAsync(ms);
  const pointer = (type: string, init: PointerEventInit = {}) => {
    root.dispatchEvent(
      new PointerEvent(type, {
        bubbles: true,
        buttons: type === "pointerup" ? 0 : 1,
        cancelable: true,
        isPrimary: true,
        pointerId: 1,
        pointerType: "mouse",
        ...init,
      }),
    );
  };
  const key = (type: "keydown" | "keyup", name: string) => {
    const event = new KeyboardEvent(type, { bubbles: true, cancelable: true, key: name });
    root.dispatchEvent(event);
    return event;
  };
  try {
    await use({
      pass,
      pointer,
      key,
      press: () => {
        root.click();
        return pass(0);
      },
      hold: async (ms) => {
        pointer("pointerdown");
        await pass(ms);
        pointer("pointerup");
        return pass(0);
      },
    });
  } finally {
    vi.useRealTimers();
  }
}

const wordsInParts = () => [
  "Pay ",
  inTheBrowser(() => Object.assign(document.createElement("span"), { textContent: "now" })),
  " please",
];

const shownText = (root: HTMLElement) => root.querySelector("[data-shown]")?.textContent;
const statusOf = (root: HTMLElement) => root.dataset.status;

const spoken = () =>
  [...document.querySelectorAll("[aria-live]")].map(({ textContent }) => textContent).join("");

const descriptionOf = (root: HTMLElement) =>
  (root.getAttribute("aria-describedby") ?? "")
    .split(" ")
    .map((id) => document.getElementById(id)?.textContent)
    .join(" ");

const handed = (
  rendered: Rendered,
  props: Partial<Given>,
  use: (hands: Hands) => Promise<void>,
) => {
  rendered.update(props);
  return withHands(rendered.root, use);
};

const pressEntries: HoldConfirmEntry[] = [
  {
    id: "HoldConfirm.holdDuration.pointer",
    says: "a pointer that holds the button for 1000 ms calls onConfirm once, and one that lets go 1 ms before calls nothing",
    about: "prop holdDuration",
    fixture: button(),
    assert: async (rendered) => {
      const onConfirm = vi.fn<() => void>();
      await handed(rendered, { onConfirm }, async ({ hold, pass, pointer }) => {
        await hold(999);
        expect(onConfirm, "999 ms").not.toHaveBeenCalled();
        pointer("pointerdown");
        await pass(1000);
        expect(onConfirm, "1000 ms, before the release").toHaveBeenCalledOnce();
        await pass(5000);
        expect(onConfirm, "held on").toHaveBeenCalledOnce();
      });
    },
    status: "holds",
  },
  {
    id: "HoldConfirm.holdDuration.length",
    says: "holdDuration sets how long the button is held",
    about: "prop holdDuration",
    fixture: button({ holdDuration: 300 }),
    assert: async (rendered) => {
      const onConfirm = vi.fn<() => void>();
      await handed(rendered, { onConfirm }, async ({ hold }) => {
        await hold(299);
        expect(onConfirm, "299 ms").not.toHaveBeenCalled();
        await hold(300);
        expect(onConfirm, "300 ms").toHaveBeenCalledOnce();
      });
    },
    status: "holds",
  },
  ...[" ", "Enter"].map((name): HoldConfirmEntry => ({
    id: `HoldConfirm.onConfirm.held-${name === " " ? "space" : "enter"}`,
    says: `holding ${name === " " ? "Space" : name} for 1000 ms calls onConfirm, and the page does not scroll under it`,
    about: "prop onConfirm",
    fixture: button(),
    assert: async (rendered) => {
      const onConfirm = vi.fn<() => void>();
      await handed(rendered, { onConfirm }, async ({ key, pass }) => {
        expect(key("keydown", name).defaultPrevented, "prevents the default").toBe(true);
        await pass(1000);
        key("keyup", name);
        expect(onConfirm).toHaveBeenCalledOnce();
      });
    },
    status: "holds",
  })),
  {
    id: "HoldConfirm.onConfirm.ended-hold",
    says: "Escape, the loss of focus and a pointer that leaves the button each end a hold, with no call and no hint",
    about: "prop onConfirm",
    fixture: button(),
    assert: async (rendered) => {
      const onConfirm = vi.fn<() => void>();
      const { root } = rendered;
      await handed(rendered, { onConfirm }, async ({ key, pass, pointer }) => {
        const ends = {
          Escape: () => key("keydown", "Escape"),
          "the loss of focus": () => root.dispatchEvent(new FocusEvent("blur")),
          "a move off it": () => pointer("pointermove", { clientX: -20, clientY: -20 }),
        };
        for (const [name, end] of Object.entries(ends)) {
          pointer("pointerdown");
          await pass(500);
          expect(root.hasAttribute("data-holding"), `before ${name}`).toBe(true);
          end();
          expect(root.hasAttribute("data-holding"), `after ${name}`).toBe(false);
          await pass(1000);
          expect(shownText(root), name).toBe(label);
        }
        expect(onConfirm).not.toHaveBeenCalled();
      });
    },
    status: "holds",
  },
  {
    id: "HoldConfirm.onConfirm.drift",
    says: "a pointer that drifts across the button while it holds still confirms, and one that leaves, comes back and lets go shows no hint",
    about: "prop onConfirm",
    fixture: button(),
    assert: async (rendered) => {
      const onConfirm = vi.fn<() => void>();
      const { root } = rendered;
      const { left, right, top } = root.getBoundingClientRect();
      const start = { clientX: left + 2, clientY: top + 2 };
      await handed(rendered, { onConfirm }, async ({ pass, pointer }) => {
        pointer("pointerdown", start);
        pointer("pointermove", { clientX: right + 1, clientY: start.clientY });
        pointer("pointermove", start);
        pointer("pointerup", start);
        root.dispatchEvent(
          new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1, ...start }),
        );
        await pass(1000);
        expect([shownText(root), onConfirm.mock.calls.length]).toEqual([label, 0]);

        pointer("pointerdown", start);
        pointer("pointermove", { clientX: right - 2, clientY: start.clientY });
        await pass(1000);
        expect(onConfirm).toHaveBeenCalledTimes(1);
      });
    },
    status: "holds",
  },
  {
    id: "HoldConfirm.onConfirm.swallowed-click",
    says: "a press that leaves the button, before or after it confirms, clicks nothing around it, and the next press does",
    about: "prop onConfirm",
    fixture: button(),
    assert: async (rendered) => {
      const { root } = rendered;
      const around = root.parentElement as HTMLElement;
      const onClick = vi.fn<() => void>();
      around.addEventListener("click", onClick);
      const { left, right, top } = root.getBoundingClientRect();
      const inside = { clientX: left + 20, clientY: top + 2 };
      const outside = { clientX: right + 20, clientY: top + 2 };
      const clickAround = () =>
        around.dispatchEvent(
          new PointerEvent("click", { bubbles: true, cancelable: true, detail: 1, pointerId: 1 }),
        );
      await handed(rendered, {}, async ({ pass, pointer }) => {
        for (const heldFor of [100, 1000]) {
          pointer("pointerdown", inside);
          await pass(heldFor);
          pointer("pointermove", outside);
          pointer("pointerup", outside);
          clickAround();
          await pass(0);
        }
        expect(onClick).not.toHaveBeenCalled();
        clickAround();
        expect(onClick).toHaveBeenCalledTimes(1);
      });
      around.removeEventListener("click", onClick);
    },
    status: "holds",
  },
  {
    id: "HoldConfirm.onConfirm.tremor",
    says: "a pointer that trembles at the very edge of the button still confirms",
    about: "prop onConfirm",
    fixture: button(),
    assert: async (rendered) => {
      const onConfirm = vi.fn<() => void>();
      const { left, top } = rendered.root.getBoundingClientRect();
      await handed(rendered, { onConfirm }, async ({ pass, pointer }) => {
        pointer("pointerdown", { clientX: left + 1, clientY: top + 10 });
        pointer("pointermove", { clientX: left - 2, clientY: top + 11 });
        await pass(1000);
        expect(onConfirm).toHaveBeenCalledTimes(1);
      });
    },
    status: "holds",
  },
  {
    id: "HoldConfirm.onConfirm.shortest-pending",
    says: "an action that is over at once still shows pending for 300 ms",
    about: "prop onConfirm",
    fixture: button(),
    assert: async (rendered) => {
      const { root } = rendered;
      await handed(rendered, {}, async ({ hold, pass }) => {
        await hold(1000);
        await pass(299);
        expect(statusOf(root)).toBe("pending");
        await pass(1);
        expect(statusOf(root)).toBe("done");
      });
    },
    status: "holds",
  },
  {
    id: "HoldConfirm.hint.short-press",
    says: "a short press shows the hint and reads it out, and a second one between 500 ms and 3000 ms later confirms",
    about: "prop hint",
    fixture: button({ resetAfter: Infinity }),
    assert: async (rendered) => {
      const onConfirm = vi.fn<() => void>();
      const { root } = rendered;
      await handed(rendered, { onConfirm }, async ({ pass, press }) => {
        await press();
        expect(shownText(root), "after a short press").toBe(hint);
        await pass(200);
        expect(spoken(), "read out").toContain(hint);
        await press();
        expect(onConfirm, "a double press").not.toHaveBeenCalled();
        await pass(2799);
        expect(shownText(root), "2999 ms").toBe(hint);
        await pass(1);
        expect(shownText(root), "3000 ms").toBe(label);
        await press();
        await pass(500);
        await press();
        expect(onConfirm, "a second press").toHaveBeenCalledOnce();
      });
    },
    status: "holds",
  },
  {
    id: "HoldConfirm.onConfirm.second-press-once",
    says: "once a second press has confirmed, the button waits for no other one: a refused action shows failedLabel, and the next short press shows the hint",
    about: "prop hint",
    fixture: button({ failedLabel: "Not deleted" }),
    assert: async (rendered) => {
      const { root } = rendered;
      const onConfirm = vi.fn<() => Promise<never>>(() => Promise.reject(new Error("refused")));
      await handed(rendered, { onConfirm, onError: () => undefined }, async ({ pass, press }) => {
        await press();
        await pass(600);
        await press();
        await pass(300);
        expect(shownText(root), "refused").toBe("Not deleted");
        await pass(600);
        await press();
        expect(shownText(root), "the next short press").toBe(hint);
        expect(onConfirm).toHaveBeenCalledOnce();
      });
    },
    status: "holds",
  },
  {
    id: "HoldConfirm.failedLabel.read-once",
    says: "a failure is read out once: when the hint of a later short press goes, failedLabel shows again and is not read again",
    about: "prop failedLabel",
    fixture: button({ failedLabel: "Not deleted" }),
    assert: async (rendered) => {
      const onConfirm = () => Promise.reject(new Error("no answer"));
      await handed(
        rendered,
        { onConfirm, onError: () => undefined },
        async ({ hold, pass, press }) => {
          await hold(1000);
          await pass(600);
          expect(spoken(), "when it fails").toBe("Not deleted");
          await press();
          await pass(600);
          expect(spoken(), "after a short press").toBe(hint);
          await pass(3000);
          expect(shownText(rendered.root), "when the hint has gone").toBe("Not deleted");
          expect(spoken(), "when the hint has gone").not.toContain("Not deleted");
        },
      );
    },
    status: "holds",
  },
  {
    id: "HoldConfirm.failedLabel.given-by-the-app",
    says: "a failure that the app gives while the hint shows is read out",
    about: "prop failedLabel",
    fixture: button({ failedLabel: "Not deleted", status: "idle" }),
    assert: async (rendered) => {
      const onConfirm = () => rendered.update({ status: "failed" });
      await handed(rendered, { onConfirm }, async ({ pass, press }) => {
        await press();
        await pass(600);
        expect(spoken(), "after a short press").toBe(hint);
        await press();
        await pass(600);
        expect([shownText(rendered.root), spoken()]).toEqual(["Not deleted", "Not deleted"]);
      });
    },
    status: "holds",
  },
  {
    id: "HoldConfirm.hint.element",
    says: "hint takes an element, whose text describes the button and is read out after a short press",
    about: "prop hint",
    fixture: button({
      hint: inTheBrowser(() => Object.assign(document.createElement("em"), { textContent: hint })),
    }),
    assert: async (rendered) => {
      const { root } = rendered;
      expect(descriptionOf(root)).toBe(hint);
      await handed(rendered, {}, async ({ pass, press }) => {
        await press();
        expect(root.querySelector("[data-shown] em")?.textContent).toBe(hint);
        await pass(200);
        expect(spoken()).toContain(hint);
      });
    },
    status: "holds",
  },
  {
    id: "HoldConfirm.hint.empty",
    says: "a hint that says nothing describes nothing, and a short press leaves the label",
    about: "prop hint",
    fixture: button({ hint: undefined }),
    assert: async (rendered) => {
      const { root } = rendered;
      expect(root.getAttribute("aria-describedby")).toBeNull();
      await handed(rendered, {}, async ({ press }) => {
        await press();
        expect(shownText(root)).toBe(label);
      });
    },
    status: "holds",
  },
  {
    id: "HoldConfirm.hint.description",
    says: "the button is described by the hint beside the app's own description, but not while the hint is its name",
    about: "prop hint",
    fixture: button(),
    assert: async (rendered) => {
      const { root } = rendered;
      expect(descriptionOf(root), "at rest").toBe(hint);
      rendered.update({ "aria-describedby": "of-the-app" });
      expect(root.getAttribute("aria-describedby")?.split(" "), "with the app's own").toHaveLength(
        2,
      );
      await withHands(root, async ({ press }) => {
        await press();
        expect(root.getAttribute("aria-describedby"), "while the hint shows").toBe("of-the-app");
      });
    },
    status: "holds",
  },
  {
    id: "HoldConfirm.disabled.no-press",
    says: "a disabled button takes no hold and no short press",
    about: "prop disabled",
    fixture: button({ disabled: true }),
    assert: async (rendered) => {
      const onConfirm = vi.fn<() => void>();
      await handed(rendered, { onConfirm }, async ({ hold, press }) => {
        await hold(1000);
        await press();
        expect(onConfirm).not.toHaveBeenCalled();
        expect(shownText(rendered.root)).toBe(label);
      });
    },
    status: "holds",
  },
  {
    id: "HoldConfirm.disabled.data-disabled",
    says: "a button with data-disabled takes no hold and no second press",
    about: "prop disabled",
    fixture: unbuiltButton({ "data-disabled": true }),
    assert: async (rendered) => {
      const onConfirm = vi.fn<() => void>();
      await handed(rendered, { onConfirm }, async ({ hold, pass, press }) => {
        await hold(1000);
        await press();
        expect(shownText(rendered.root)).toBe(label);
        await pass(600);
        await press();
        expect(onConfirm).not.toHaveBeenCalled();
      });
    },
    status: "holds",
  },
  {
    id: "HoldConfirm.root.never-submits",
    says: "the button is never a submit button, so a short press in a form sends nothing",
    about: "prop hint",
    fixture: button(),
    assert: ({ root }) => {
      expect(root.getAttribute("type")).toBe("button");
    },
    status: "holds",
  },
];

const labelled = {
  pendingLabel: "Deleting",
  doneLabel: "Deleted",
  failedLabel: "Not deleted",
} as const;

const statusEntries: HoldConfirmEntry[] = [
  {
    id: "HoldConfirm.onConfirm.pending-then-done",
    says: "while the promise of onConfirm is on its way the button is pending, busy and disabled, and takes no press; once it lands it is done for 2000 ms, then rests",
    about: "prop resetAfter",
    fixture: button(labelled),
    assert: async (rendered) => {
      const { root } = rendered;
      const call = Promise.withResolvers<void>();
      const onConfirm = vi.fn<() => Promise<void>>(() => call.promise);
      await handed(rendered, { onConfirm }, async ({ hold, pass, pointer, press }) => {
        await hold(1000);
        expect(statusOf(root)).toBe("pending");
        expect([root.ariaBusy, root.ariaDisabled], "busy and disabled").toEqual(["true", "true"]);
        expect(root.matches(":disabled"), "keeps the focus").toBe(false);
        pointer("pointerdown");
        expect(root.hasAttribute("data-holding"), "held while pending").toBe(false);
        await pass(1000);
        pointer("pointerup");
        await press();
        expect(onConfirm, "pressed while pending").toHaveBeenCalledOnce();
        call.resolve();
        await pass(0);
        expect([statusOf(root), root.ariaBusy, root.ariaDisabled]).toEqual(["done", null, "true"]);
        await pass(1999);
        expect(statusOf(root), "1999 ms").toBe("done");
        await pass(1);
        expect([statusOf(root), root.ariaDisabled], "2000 ms").toEqual(["idle", null]);
      });
    },
    status: "holds",
  },
  {
    id: "HoldConfirm.resetAfter.infinity",
    says: "resetAfter Infinity keeps the button done",
    about: "prop resetAfter",
    fixture: button({ resetAfter: Infinity }),
    assert: ({ root }) =>
      withHands(root, async ({ hold, pass }) => {
        await hold(1000);
        await pass(60_000);
        expect(statusOf(root)).toBe("done");
      }),
    status: "holds",
  },
  {
    id: "HoldConfirm.doneLabel.read-once",
    says: "each given label takes the place of the label and is read out once",
    about: "prop pendingLabel",
    fixture: button(labelled),
    assert: async (rendered) => {
      const { root } = rendered;
      const call = Promise.withResolvers<void>();
      await handed(rendered, { onConfirm: () => call.promise }, async ({ hold, pass }) => {
        await hold(1000);
        await pass(200);
        expect([shownText(root), spoken()]).toEqual(["Deleting", "Deleting"]);
        call.resolve();
        await pass(200);
        expect([shownText(root), spoken()]).toEqual(["Deleted", "Deleted"]);
      });
    },
    status: "holds",
  },
  {
    id: "HoldConfirm.doneLabel.icon-without",
    says: "without a label for a status an icon takes its place, and the button keeps its name",
    about: "prop doneLabel",
    fixture: button(),
    assert: async ({ root, update, all }) => {
      for (const status of ["pending", "done", "failed"] as const) {
        update({ status });
        await atRest();
        expect(shownText(root), status).toBe("");
        expect(
          all(status === "pending" ? { part: "loader" } : { part: "icon" }).filter(
            (mark) => status === "pending" || mark.closest("[data-shown]") !== null,
          ),
          status,
        ).toHaveLength(1);
        const named = all({ part: "message" }).filter(
          (message) => getComputedStyle(message).visibility === "visible",
        );
        expect(named.map(({ textContent }) => textContent).join(""), status).toContain(label);
      }
    },
    status: "holds",
  },
  {
    id: "HoldConfirm.leftSection.names-the-button",
    says: "an icon that alone names the button still names it in each status, though it is not seen",
    about: "prop leftSection",
    fixture: fixture("HoldConfirm", {
      hint,
      onConfirm: () => undefined,
      leftSection: inTheBrowser(() =>
        Object.assign(document.createElement("span"), { role: "img", ariaLabel: "Delete" }),
      ),
    }),
    assert: async ({ root, update }) => {
      const icon = root.querySelector('[role="img"]');
      for (const status of ["pending", "done", "failed"] as const) {
        update({ status });
        await atRest();
        expect(icon?.checkVisibility({ visibilityProperty: true }), status).toBe(true);
        expect(icon?.checkVisibility({ opacityProperty: true }), status).toBe(false);
      }
      update({ doneLabel: "Deleted", status: "done" });
      await atRest();
      expect(icon?.checkVisibility({ visibilityProperty: true }), "with words").toBe(false);
    },
    status: "holds",
  },
  {
    id: "HoldConfirm.hint.icon-in-the-middle",
    says: "an icon that is the whole of a message stands in the middle of its height",
    about: "prop hint",
    fixture: button({
      hint: inTheBrowser(() => {
        const icon = document.createElement("span");
        icon.style.cssText = "display: inline-block; width: 16px; height: 16px";
        return icon;
      }),
    }),
    assert: ({ root }) => {
      const message = root.querySelector('[data-message="hint"]');
      const middle = (element: Element | null | undefined) => {
        const { top, bottom } = element?.getBoundingClientRect() ?? new DOMRect();
        return (top + bottom) / 2;
      };
      expect(middle(message?.querySelector("[style]"))).toBeCloseTo(middle(message), 0);
    },
    status: "holds",
  },
  {
    id: "HoldConfirm.doneLabel.spaces",
    says: "words with an element inside keep the spaces around it",
    about: "prop doneLabel",
    fixture: button({ hint: wordsInParts(), doneLabel: wordsInParts() }),
    assert: ({ all, update }) => {
      const widths = () =>
        all({ part: "message" })
          .filter(({ dataset }) => dataset.message === "hint" || dataset.message === "done")
          .map((message) => message.getBoundingClientRect().width);
      const inParts = widths();
      update({ hint: "Pay now please", doneLabel: "Pay now please" });
      expect(inParts).toHaveLength(2);
      for (const [index, width] of widths().entries()) {
        expect(inParts[index]).toBeCloseTo(width, 0);
      }
    },
    status: "holds",
  },
  {
    id: "HoldConfirm.leftSection.one-mark",
    says: "the icons of the app and the loader, the tick or the cross never show together, and the button keeps its width",
    about: "prop leftSection",
    fixture: button(labelled),
    assert: async ({ root, update, all }) => {
      const isSeen = (element: Element) =>
        element.checkVisibility({ opacityProperty: true, visibilityProperty: true });
      const seen = () =>
        [
          ...all({ part: "icon" }),
          ...all({ part: "loader" }).flatMap(({ children }) => [...children]),
        ]
          .filter(
            (mark) => isSeen(mark) && mark.closest("[data-message]:not([data-shown])") === null,
          )
          .map(({ textContent }) => textContent);
      const sections = [
        { leftSection: "$", rightSection: undefined, place: '[data-position="left"]' },
        { leftSection: undefined, rightSection: "%", place: '[data-position="right"]' },
        { leftSection: "$", rightSection: "%", place: '[data-position="left"]' },
        { leftSection: undefined, rightSection: undefined, place: "[data-shown]" },
      ];
      for (const { place, ...given } of sections) {
        const icons = Object.values(given).filter((icon) => icon !== undefined);
        update({ ...given, status: "idle" });
        await atRest();
        const width = root.offsetWidth;
        expect(seen(), "idle").toEqual(icons);
        for (const status of ["pending", "done", "failed"] as const) {
          update({ status });
          await atRest();
          expect(seen(), `${icons.join()} ${status}`).toEqual([""]);
          expect(root.offsetWidth, `${icons.join()} ${status}`).toBe(width);
          const marks = all({ part: "icon" }).filter((icon) => icon.querySelector("svg") !== null);
          if (status !== "pending")
            expect(marks.some((mark) => isSeen(mark) && mark.closest(place) !== null)).toBe(true);
        }
      }
    },
    status: "holds",
  },
  {
    id: "HoldConfirm.pendingLabel.loader-alone",
    says: "while the action runs the loader stands alone in the middle, and pendingLabel names the button without room of its own",
    about: "prop pendingLabel",
    fixture: button({ pendingLabel: "Deleting everything in the project", leftSection: "$" }),
    assert: async ({ root, update, at }) => {
      const width = root.offsetWidth;
      update({ status: "pending" });
      await atRest();
      const middle = (element: Element) => {
        const { left, right } = element.getBoundingClientRect();
        return (left + right) / 2;
      };
      expect(Math.abs(middle(at({ part: "loader" })) - middle(root))).toBeLessThan(1);
      expect(at({ part: "label" }).checkVisibility({ opacityProperty: true })).toBe(false);
      expect(shownText(root)).toBe("Deleting everything in the project");
      update({ pendingLabel: undefined });
      expect(root.offsetWidth).toBe(width);
    },
    status: "holds",
  },
  {
    id: "HoldConfirm.onError.called",
    says: "an error that onConfirm throws, or that its promise is refused with, reaches onError, and the button shows failedLabel until the next try",
    about: "prop onError",
    fixture: button(labelled),
    assert: async (rendered) => {
      const { root } = rendered;
      const thrown = new Error("thrown");
      const refused = new Error("refused");
      const onError = vi.fn<(error: unknown) => void>();
      const onConfirm = vi
        .fn<() => unknown>()
        .mockImplementationOnce(() => {
          throw thrown;
        })
        .mockImplementationOnce(() => Promise.reject(refused));
      await handed(rendered, { onConfirm, onError }, async ({ hold, pass }) => {
        await hold(1000);
        expect(onError).toHaveBeenLastCalledWith(thrown);
        await pass(60_000);
        expect([statusOf(root), shownText(root)]).toEqual(["failed", "Not deleted"]);
        await hold(1000);
        expect(onError).toHaveBeenLastCalledWith(refused);
        await pass(300);
        await hold(1000);
        await pass(300);
        expect(statusOf(root), "the third try").toBe("done");
        expect(onError).toHaveBeenCalledTimes(2);
      });
    },
    status: "holds",
  },
  {
    id: "HoldConfirm.onError.without",
    says: "without onError the page reports the error",
    about: "prop onError",
    fixture: button(),
    assert: async (rendered) => {
      const raised: unknown[] = [];
      const hear = (event: ErrorEvent) => {
        event.preventDefault();
        raised.push(event.error);
      };
      const refused = new Error("refused");
      window.addEventListener("error", hear);
      try {
        await handed(rendered, { onConfirm: () => Promise.reject(refused) }, async ({ hold }) => {
          await hold(1000);
        });
      } finally {
        window.removeEventListener("error", hear);
      }
      expect(raised).toEqual([refused]);
    },
    status: "holds",
  },
  {
    id: "HoldConfirm.status.held-by-the-app",
    says: "where the app holds status, the button shows it, and the promise of onConfirm moves nothing",
    about: "prop status",
    fixture: button({ status: "idle", ...labelled }),
    assert: async (rendered) => {
      const { root, update } = rendered;
      const onConfirm = vi.fn<() => void>();
      await handed(rendered, { onConfirm }, async ({ hold, pass }) => {
        await hold(1000);
        expect([statusOf(root), onConfirm.mock.calls.length]).toEqual(["idle", 1]);
        update({ status: "done" });
        await pass(60_000);
        expect([statusOf(root), shownText(root)]).toEqual(["done", "Deleted"]);
        await hold(1000);
        expect(onConfirm, "held while done").toHaveBeenCalledOnce();
      });
    },
    status: "holds",
  },
  {
    id: "HoldConfirm.onError.after-leaving",
    says: "a button that leaves the page while its action runs is told nothing more, and the error still reaches onError",
    about: "prop onConfirm",
    fixture: fixture("Box", {}),
    assert: async ({ beside, container }) => {
      const call = Promise.withResolvers<void>();
      const onError = vi.fn<(error: unknown) => void>();
      const shown = beside(button({ onConfirm: () => call.promise, onError }));
      const root = container.querySelector<HTMLElement>(".osechi-HoldConfirm-root");
      if (root === null) throw new Error("the fixture renders no HoldConfirm");
      await withHands(root, async ({ hold, pass }) => {
        await hold(1000);
        shown.unmount();
        call.reject(new Error("refused"));
        await pass(0);
        expect(onError).toHaveBeenCalledOnce();
      });
    },
    status: "holds",
  },
  {
    id: "HoldConfirm.messages.width",
    says: "the button is as wide in every status as at rest",
    about: "part messages",
    fixture: button(labelled),
    assert: ({ root, update }) => {
      const widthOf = () => root.getBoundingClientRect().width;
      const width = widthOf();
      for (const status of ["pending", "done", "failed"] as const) {
        update({ status });
        expect(widthOf(), status).toBe(width);
      }
    },
    status: "holds",
  },
  {
    id: "HoldConfirm.status.named-at-once",
    says: "the message of a new status is there for assistive technology at once, so the button is never without a name",
    about: "prop status",
    fixture: button(labelled),
    assert: ({ root, update }) => {
      for (const status of ["pending", "done", "failed", "idle"] as const) {
        update({ status });
        const shown = root.querySelector("[data-shown]");
        expect(shown && getComputedStyle(shown).visibility, status).toBe("visible");
      }
    },
    status: "holds",
  },
  {
    id: "HoldConfirm.status.accessible",
    says: "no status breaks an accessibility rule",
    about: "prop status",
    fixture: button(labelled),
    assert: async ({ axe, update }) => {
      for (const status of ["idle", "pending", "done", "failed"] as const) {
        update({ status });
        expect(await axe(), status).toEqual([]);
      }
    },
    status: "holds",
  },
];

const fillOf = (root: HTMLElement) => getComputedStyle(root, "::before");

const fillEntries: HoldConfirmEntry[] = [
  {
    id: "HoldConfirm.children.label",
    says: "children is the label at rest",
    about: "prop children",
    fixture: button(),
    assert: ({ root }) => {
      expect(root.innerText.trim()).toBe(label);
    },
    status: "holds",
  },
  {
    id: "HoldConfirm.root.held-at-its-edge",
    says: "a button held at its edge shrinks toward the press, so the edge stays under the pointer",
    about: "part root",
    fixture: button({ style: { "min-width": "300px" } }),
    assert: async (rendered) => {
      const { root } = rendered;
      const { left, width, top, height } = root.getBoundingClientRect();
      await handed(rendered, {}, async ({ pointer }) => {
        pointer("pointerdown", { clientX: left + 1, clientY: top + height / 2 });
        await atRest();
        const held = root.getBoundingClientRect();
        expect(held.width).toBeLessThan(width);
        expect(held.left).toBeLessThanOrEqual(left + 1);
      });
    },
    status: "holds",
  },
  {
    id: "HoldConfirm.root.fill-over-the-hold",
    says: "while the button is held its fill goes from the start to the end at one speed, for as long as the hold takes",
    about: "part root",
    fixture: button({ holdDuration: 700 }),
    assert: ({ root }) => {
      expect(fillOf(root).clipPath, "at rest").toBe("inset(0px 100% 0px 0px)");
      root.toggleAttribute("data-holding", true);
      const { transitionDuration, transitionProperty, transitionTimingFunction } = fillOf(root);
      expect([transitionDuration, transitionProperty, transitionTimingFunction]).toEqual([
        "0.7s",
        "clip-path",
        "linear",
      ]);
      root.toggleAttribute("data-holding", false);
    },
    status: "holds",
  },
  {
    id: "HoldConfirm.root.fill-in-a-group",
    says: "second in a Button.Group of either orientation the fill still covers the whole button",
    about: "part root",
    fixture: fixture("Button.Group", { "aria-label": "Actions" }, [
      fixture("Button", {}, "Keep"),
      button({ status: "done" }),
    ]),
    assert: ({ root, update }) => {
      const held = root.querySelectorAll("button")[1];
      for (const orientation of ["horizontal", "vertical"] as const) {
        update({ orientation });
        const { width, height, opacity } = fillOf(held);
        expect(Number.parseFloat(width), orientation).toBeGreaterThanOrEqual(held.clientWidth);
        expect(Number.parseFloat(height), orientation).toBeGreaterThanOrEqual(held.clientHeight);
        expect(opacity, orientation).toBe("1");
      }
    },
    status: "holds",
  },
  {
    id: "HoldConfirm.holdDuration.beside-a-style",
    says: "the fill keeps its time beside a style the app gives as text, also after the button has changed",
    about: "prop holdDuration",
    fixture: unbuiltButton({ style: "margin-top: 1rem", holdDuration: 700 }),
    assert: ({ root }) =>
      withHands(root, async ({ press }) => {
        await press();
        expect(shownText(root)).toBe(hint);
        root.toggleAttribute("data-holding", true);
        expect(fillOf(root).transitionDuration).toBe("0.7s");
        root.toggleAttribute("data-holding", false);
      }),
    status: "holds",
  },
  {
    id: "HoldConfirm.loaderProps.reaches",
    says: "loaderProps reaches the loader of the pending button",
    about: "prop loaderProps",
    fixture: button({ loaderProps: { type: "dots" }, status: "pending" }),
    assert: ({ root }) => {
      expect(root.querySelector("[data-builtin]")?.getAttribute("data-builtin")).toBe("dots");
    },
    status: "holds",
  },
  {
    id: "HoldConfirm.status.unstyled-loader",
    says: "unstyled takes the library's look off the loader too",
    about: "prop status",
    fixture: button({ unstyled: true, status: "pending" }),
    assert: ({ root }) => {
      const classes = [...(root.querySelector("[data-builtin]")?.classList ?? ["no loader"])];
      expect(classes.filter((name) => !/^(?:osechi|sx)-/.test(name))).toEqual([]);
    },
    status: "holds",
  },
  {
    id: "HoldConfirm.root.fill-right-to-left",
    says: "from right to left the fill starts at the right",
    about: "part root",
    fixture: { ...button(), pageDir: "rtl" },
    assert: ({ root }) => {
      expect(fillOf(root).clipPath).toBe("inset(0px 0px 0px 100%)");
    },
    status: "holds",
  },
  {
    id: "HoldConfirm.root.fill-reduced-motion",
    says: "under reduced motion the fill still shows how long is left, and nothing else moves",
    about: "part root",
    fixture: button({ leftSection: "$" }),
    media: { reducedMotion: true },
    assert: ({ root, all, update }) => {
      expect(fillOf(root).transitionProperty, "at rest").toBe("none");
      root.toggleAttribute("data-holding", true);
      expect(fillOf(root).transitionProperty, "held").toBe("clip-path");
      root.toggleAttribute("data-holding", false);
      update({ status: "done" });
      const moving = [...all({ part: "message" }), ...all({ part: "icon" })].map((each) => {
        const { animationName, transitionProperty } = getComputedStyle(each);
        return `${transitionProperty} ${animationName}`;
      });
      expect(new Set(moving)).toEqual(new Set(["none none"]));
    },
    status: "holds",
  },
  {
    id: "HoldConfirm.root.fill-forced-colours",
    says: "under forced colours the fill is a bar at the bottom in a colour of the system",
    about: "part root",
    fixture: button({ status: "done" }),
    media: { forcedColors: true },
    assert: ({ root, update }) => {
      const fills = (["outline", "filled", "gradient"] as const).map((variant) => {
        update({ variant });
        const { height, backgroundColor } = fillOf(root);
        return `${height} ${backgroundColor}`;
      });
      expect(fills[0]).toMatch(/^4px rgb\(/);
      expect(new Set(fills).size).toBe(1);
    },
    status: "holds",
  },
];

export const holdConfirmSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "HoldConfirm",
      reference,
      fixture: pendingButton,
      statuses: { ...sharedStatuses, "static classes": "holds" },
    }),
    ...rootPromises<typeof reference>("HoldConfirm", pendingButton),
    ...pressEntries,
    ...statusEntries,
    ...fillEntries,
    ...handedOnEntriesOf<typeof reference>({
      component: "HoldConfirm",
      member: (props) =>
        unbuilt("HoldConfirm", { hint, onConfirm: () => undefined, ...props }, label),
    }),
  ],
};
