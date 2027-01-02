import { expect, vi } from "vite-plus/test";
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
    "label",
    "hint",
    "confirmThreshold",
    "icon",
    "pendingLabel",
    "doneLabel",
    "failedLabel",
    "status",
    "resetAfter",
    "onError",
    "onClick",
    "children",
    "autoContrast",
    "color",
    "disabled",
    "fullWidth",
    "radius",
    "size",
  ],
  parts: ["root", "inner", "label", "track", "rail", "handle", "messages", "message"],
  variables: [],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

type SlideConfirmEntry = FunctionEntry<typeof reference>;
type Given = PropsOf<"SlideConfirm">;

const {
  renderRoot: _renderRoot,
  vars: _vars,
  "static varsResolver": _varsResolver,
  ...sharedStatuses
} = layoutStatuses;

const label = "Slide to pay";
const hint = "Press again to pay";
const needed = { label, hint, onConfirm: () => undefined } as const;

const button = (props: Partial<Given> = {}) => fixture("SlideConfirm", { ...needed, ...props });

const unbuiltButton = (props: Props) => unbuilt("SlideConfirm", { ...needed, ...props });

const wordsInParts = () => [
  "Pay ",
  inTheBrowser(() => Object.assign(document.createElement("span"), { textContent: "now" })),
  " please",
];

type Hands = {
  readonly pass: (ms: number) => Promise<unknown>;
  readonly pointer: (type: string, x?: number, init?: PointerEventInit) => void;
  readonly press: () => Promise<unknown>;
  readonly slide: (share: number) => Promise<unknown>;
  readonly progress: () => number;
  readonly way: number;
};

const partOf = (root: HTMLElement, name: string) => {
  const part = root.querySelector<HTMLElement>(`.osechi-SlideConfirm-${name}`);
  if (part === null) throw new Error(`the SlideConfirm renders no ${name}`);
  return part;
};

function luminanceOf(layers: readonly string[]): number {
  const canvas = new OffscreenCanvas(1, 1).getContext("2d");
  if (canvas === null) throw new Error("the browser gives no canvas");
  for (const layer of layers) {
    canvas.fillStyle = layer;
    canvas.fillRect(0, 0, 1, 1);
  }
  const [red = 0, green = 0, blue = 0, alpha = 0] = [...canvas.getImageData(0, 0, 1, 1).data].map(
    (byte) => {
      const share = byte / 255;
      return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
    },
  );
  if (alpha !== 1) throw new Error("the page shows through these colours");
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

const clickByPointer = (root: HTMLElement) =>
  root.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 }));

async function withHands(root: HTMLElement, use: (hands: Hands) => Promise<void>): Promise<void> {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] });
  const pass = (ms: number) => vi.advanceTimersByTimeAsync(ms);
  const handle = partOf(root, "handle");
  const way = partOf(root, "rail").offsetWidth;
  const pointer = (type: string, clientX = 0, init: PointerEventInit = {}) => {
    handle.dispatchEvent(
      new PointerEvent(type, {
        bubbles: true,
        buttons: type === "pointerup" ? 0 : 1,
        cancelable: true,
        clientX,
        isPrimary: true,
        pointerId: 1,
        pointerType: "touch",
        ...init,
      }),
    );
  };
  try {
    await use({
      pass,
      pointer,
      way,
      press: () => {
        root.click();
        return pass(0);
      },
      slide: (share) => {
        pointer("pointerdown");
        pointer("pointermove", way * share);
        pointer("pointerup", way * share);
        clickByPointer(root);
        return pass(0);
      },
      progress: () =>
        Number(
          getComputedStyle(partOf(root, "track")).getPropertyValue("--slide-confirm-progress"),
        ),
    });
  } finally {
    vi.useRealTimers();
  }
}

const shownText = (root: HTMLElement) => root.querySelector("[data-shown]")?.textContent;
const statusOf = (root: HTMLElement) => root.dataset.status;

const spoken = () =>
  [...document.querySelectorAll("[aria-live]")].map(({ textContent }) => textContent).join("");

const handed = (
  rendered: Rendered,
  props: Partial<Given>,
  use: (hands: Hands) => Promise<void>,
) => {
  rendered.update(props);
  return withHands(rendered.root, use);
};

const slideEntries: SlideConfirmEntry[] = [
  {
    id: "SlideConfirm.slide.end",
    says: "a handle that is let go at the end calls onConfirm once, and not before it is let go; one that is let go at 94% goes back and calls nothing",
    about: "prop confirmThreshold",
    fixture: button(),
    assert: async (rendered) => {
      const onConfirm = vi.fn<() => void>();
      await handed(rendered, { onConfirm }, async ({ pass, pointer, progress, slide, way }) => {
        await slide(0.94);
        expect([onConfirm.mock.calls.length, progress()], "94%").toEqual([0, 0]);
        expect(shownText(rendered.root), "a slide is no short press").toBe(label);
        pointer("pointerdown");
        pointer("pointermove", way);
        await pass(0);
        expect([onConfirm.mock.calls.length, progress()], "still held").toEqual([0, 1]);
        pointer("pointerup", way);
        await pass(0);
        expect(onConfirm, "let go").toHaveBeenCalledOnce();
      });
    },
    status: "holds",
  },
  {
    id: "SlideConfirm.confirm-threshold.end",
    says: "confirmThreshold sets how far counts as the end, and the handle then goes all the way",
    about: "prop confirmThreshold",
    fixture: button({ confirmThreshold: 0.6 }),
    assert: async (rendered) => {
      const onConfirm = vi.fn<() => void>();
      await handed(rendered, { onConfirm }, async ({ progress, slide }) => {
        await slide(0.59);
        expect(onConfirm, "59%").not.toHaveBeenCalled();
        await slide(0.61);
        expect([onConfirm.mock.calls.length, progress()], "61%").toEqual([1, 1]);
      });
    },
    status: "holds",
  },
  {
    id: "SlideConfirm.handle.follows",
    says: "the handle follows the pointer and stays in the track",
    about: "part handle",
    fixture: button(),
    assert: ({ root }) =>
      withHands(root, async ({ pass, pointer, progress, way }) => {
        pointer("pointerdown");
        for (const [x, at] of [
          [way / 2, 0.5],
          [way * 3, 1],
          [-way, 0],
        ] as const) {
          pointer("pointermove", x);
          await pass(0);
          expect(progress(), `${x}px`).toBeCloseTo(at, 2);
        }
        pointer("pointercancel");
      }),
    status: "holds",
  },
  {
    id: "SlideConfirm.slide.given-up",
    says: "Escape, a second finger and a press that turns into a scroll each send the handle back, and letting go at the end then calls nothing",
    about: "prop onConfirm",
    fixture: button(),
    assert: async (rendered) => {
      const onConfirm = vi.fn<() => void>();
      await handed(rendered, { onConfirm }, async ({ pass, pointer, progress, way }) => {
        const ends = {
          Escape: () =>
            rendered.root.dispatchEvent(
              new KeyboardEvent("keydown", { bubbles: true, key: "Escape" }),
            ),
          "a second finger": () =>
            document.body.dispatchEvent(
              new PointerEvent("pointerdown", { bubbles: true, pointerId: 2 }),
            ),
          "a scroll": () => pointer("pointercancel"),
        };
        for (const [name, end] of Object.entries(ends)) {
          pointer("pointerdown");
          pointer("pointermove", way);
          await pass(0);
          expect(progress(), `before ${name}`).toBe(1);
          end();
          await pass(0);
          expect(progress(), `after ${name}`).toBe(0);
          pointer("pointerup", way);
          clickByPointer(rendered.root);
          await pass(0);
          expect(shownText(rendered.root), name).toBe(label);
        }
        expect(onConfirm).not.toHaveBeenCalled();
      });
    },
    status: "holds",
  },
  {
    id: "SlideConfirm.slide.without-a-click",
    says: "after a slide whose click reaches another element, the next press that no pointer makes counts",
    about: "part handle",
    fixture: button(),
    assert: async (rendered) => {
      await handed(rendered, {}, async ({ pass, pointer, press }) => {
        for (const end of ["pointerup", "pointercancel"]) {
          pointer("pointerdown");
          pointer("pointermove", 40);
          pointer(end, 40);
          await pass(0);
          expect(shownText(rendered.root), `after ${end}`).toBe(label);
          await press();
          expect(shownText(rendered.root), `after ${end} and a press`).toBe(hint);
          await pass(3000);
        }
      });
    },
    status: "holds",
  },
  {
    id: "SlideConfirm.slide.stopped-by-the-app",
    says: "an app that disables the button or takes the status in the middle of a slide ends the slide",
    about: "part handle",
    fixture: button(),
    assert: async (rendered) => {
      const stops = [
        [{ disabled: true }, { disabled: false }, 0],
        [{ status: "pending" }, { status: undefined }, 1],
      ] as const;
      for (const [stop, back, place] of stops) {
        await handed(rendered, {}, async ({ pass, pointer, progress, way }) => {
          pointer("pointerdown");
          pointer("pointermove", way / 2);
          await pass(0);
          expect(progress()).toBeCloseTo(0.5, 1);
          rendered.update(stop);
          await pass(0);
          expect(progress()).toBe(place);
          rendered.update(back);
          pointer("pointerup", way);
          await pass(0);
          expect(progress()).toBe(0);
        });
      }
    },
    status: "holds",
  },
  {
    id: "SlideConfirm.handle.right-to-left",
    says: "from right to left the handle starts at the right and slides to the left",
    about: "part handle",
    fixture: { ...button(), pageDir: "rtl" },
    assert: async (rendered) => {
      const { root } = rendered;
      const middle = (element: Element) => {
        const { left, width } = element.getBoundingClientRect();
        return left + width / 2;
      };
      expect(middle(partOf(root, "handle"))).toBeGreaterThan(middle(root));
      const onConfirm = vi.fn<() => void>();
      await handed(rendered, { onConfirm }, async ({ slide }) => {
        await slide(1);
        expect(onConfirm, "to the right").not.toHaveBeenCalled();
        await slide(-1);
        expect(onConfirm, "to the left").toHaveBeenCalledOnce();
      });
    },
    status: "holds",
  },
  {
    id: "SlideConfirm.label.spaces",
    says: "words with an element inside keep the spaces around it",
    about: "prop label",
    fixture: button({ label: wordsInParts(), hint: wordsInParts() }),
    assert: ({ root, update }) => {
      const widths = () =>
        ["label", "hint"].map(
          (message) =>
            root.querySelector(`[data-message="${message}"]`)?.getBoundingClientRect().width ?? 0,
        );
      const parts = widths();
      update({ label: "Pay now please", hint: "Pay now please" });
      for (const [index, width] of widths().entries()) {
        expect(parts[index]).toBeCloseTo(width, 0);
      }
    },
    status: "holds",
  },
  {
    id: "SlideConfirm.hint.empty",
    says: "a hint that says nothing describes nothing, and a press leaves the label",
    about: "prop hint",
    fixture: button({ hint: undefined }),
    assert: ({ root }) => {
      expect(root.getAttribute("aria-describedby")).toBeNull();
      return withHands(root, async ({ press }) => {
        await press();
        expect(shownText(root)).toBe(label);
      });
    },
    status: "holds",
  },
  {
    id: "SlideConfirm.hint.second-press",
    says: "a short press shows the hint and reads it out, and a second one between 500 ms and 3000 ms later confirms",
    about: "prop hint",
    fixture: button({ resetAfter: Infinity }),
    assert: async (rendered) => {
      const onConfirm = vi.fn<() => void>();
      const { root } = rendered;
      await handed(rendered, { onConfirm }, async ({ pass, press, progress, slide }) => {
        await slide(0);
        expect(shownText(root), "a press on the handle").toBe(hint);
        await pass(200);
        expect(spoken(), "read out").toContain(hint);
        await press();
        expect(onConfirm, "a double press").not.toHaveBeenCalled();
        await pass(2800);
        expect(shownText(root), "3000 ms").toBe(label);
        await press();
        await pass(500);
        await press();
        expect([onConfirm.mock.calls.length, progress()], "a second press").toEqual([1, 1]);
      });
    },
    status: "holds",
  },
  {
    id: "SlideConfirm.label.name",
    says: "it is a button named by its label and described by the hint, and never a submit button",
    about: "prop label",
    fixture: button(),
    assert: ({ root }) => {
      expect([root.tagName, root.getAttribute("type"), root.getAttribute("role")]).toEqual([
        "BUTTON",
        "button",
        null,
      ]);
      expect(root.innerText.trim()).toBe(label);
      const described = document.getElementById(root.getAttribute("aria-describedby") ?? "");
      expect(described?.textContent).toBe(hint);
    },
    status: "holds",
  },
  {
    id: "SlideConfirm.disabled.nothing",
    says: "a disabled button takes no slide and no short press",
    about: "prop disabled",
    fixture: button({ disabled: true }),
    assert: async (rendered) => {
      const onConfirm = vi.fn<() => void>();
      await handed(rendered, { onConfirm }, async ({ press, slide }) => {
        await slide(1);
        await press();
        expect(onConfirm).not.toHaveBeenCalled();
        expect(shownText(rendered.root)).toBe(label);
      });
    },
    status: "holds",
  },
  {
    id: "SlideConfirm.disabled.data",
    says: "data-disabled takes no slide and no short press either, and the app's own handlers still run",
    about: "prop disabled",
    fixture: button({ "data-disabled": "" }),
    assert: async (rendered) => {
      const onConfirm = vi.fn<() => void>();
      const onPointerDown = vi.fn<() => void>();
      await handed(rendered, { onConfirm, onPointerDown }, async ({ pass, press, slide }) => {
        await slide(1);
        await press();
        await pass(600);
        await press();
        expect(onConfirm).not.toHaveBeenCalled();
        expect(shownText(rendered.root)).toBe(label);
        expect(onPointerDown).toHaveBeenCalledOnce();
      });
    },
    status: "holds",
  },
  {
    id: "SlideConfirm.key.repeats",
    says: "the repeats of a key that is held down press nothing, and the app's own onKeyDown hears them",
    about: "prop onConfirm",
    fixture: button(),
    assert: ({ root, update }) => {
      const onKeyDown = vi.fn<() => void>();
      update({ onKeyDown });
      const pressed = (repeat: boolean) =>
        root.dispatchEvent(
          new KeyboardEvent("keydown", { bubbles: true, cancelable: true, key: "Enter", repeat }),
        );
      expect([pressed(false), pressed(true)], "goes on to press").toEqual([true, false]);
      expect(onKeyDown).toHaveBeenCalledTimes(2);
    },
    status: "holds",
  },
  {
    id: "SlideConfirm.handle.press-area",
    says: "the handle can be grabbed on 44 by 44 pixels, and a finger that moves up or down on it scrolls the page",
    about: "part handle",
    fixture: button({ size: "xs" }),
    assert: ({ root }) => {
      const handle = partOf(root, "handle");
      expect(getComputedStyle(handle).touchAction).toBe("pan-y");
      const { height, width } = getComputedStyle(handle, "::after");
      expect([Number.parseFloat(height), Number.parseFloat(width)]).toEqual([44, 44]);
    },
    status: "holds",
  },
];

const labelled = {
  pendingLabel: "Paying",
  doneLabel: "Paid",
  failedLabel: "Not paid",
} as const;

const statusEntries: SlideConfirmEntry[] = [
  {
    id: "SlideConfirm.reset-after.default",
    says: "while the promise of onConfirm is on its way the button is pending, busy and disabled, and takes no slide; once it lands it is done for 2000 ms, then the handle goes back",
    about: "prop resetAfter",
    fixture: button(labelled),
    assert: async (rendered) => {
      const { root } = rendered;
      const call = Promise.withResolvers<void>();
      const onConfirm = vi.fn<() => Promise<void>>(() => call.promise);
      await handed(rendered, { onConfirm }, async ({ pass, press, progress, slide }) => {
        await slide(1);
        expect([statusOf(root), progress()]).toEqual(["pending", 1]);
        expect([root.ariaBusy, root.ariaDisabled], "busy and disabled").toEqual(["true", "true"]);
        expect(root.matches(":disabled"), "keeps the focus").toBe(false);
        await slide(1);
        await press();
        expect(onConfirm, "pressed while pending").toHaveBeenCalledOnce();
        await pass(200);
        expect([shownText(root), spoken()]).toEqual(["Paying", "Paying"]);
        call.resolve();
        await pass(200);
        expect([shownText(root), spoken()]).toEqual(["Paid", "Paid"]);
        await pass(1799);
        expect([statusOf(root), progress()], "1999 ms").toEqual(["done", 1]);
        await pass(1);
        expect([statusOf(root), progress(), root.ariaDisabled], "2000 ms").toEqual([
          "idle",
          0,
          null,
        ]);
      });
    },
    status: "holds",
  },
  {
    id: "SlideConfirm.reset-after.infinity",
    says: "resetAfter Infinity keeps the button done",
    about: "prop resetAfter",
    fixture: button({ resetAfter: Infinity }),
    assert: ({ root }) =>
      withHands(root, async ({ pass, slide }) => {
        await slide(1);
        await pass(60_000);
        expect(statusOf(root)).toBe("done");
      }),
    status: "holds",
  },
  {
    id: "SlideConfirm.on-error.both",
    says: "an error that onConfirm throws, or that its promise is refused with, reaches onError; the handle goes back, and failedLabel stays until the next try",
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
      await handed(rendered, { onConfirm, onError }, async ({ pass, progress, slide }) => {
        await slide(1);
        expect(onError).toHaveBeenLastCalledWith(thrown);
        await pass(60_000);
        expect([statusOf(root), shownText(root), progress()]).toEqual(["failed", "Not paid", 0]);
        await slide(1);
        expect(onError).toHaveBeenLastCalledWith(refused);
        await slide(1);
        expect(statusOf(root), "the third try").toBe("done");
        expect(onError).toHaveBeenCalledTimes(2);
      });
    },
    status: "holds",
  },
  {
    id: "SlideConfirm.done-label.none",
    says: "without words for a status an icon stands for it, nothing is read out, and the button keeps its name",
    about: "prop doneLabel",
    fixture: button(),
    assert: ({ root, update, all }) =>
      withHands(root, async ({ pass }) => {
        for (const status of ["pending", "done", "failed"] as const) {
          update({ status });
          expect(shownText(root), status).toBe(status === "failed" ? label : "");
          expect(partOf(root, "handle").querySelector("[aria-hidden]"), status).not.toBeNull();
          const named = all({ part: "message" }).filter(
            (message) => getComputedStyle(message).visibility === "visible",
          );
          expect(named.map(({ textContent }) => textContent).join(""), status).toContain(label);
          await pass(200);
          expect(spoken(), status).toBe("");
        }
      }),
    status: "holds",
  },
  {
    id: "SlideConfirm.done-label.named-after-a-failure",
    says: "without words for a status the button has its name at once when it leaves a failure",
    about: "prop doneLabel",
    fixture: button(),
    assert: ({ root, update, all }) => {
      for (const status of ["pending", "done", "idle"] as const) {
        update({ status: "failed" });
        expect(root.offsetWidth).toBeGreaterThan(0);
        for (const motion of root.getAnimations({ subtree: true })) motion.finish();
        update({ status });
        const words = all({ part: "message" })
          .filter((message) => getComputedStyle(message).visibility === "visible")
          .map(({ textContent }) => textContent);
        expect(words.join(""), status).toContain(label);
      }
    },
    status: "holds",
  },
  {
    id: "SlideConfirm.failed-label.once",
    says: "a failure is read out once: when the hint of a later short press goes, failedLabel shows again and is not read again",
    about: "prop failedLabel",
    fixture: button(labelled),
    assert: async (rendered) => {
      const onConfirm = () => Promise.reject(new Error("no answer"));
      await handed(
        rendered,
        { onConfirm, onError: () => undefined },
        async ({ pass, press, slide }) => {
          await slide(1);
          await pass(600);
          expect(spoken(), "when it fails").toBe("Not paid");
          await press();
          await pass(600);
          expect(spoken(), "after a short press").toBe(hint);
          await pass(3000);
          expect(shownText(rendered.root), "when the hint has gone").toBe("Not paid");
          expect(spoken(), "when the hint has gone").not.toContain("Not paid");
        },
      );
    },
    status: "holds",
  },
  {
    id: "SlideConfirm.failed-label.from-the-app",
    says: "a failure that the app gives while the hint shows is read out",
    about: "prop failedLabel",
    fixture: button({ ...labelled, status: "idle" }),
    assert: async (rendered) => {
      const onConfirm = () => rendered.update({ status: "failed" });
      await handed(rendered, { onConfirm }, async ({ pass, press }) => {
        await press();
        await pass(600);
        expect(spoken(), "after a short press").toBe(hint);
        await press();
        await pass(600);
        expect([shownText(rendered.root), spoken()]).toEqual(["Not paid", "Not paid"]);
      });
    },
    status: "holds",
  },
  {
    id: "SlideConfirm.status.held",
    says: "where the app holds status, the button shows it, and the promise of onConfirm moves nothing",
    about: "prop status",
    fixture: button({ status: "idle", ...labelled }),
    assert: async (rendered) => {
      const { root, update } = rendered;
      const onConfirm = vi.fn<() => void>();
      await handed(rendered, { onConfirm }, async ({ pass, pointer, progress, slide, way }) => {
        await slide(1);
        expect([statusOf(root), onConfirm.mock.calls.length, progress()]).toEqual(["idle", 1, 0]);
        pointer("pointerdown");
        pointer("pointermove", way);
        update({ status: "done" });
        pointer("pointerup", way);
        await pass(60_000);
        expect([statusOf(root), shownText(root)]).toEqual(["done", "Paid"]);
        expect(onConfirm, "let go once it was done").toHaveBeenCalledOnce();
      });
    },
    status: "holds",
  },
  {
    id: "SlideConfirm.handle.unstyled",
    says: "unstyled takes the library's look off the loader too",
    about: "part handle",
    fixture: button({ unstyled: true, status: "pending" }),
    assert: ({ root }) => {
      const classes = [...(root.querySelector("[data-builtin]")?.classList ?? ["no loader"])];
      expect(classes.filter((name) => !/^(?:osechi|sx)-/.test(name))).toEqual([]);
    },
    status: "holds",
  },
  {
    id: "SlideConfirm.confirm-threshold.while-it-moves",
    says: "the end is the whole way while the handle still moves back from the slide before",
    about: "prop confirmThreshold",
    fixture: button({ confirmThreshold: 1 }),
    assert: async (rendered) => {
      const { root } = rendered;
      await handed(rendered, {}, async ({ pass, pointer, progress, way }) => {
        for (let frame = 0; frame < 6; frame += 1) {
          pointer("pointerdown");
          pointer("pointermove", way);
          await pass(0);
          expect(progress(), `frame ${frame}`).toBe(1);
          pointer("pointercancel");
          await pass(0);
          for (const motion of partOf(root, "rail").getAnimations()) {
            motion.currentTime = 20 + 13 * frame;
          }
        }
      });
    },
    status: "holds",
  },
  {
    id: "SlideConfirm.icon.one-mark",
    says: "the button shows one mark at a time: the app's icon, the loader, the tick or the cross, always in the handle",
    about: "prop icon",
    fixture: button({ ...labelled, icon: "★" }),
    assert: ({ root, update }) => {
      const marks = () =>
        [...root.querySelectorAll("svg, [data-builtin]")].filter(
          (mark) => mark.parentElement?.closest("svg, [data-builtin]") === null,
        );
      for (const words of [labelled, {}]) {
        update({ pendingLabel: undefined, doneLabel: undefined, failedLabel: undefined, ...words });
        update({ status: "idle" });
        expect([root.textContent?.includes("★"), marks().length], "idle").toEqual([true, 0]);
        for (const status of ["pending", "done", "failed"] as const) {
          update({ status });
          expect([root.textContent?.includes("★"), marks().length], status).toEqual([false, 1]);
          expect(partOf(root, "handle").contains(marks()[0]), status).toBe(true);
        }
      }
    },
    status: "holds",
  },
  {
    id: "SlideConfirm.icon.arrow",
    says: "icon takes the place of the arrow until the action runs",
    about: "prop icon",
    fixture: button({ icon: "★" }),
    assert: ({ root, update }) => {
      const handle = partOf(root, "handle");
      expect(handle.textContent).toBe("★");
      update({ icon: false });
      expect(handle.querySelector("svg"), "an arrow for false").not.toBeNull();
      update({ icon: "★", status: "pending" });
      expect(partOf(root, "handle").textContent).toBe("");
    },
    status: "holds",
  },
  {
    id: "SlideConfirm.status.named-at-once",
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
    id: "SlideConfirm.status.accessible",
    says: "no status breaks an accessibility rule",
    about: "prop status",
    fixture: button(labelled),
    assert: async ({ axe, update }) => {
      for (const status of ["idle", "pending", "done", "failed"] as const) {
        update({ status });
        await atRest();
        expect(await axe(), status).toEqual([]);
      }
    },
    status: "holds",
  },
  {
    id: "SlideConfirm.rail.reduced-motion",
    says: "under reduced motion nothing moves by itself",
    about: "part rail",
    fixture: button(),
    media: { reducedMotion: true },
    assert: ({ root, all }) => {
      const moving = [partOf(root, "rail"), ...all({ part: "message" })];
      expect(
        new Set(moving.map((element) => getComputedStyle(element).transitionProperty)),
      ).toEqual(new Set(["none"]));
    },
    status: "holds",
  },
  {
    id: "SlideConfirm.handle.forced-colors",
    says: "under forced colours the handle keeps a colour of the system that stands out from the track",
    about: "part handle",
    fixture: button(),
    media: { forcedColors: true },
    assert: ({ root }) => {
      const handle = getComputedStyle(partOf(root, "handle"));
      expect(handle.backgroundColor).not.toBe(getComputedStyle(root).backgroundColor);
      expect(handle.backgroundColor).not.toBe(handle.color);
    },
    status: "holds",
  },
];

const propEntries: readonly SlideConfirmEntry[] = [
  {
    id: "SlideConfirm.pending-label.words",
    says: "pendingLabel shows while the action runs, and is read out",
    about: "prop pendingLabel",
    fixture: button({ pendingLabel: "Paying" }),
    assert: async ({ root, update }) => {
      update({ status: "pending" });
      expect(shownText(root)).toBe("Paying");
      await vi.waitFor(() => expect(spoken()).toBe("Paying"));
    },
    status: "holds",
  },
  {
    id: "SlideConfirm.on-click.not-taken",
    says: "an onClick given past the types is not called, because a click alone confirms nothing",
    about: "prop onClick",
    fixture: unbuiltButton({ onClick: () => undefined }),
    assert: ({ root, update }) => {
      const onClick = vi.fn<() => void>();
      update({ onClick });
      root.click();
      expect(onClick).not.toHaveBeenCalled();
    },
    status: "holds",
  },
  {
    id: "SlideConfirm.children.not-taken",
    says: "children given past the types do not show",
    about: "prop children",
    fixture: unbuiltButton({ children: "Something else" }),
    assert: ({ root }) => {
      expect(root.textContent).not.toContain("Something else");
      expect(shownText(root)).toBe(label);
    },
    status: "holds",
  },
  {
    id: "SlideConfirm.color.both-parts",
    says: "color paints the track, and the handle shows its icon in the colour of the track",
    about: "prop color",
    fixture: button({ color: "red" }),
    assert: async ({ root, update }) => {
      const colours = () => ({
        track: getComputedStyle(root).backgroundColor,
        icon: getComputedStyle(partOf(root, "handle")).color,
      });
      const red = colours();
      expect(red.icon).toBe(red.track);
      update({ color: "green" });
      await vi.waitFor(() => {
        expect(colours().track).not.toBe(red.track);
        expect(colours().icon).toBe(colours().track);
      });
    },
    status: "holds",
  },
  ...(["light", "outline"] as const).map((variant): SlideConfirmEntry => ({
    id: `SlideConfirm.theme.button-${variant}`,
    says: `in a theme that gives Button the variant ${variant} the icon keeps a contrast of 3 with the handle under it`,
    about: "part handle",
    fixture: {
      ...button(),
      provider: {
        unbuilt: { theme: { components: { Button: { defaultProps: { variant } } } } },
      },
    },
    assert: ({ root }) => {
      expect(root.dataset["variant"]).toBe(variant);
      const { backgroundColor, color } = getComputedStyle(partOf(root, "handle"));
      const under = luminanceOf([backgroundColor]);
      const icon = luminanceOf([backgroundColor, color]);
      const contrast = (Math.max(icon, under) + 0.05) / (Math.min(icon, under) + 0.05);
      expect(contrast).toBeGreaterThan(3);
    },
    status: "holds",
  })),
  ...(["filled", "light", "outline"] as const).flatMap((variant) =>
    (["done", "failed"] as const).map((status): SlideConfirmEntry => ({
      id: `SlideConfirm.status.colours-${status}-${variant}`,
      says: `with the variant ${variant} a handle that is ${status} keeps a contrast of 3 with its icon and has the same colour as in any other variant`,
      about: "prop status",
      fixture: {
        ...button({ status }),
        provider: {
          unbuilt: { theme: { components: { Button: { defaultProps: { variant } } } } },
        },
      },
      assert: ({ root }) => {
        const { backgroundColor, color } = getComputedStyle(partOf(root, "handle"));
        const under = luminanceOf([backgroundColor]);
        const icon = luminanceOf([backgroundColor, color]);
        const contrast = (Math.max(icon, under) + 0.05) / (Math.min(icon, under) + 0.05);
        expect(contrast).toBeGreaterThan(3);
        expect(backgroundColor).toMatch(
          status === "done" ? /^oklch\(0\.7329 0\.1935 150\.8/ : /^oklch\(0\.6532 0\.2328 25\.7/,
        );
      },
      status: "holds",
    })),
  ),
  {
    id: "SlideConfirm.status.done-covers",
    says: "once the action is done the colour of the handle covers the whole track, and not before",
    about: "prop status",
    fixture: button({ status: "pending" }),
    assert: async ({ root, update }) => {
      const cover = () => getComputedStyle(root, "::before");
      expect(cover().visibility).toBe("hidden");
      update({ status: "done" });
      await atRest();
      expect(cover().visibility).toBe("visible");
      const reach = Number.parseFloat(/^inset\(([^ )]+)/.exec(cover().clipPath)?.[1] ?? "0");
      expect(-reach).toBeGreaterThanOrEqual(
        Number.parseFloat(getComputedStyle(root).borderTopLeftRadius),
      );
      expect(cover().backgroundColor).toBe(
        getComputedStyle(partOf(root, "handle")).backgroundColor,
      );
    },
    status: "holds",
  },
  {
    id: "SlideConfirm.slide.rebound",
    says: "a handle that goes back rebounds from the edge of the track and never passes it",
    about: "part rail",
    fixture: button(),
    assert: ({ root }) => {
      const timing = getComputedStyle(partOf(root, "rail")).transitionTimingFunction;
      const places = [...timing.matchAll(/[(,] *(-?[\d.]+)/g)].map(([, place]) => Number(place));
      const landed = places.indexOf(1);
      expect(Math.max(...places)).toBe(1);
      expect(Math.min(...places.slice(landed))).toBeLessThan(1);
      expect(places.at(-1)).toBe(1);
    },
    status: "holds",
  },
  {
    id: "SlideConfirm.status.failed-shakes-again",
    says: "the handle shakes each time an action that refuses at once is asked again",
    about: "prop status",
    fixture: button({ onConfirm: () => Promise.reject(new Error("no")), onError: () => undefined }),
    assert: ({ root }) =>
      withHands(root, async ({ slide }) => {
        const shakes = new Set<Animation>();
        for (const _ of ["first", "second", "third"]) {
          await slide(1);
          expect(statusOf(root)).toBe("failed");
          for (const shaking of partOf(root, "handle").getAnimations()) shakes.add(shaking);
        }
        expect(shakes.size).toBe(3);
      }),
    status: "holds",
  },
  {
    id: "SlideConfirm.status.done-in-a-group",
    says: "second in a Button.Group of either orientation the colour of done follows the corners and the border the group gives the button",
    about: "prop status",
    fixture: fixture("Button.Group", { "aria-label": "Actions", borderWidth: 4 }, [
      fixture("Button", {}, "Keep"),
      button({ status: "done" }),
      fixture("Button", {}, "More"),
    ]),
    assert: ({ root, update }) => {
      const held = root.querySelectorAll("button")[1];
      for (const orientation of ["horizontal", "vertical"] as const) {
        update({ orientation });
        const cover = getComputedStyle(held, "::before");
        expect(cover.visibility, orientation).toBe("visible");
        expect(cover.borderRadius, orientation).toBe(getComputedStyle(held).borderRadius);
        expect(Number.parseFloat(cover.width), orientation).toBeGreaterThanOrEqual(
          held.offsetWidth,
        );
      }
    },
    status: "holds",
  },
  {
    id: "SlideConfirm.status.failed-shakes",
    says: "the handle shakes once each time the action fails, and not when the button first shows a failure",
    about: "prop status",
    fixture: button({ status: "failed" }),
    assert: ({ root, update }) => {
      const shaking = () => getComputedStyle(partOf(root, "handle")).animationName !== "none";
      expect(shaking()).toBe(false);
      for (const _ of ["first", "second"]) {
        update({ status: "pending" });
        expect(shaking()).toBe(false);
        update({ status: "failed" });
        expect(shaking()).toBe(true);
        expect(getComputedStyle(partOf(root, "handle")).animationIterationCount).toBe("1");
      }
    },
    status: "holds",
  },
  {
    id: "SlideConfirm.status.failed-shakes-in-rem",
    says: "on a page with text twice as large the handle shakes twice as far",
    about: "prop status",
    fixture: button({ status: "pending" }),
    assert: ({ root, update }) => {
      update({ status: "failed" });
      const handle = partOf(root, "handle");
      const [shake] = handle.getAnimations().filter((each) => each instanceof CSSAnimation);
      shake.pause();
      shake.currentTime = 250 + 400 / 5;
      const reach = () => Number.parseFloat(getComputedStyle(handle).translate);
      const before = reach();
      expect(Math.abs(before)).toBeGreaterThan(0.5);
      document.documentElement.style.fontSize = "200%";
      const after = reach();
      document.documentElement.style.removeProperty("font-size");
      expect(after).toBeCloseTo(2 * before, 1);
    },
    status: "holds",
  },
  {
    id: "SlideConfirm.auto-contrast.handle",
    says: "autoContrast gives a light colour dark words and a dark handle",
    about: "prop autoContrast",
    fixture: button({ color: "#ffff00", autoContrast: false }),
    assert: ({ root, update }) => {
      const colours = () => [
        getComputedStyle(root).color,
        getComputedStyle(partOf(root, "handle")).backgroundColor,
      ];
      const [words, handle] = colours();
      expect(handle).toBe(words);
      update({ autoContrast: true });
      expect(colours()[0]).not.toBe(words);
      expect(colours()[1]).toBe(colours()[0]);
    },
    status: "holds",
  },
  {
    id: "SlideConfirm.full-width.way",
    says: "fullWidth makes the track as wide as the block around it, and the way of the handle grows with it",
    about: "prop fullWidth",
    fixture: button({ fullWidth: true }),
    assert: ({ root, update }) => {
      const way = partOf(root, "rail").offsetWidth;
      const width = root.offsetWidth;
      update({ fullWidth: false });
      expect(width - root.offsetWidth).toBe(way - partOf(root, "rail").offsetWidth);
      expect(width).toBeGreaterThan(root.offsetWidth);
    },
    status: "holds",
  },
  {
    id: "SlideConfirm.radius.inside",
    says: "radius rounds the track, and the handle by the gap around it less",
    about: "prop radius",
    fixture: button({ radius: 12 }),
    assert: ({ root }) => {
      expect(getComputedStyle(root).borderTopLeftRadius).toBe("12px");
      expect(getComputedStyle(partOf(root, "handle")).borderTopLeftRadius).toBe("8px");
    },
    status: "holds",
  },
  {
    id: "SlideConfirm.size.handle",
    says: "size sets the height of the track, and the handle fills it but for the gap around it",
    about: "prop size",
    fixture: button({ size: "xs" }),
    assert: ({ root, update }) => {
      const gaps = () => root.offsetHeight - partOf(root, "handle").offsetHeight;
      const small = { height: root.offsetHeight, gaps: gaps() };
      update({ size: "xl" });
      expect(root.offsetHeight).toBeGreaterThan(small.height);
      expect(gaps()).toBe(small.gaps);
    },
    status: "holds",
  },
];

export const slideConfirmSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "SlideConfirm",
      reference,
      fixture: unbuiltButton,
      statuses: { ...sharedStatuses, "static classes": "holds" },
    }),
    ...rootPromises<typeof reference>("SlideConfirm", unbuiltButton),
    ...slideEntries,
    ...statusEntries,
    ...propEntries,
  ],
};
