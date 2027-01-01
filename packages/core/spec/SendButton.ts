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
    "onSend",
    "icon",
    "pendingLabel",
    "doneLabel",
    "failedLabel",
    "status",
    "resetAfter",
    "onError",
    "onClick",
    "type",
    "children",
    "autoContrast",
    "color",
    "disabled",
    "fullWidth",
    "gradient",
    "loaderProps",
    "radius",
    "size",
    "variant",
  ],
  parts: ["root", "inner", "label", "messages", "message", "icon", "spinner", "words"],
  variables: [],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

type SendButtonEntry = FunctionEntry<typeof reference>;
type Given = PropsOf<"SendButton">;

const {
  renderRoot: _renderRoot,
  vars: _vars,
  "static varsResolver": _varsResolver,
  ...sharedStatuses
} = layoutStatuses;

const label = "Send";
const needed = {
  pendingLabel: "Sending",
  doneLabel: "Sent",
  failedLabel: "Not sent",
  onSend: () => undefined,
} as const;

const button = (props: Props = {}) =>
  fixture("SendButton", { ...needed, ...props } as Given, label);

const unbuiltButton = (props: Props) => unbuilt("SendButton", { ...needed, ...props }, label);

type Hands = {
  readonly pass: (ms: number) => Promise<unknown>;
  readonly press: () => Promise<unknown>;
};

async function withHands(root: HTMLElement, use: (hands: Hands) => Promise<void>): Promise<void> {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] });
  const pass = (ms: number) => vi.advanceTimersByTimeAsync(ms);
  try {
    await use({
      pass,
      press: () => {
        root.click();
        return pass(0);
      },
    });
  } finally {
    vi.useRealTimers();
  }
}

const shownText = (root: HTMLElement) => root.querySelector("[data-shown]")?.textContent;
const statusOf = (root: HTMLElement) => root.dataset.status;
const drawnWidth = (root: HTMLElement) =>
  Number.parseFloat(getComputedStyle(root, "::before").width);

const spoken = () =>
  [...document.querySelectorAll("[aria-live]")].map(({ textContent }) => textContent).join("");

const handed = (rendered: Rendered, props: Props, use: (hands: Hands) => Promise<void>) => {
  rendered.update(props);
  return withHands(rendered.root, use);
};

const inAForm = (root: HTMLElement) => {
  const form = document.createElement("form");
  const field = document.createElement("input");
  const onSubmit = vi.fn<(event: Event) => void>((event) => event.preventDefault());
  form.addEventListener("submit", onSubmit);
  root.before(form);
  form.append(field, root);
  return { field, onSubmit };
};

const sendEntries: SendButtonEntry[] = [
  {
    id: "SendButton.onSend.pending-then-done",
    says: "a press calls onSend at once and only once, and the button is pending, busy and takes no press until its promise settles; then it is done for 2000 ms",
    about: "prop onSend",
    fixture: button(),
    assert: async (rendered) => {
      const { root } = rendered;
      const call = Promise.withResolvers<void>();
      const onSend = vi.fn<() => Promise<void>>(() => call.promise);
      await handed(rendered, { onSend }, async ({ pass, press }) => {
        await press();
        await press();
        expect(onSend).toHaveBeenCalledOnce();
        expect([statusOf(root), root.ariaBusy, root.ariaDisabled]).toEqual([
          "pending",
          "true",
          "true",
        ]);
        await pass(5000);
        expect(statusOf(root), "on its way").toBe("pending");
        call.resolve();
        await pass(0);
        expect([statusOf(root), root.ariaBusy, root.ariaDisabled]).toEqual(["done", null, "true"]);
        await press();
        await pass(1999);
        expect([statusOf(root), onSend.mock.calls.length]).toEqual(["done", 1]);
        await pass(1);
        expect(statusOf(root)).toBe("idle");
      });
    },
    status: "holds",
  },
  {
    id: "SendButton.onSend.least-pending",
    says: "sending that ends at once still shows as pending for 300 ms",
    about: "prop onSend",
    fixture: button(),
    assert: ({ root }) =>
      withHands(root, async ({ pass, press }) => {
        await press();
        await pass(299);
        expect(statusOf(root), "299 ms").toBe("pending");
        await pass(1);
        expect(statusOf(root), "300 ms").toBe("done");
      }),
    status: "holds",
  },
  {
    id: "SendButton.failedLabel.until-the-next-try",
    says: "an error that onSend throws, or that its promise is refused with, reaches onError, and failedLabel stays until a press tries again",
    about: "prop failedLabel",
    fixture: button(),
    assert: async (rendered) => {
      const { root } = rendered;
      const refused = new Error("no connection");
      const onError = vi.fn<(error: unknown) => void>();
      const onSend = vi
        .fn<() => unknown>()
        .mockImplementationOnce(() => {
          throw refused;
        })
        .mockImplementationOnce(() => Promise.reject(refused));
      await handed(rendered, { onSend, onError }, async ({ pass, press }) => {
        for (const tries of [1, 2]) {
          await press();
          await pass(300);
          expect([statusOf(root), shownText(root)]).toEqual(["failed", "Not sent"]);
          expect(onError.mock.calls).toEqual(Array.from({ length: tries }, () => [refused]));
        }
        await pass(60_000);
        expect(statusOf(root)).toBe("failed");
        await press();
        await pass(300);
        expect(statusOf(root)).toBe("done");
      });
    },
    status: "holds",
  },
  {
    id: "SendButton.onError.without",
    says: "without onError the page reports the error",
    about: "prop onError",
    fixture: button({ onSend: () => Promise.reject(new Error("refused")) }),
    assert: async ({ root }) => {
      const raised: string[] = [];
      const hear = (event: ErrorEvent) => {
        event.preventDefault();
        raised.push(event.message);
      };
      window.addEventListener("error", hear);
      try {
        await withHands(root, async ({ press, pass }) => {
          await press();
          await pass(300);
        });
      } finally {
        window.removeEventListener("error", hear);
      }
      expect(raised).toEqual([expect.stringContaining("refused")]);
    },
    status: "holds",
  },
  {
    id: "SendButton.children.label",
    says: "children is the label at rest, and the name",
    about: "prop children",
    fixture: button(),
    assert: ({ root }) => {
      expect(root.innerText.trim()).toBe(label);
    },
    status: "holds",
  },
  {
    id: "SendButton.pendingLabel.read-once",
    says: "each label names the button in its turn, and is read out once",
    about: "prop pendingLabel",
    fixture: button(),
    assert: async (rendered) => {
      const { root } = rendered;
      const call = Promise.withResolvers<void>();
      await handed(rendered, { onSend: () => call.promise }, async ({ pass, press }) => {
        expect(shownText(root)).toBe(label);
        await press();
        await pass(600);
        expect([shownText(root), spoken()]).toEqual(["Sending", "Sending"]);
        call.resolve();
        await pass(200);
        expect([shownText(root), spoken()]).toEqual(["Sent", "Sent"]);
      });
    },
    status: "holds",
  },
  {
    id: "SendButton.pendingLabel.element",
    says: "pendingLabel takes an element, whose text names the button while it sends and is read out",
    about: "prop pendingLabel",
    fixture: button({
      pendingLabel: inTheBrowser(() =>
        Object.assign(document.createElement("em"), { textContent: "Sending" }),
      ),
    }),
    assert: async (rendered) => {
      const { root } = rendered;
      const call = Promise.withResolvers<void>();
      await handed(rendered, { onSend: () => call.promise }, async ({ pass, press }) => {
        await press();
        await pass(600);
        expect(root.querySelector("[data-shown] em")?.textContent).toBe("Sending");
        expect([shownText(root), spoken()]).toEqual(["Sending", "Sending"]);
        call.resolve();
      });
    },
    status: "holds",
  },
  {
    id: "SendButton.icon.not-read-out",
    says: "an icon that holds text is not read out with the label",
    about: "prop icon",
    fixture: button({ icon: () => "★" }),
    assert: async (rendered) => {
      const call = Promise.withResolvers<void>();
      await handed(rendered, { onSend: () => call.promise }, async ({ pass, press }) => {
        await press();
        await pass(600);
        expect(spoken()).toBe("Sending");
      });
    },
    status: "holds",
  },
  {
    id: "SendButton.doneLabel.empty",
    says: "a status whose label says nothing leaves the button the name it had",
    about: "prop doneLabel",
    fixture: button({ doneLabel: "", failedLabel: undefined, pendingLabel: "" }),
    assert: ({ root, update }) => {
      for (const status of ["pending", "done", "failed"] as const) {
        update({ status });
        const named = root.querySelector("[data-named]");
        expect(named?.textContent, status).toBe(label);
        expect(getComputedStyle(named as Element).visibility, status).toBe("visible");
      }
      update({ status: "done", doneLabel: "Sent" });
      expect(root.querySelector("[data-named]")).toBeNull();
    },
    status: "holds",
  },
  {
    id: "SendButton.resetAfter.infinity",
    says: "resetAfter Infinity keeps the button done",
    about: "prop resetAfter",
    fixture: button({ resetAfter: Infinity }),
    assert: ({ root }) =>
      withHands(root, async ({ pass, press }) => {
        await press();
        await pass(60_000);
        expect(statusOf(root)).toBe("done");
      }),
    status: "holds",
  },
  {
    id: "SendButton.status.held-by-the-app",
    says: "where the app holds status, the button shows it, and the promise of onSend moves nothing",
    about: "prop status",
    fixture: button({ status: "idle" }),
    assert: async (rendered) => {
      const { root, update } = rendered;
      const onSend = vi.fn<() => void>();
      await handed(rendered, { onSend }, async ({ pass, press }) => {
        await press();
        await pass(300);
        expect([statusOf(root), onSend.mock.calls.length]).toEqual(["idle", 1]);
        update({ status: "done" });
        await pass(60_000);
        expect([statusOf(root), shownText(root)]).toEqual(["done", "Sent"]);
      });
    },
    status: "holds",
  },
  {
    id: "SendButton.type.submit",
    says: "with type submit a press sends the form once, and not again while the app says that it is pending or done",
    about: "prop type",
    fixture: button({ type: "submit", status: "idle", onSend: undefined }),
    assert: async ({ root, update }) => {
      const { onSubmit } = inAForm(root);
      root.click();
      expect(onSubmit).toHaveBeenCalledOnce();
      for (const status of ["pending", "done"] as const) {
        update({ status });
        root.click();
        expect(onSubmit, status).toHaveBeenCalledOnce();
      }
      update({ status: "failed" });
      root.click();
      expect(onSubmit, "failed").toHaveBeenCalledTimes(2);
    },
    status: "holds",
  },
  {
    id: "SendButton.type.button",
    says: "without type it does not send a form",
    about: "prop type",
    fixture: button(),
    assert: async ({ root }) => {
      const { onSubmit } = inAForm(root);
      root.click();
      await vi.waitFor(() => expect(statusOf(root)).toBe("pending"));
      expect(onSubmit).not.toHaveBeenCalled();
    },
    status: "holds",
  },
  {
    id: "SendButton.onSend.keeps-the-focus",
    says: "a press of the pointer leaves the focus in a text field that has it, and takes it from anything else",
    about: "prop onSend",
    fixture: button(),
    assert: ({ root, update }) => {
      const { field } = inAForm(root);
      const isPrevented = () =>
        !root.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true }));
      expect(isPrevented(), "nothing has the focus").toBe(false);
      field.focus();
      for (const status of ["idle", "pending", "done", "failed"] as const) {
        update({ status });
        expect(isPrevented(), `a field has the focus while ${status}`).toBe(true);
        expect(getComputedStyle(root).pointerEvents, status).toBe("auto");
      }
      field.readOnly = true;
      expect(isPrevented(), "a field that takes no text has the focus").toBe(false);
    },
    status: "holds",
  },
  {
    id: "SendButton.onSend.held-enter",
    says: "the repeats of Enter that is held down press nothing",
    about: "prop onSend",
    fixture: button(),
    assert: ({ root }) => {
      const isPrevented = (repeat: boolean) =>
        !root.dispatchEvent(
          new KeyboardEvent("keydown", { bubbles: true, cancelable: true, key: "Enter", repeat }),
        );
      expect([isPrevented(false), isPrevented(true)]).toEqual([false, true]);
    },
    status: "holds",
  },
  {
    id: "SendButton.disabled.no-press",
    says: "disabled and data-disabled send nothing",
    about: "prop disabled",
    fixture: button({ disabled: true }),
    assert: async (rendered) => {
      const onSend = vi.fn<() => void>();
      rendered.update({ onSend });
      rendered.root.click();
      rendered.update({ disabled: false, "data-disabled": true });
      rendered.root.click();
      await atRest();
      expect(onSend).not.toHaveBeenCalled();
    },
    status: "holds",
  },
];

const lookEntries: SendButtonEntry[] = [
  {
    id: "SendButton.root.narrows",
    says: "while it is pending the button is drawn as wide as it is high, in the middle of the box it had, and the box keeps its size in every status",
    about: "part root",
    fixture: button(),
    assert: async ({ root, update }) => {
      const box = root.getBoundingClientRect();
      update({ status: "pending" });
      await vi.waitFor(() => expect(drawnWidth(root)).toBeCloseTo(box.height, 0));
      for (const status of ["pending", "done", "failed"] as const) {
        update({ status });
        const { width, height } = root.getBoundingClientRect();
        expect([width, height], status).toEqual([box.width, box.height]);
      }
      await vi.waitFor(() => expect(drawnWidth(root)).toBeGreaterThanOrEqual(box.width - 1));
    },
    status: "holds",
  },
  {
    id: "SendButton.spinner.reduced-motion",
    says: "under reduced motion the button keeps its width, nothing flies, and a loader and pendingLabel show",
    about: "part spinner",
    fixture: button({ status: "pending" }),
    media: { reducedMotion: true },
    assert: ({ root, all }) => {
      const [, flying] = all({ part: "icon" });
      const [loader] = all({ part: "spinner" });
      const [words] = all({ part: "words" });
      expect(drawnWidth(root)).toBeGreaterThanOrEqual(root.offsetWidth - 1);
      expect(getComputedStyle(flying).display).toBe("none");
      expect(getComputedStyle(flying).animationName).toBe("none");
      expect(getComputedStyle(loader).display).not.toBe("none");
      expect(words.offsetWidth).toBeGreaterThan(20);
    },
    status: "holds",
  },
  {
    id: "SendButton.words.hidden",
    says: "without reduced motion the icon flies, and pendingLabel is there for assistive technology only",
    about: "part words",
    fixture: button({ status: "pending" }),
    assert: ({ all }) => {
      const [, flying] = all({ part: "icon" });
      const [words] = all({ part: "words" });
      expect(getComputedStyle(flying).animationName).not.toBe("none");
      expect(words.offsetWidth).toBe(1);
    },
    status: "holds",
  },
  {
    id: "SendButton.icon.flight",
    says: "the icon sets off when the sending starts, not before, and is gone when it ends",
    about: "part icon",
    fixture: button(),
    assert: ({ all, update }) => {
      const [, flying] = all({ part: "icon" });
      const flown = () => {
        const { animationName, opacity } = getComputedStyle(flying);
        return [animationName !== "none", opacity];
      };
      expect(flown()).toEqual([false, "0"]);
      update({ status: "pending" });
      expect(flown()[0]).toBe(true);
      update({ status: "done" });
      expect(flown()).toEqual([false, "0"]);
    },
    status: "holds",
  },
  {
    id: "SendButton.loaderProps.reaches",
    says: "loaderProps reaches the loader that less motion shows",
    about: "prop loaderProps",
    fixture: button({ loaderProps: { type: "dots" } }),
    assert: ({ all }) => {
      const [loader] = all({ part: "spinner" });
      expect(loader.querySelector("[data-builtin]")?.getAttribute("data-builtin")).toBe("dots");
    },
    status: "holds",
  },
  {
    id: "SendButton.variant.default-shadow",
    says: "the default variant keeps its shadow on the narrowed shape, which has no other edge",
    about: "prop variant",
    fixture: button({ variant: "default" }),
    assert: async ({ root, update }) => {
      const { boxShadow } = getComputedStyle(root);
      expect(boxShadow).not.toBe("none");
      for (const status of ["pending", "done", "failed"] as const) {
        update({ status });
        await atRest();
        expect(getComputedStyle(root).boxShadow, status).toBe("none");
        expect(getComputedStyle(root, "::before").boxShadow, status).toBe(boxShadow);
      }
    },
    status: "holds",
  },
  {
    id: "SendButton.root.shape-in-a-group",
    says: "second in a Button.Group of either orientation the shape covers the whole button, also while it sends",
    about: "part root",
    fixture: fixture("Button.Group", { "aria-label": "Actions" }, [
      fixture("Button", {}, "Save"),
      button({ status: "pending" }),
    ]),
    assert: async ({ root, update }) => {
      const sender = root.querySelectorAll("button")[1];
      for (const given of [
        { orientation: "horizontal", borderWidth: 1 },
        { orientation: "vertical", borderWidth: 1 },
        { orientation: "horizontal", borderWidth: 4 },
        { orientation: "vertical", borderWidth: 0 },
      ] as const) {
        update(given);
        await atRest();
        const { width, height, opacity } = getComputedStyle(sender, "::before");
        const message = JSON.stringify(given);
        expect(
          Math.abs(Number.parseFloat(width) - sender.offsetWidth),
          message,
        ).toBeLessThanOrEqual(1);
        expect(
          Math.abs(Number.parseFloat(height) - sender.offsetHeight),
          message,
        ).toBeLessThanOrEqual(1);
        expect(opacity, message).toBe("1");
      }
    },
    status: "holds",
  },
  {
    id: "SendButton.variant.default-in-a-group",
    says: "in a Button.Group the group draws the shadow of the default variant, and the shape adds none",
    about: "prop variant",
    fixture: fixture("Button.Group", { "aria-label": "Actions" }, [
      button({ variant: "default", status: "failed" }),
      fixture("Button", { variant: "default" }, "Two"),
    ]),
    assert: ({ root }) => {
      const sender = root.querySelector("button");
      expect(sender && getComputedStyle(sender, "::before").boxShadow).toBe("none");
      expect(sender && getComputedStyle(sender, "::after").boxShadow).not.toBe("none");
    },
    status: "holds",
  },
  {
    id: "SendButton.status.given-border",
    says: "a border that an app gives Button's variable leaves no outline around the narrowed shape",
    about: "prop status",
    fixture: unbuiltButton({ style: { "--button-bd": "2px solid red" }, status: "pending" }),
    assert: ({ root }) => {
      expect(getComputedStyle(root).borderTopColor).toBe("rgba(0, 0, 0, 0)");
    },
    status: "holds",
  },
  {
    id: "SendButton.status.forced-colours",
    says: "under forced colours the border of the wide button takes the colour of the page, and the shape keeps its own",
    about: "prop status",
    fixture: button({ status: "pending" }),
    media: { forcedColors: true },
    assert: ({ root }) => {
      const page = document.createElement("i");
      page.style.color = "Canvas";
      root.append(page);
      const { color } = getComputedStyle(page);
      page.remove();
      expect(getComputedStyle(root).borderTopColor).toBe(color);
      expect(getComputedStyle(root, "::before").borderTopColor).not.toBe(color);
    },
    status: "holds",
  },
  {
    id: "SendButton.status.outcome-colour",
    says: "on every variant the tick stands on a green disc and the cross on a red one, and the icon that is sent has no disc",
    about: "prop status",
    fixture: button(),
    assert: ({ root, update }) => {
      const disc = () => {
        const icon = root.querySelector("[data-shown] > [aria-hidden]");
        if (icon === null) throw new Error("No icon is shown.");
        return getComputedStyle(icon).backgroundColor;
      };
      const hue = () => Number(/^oklch\(\S+ \S+ (\S+)\)$/.exec(disc())?.[1]);
      for (const variant of [
        "default",
        "filled",
        "light",
        "outline",
        "subtle",
        "transparent",
        "white",
        "gradient",
      ] as const) {
        update({ variant, status: "idle" });
        expect(disc(), variant).toBe("rgba(0, 0, 0, 0)");
        update({ status: "done" });
        expect(Math.round(hue() / 30), `${variant} done`).toBe(5);
        update({ status: "failed" });
        expect(Math.round(hue() / 30), `${variant} failed`).toBe(1);
      }
    },
    status: "holds",
  },
  {
    id: "SendButton.icon.given",
    says: "icon takes the place of the paper plane, before the label and in flight",
    about: "prop icon",
    fixture: button({ icon: () => "★" }),
    assert: ({ all }) => {
      const [resting, flying] = all({ part: "icon" });
      expect([resting.textContent, flying.textContent]).toEqual(["★", "★"]);
    },
    status: "holds",
  },
  {
    id: "SendButton.spinner.unstyled",
    says: "unstyled hides the loader and every message but one",
    about: "part spinner",
    fixture: button({ unstyled: true, status: "pending" }),
    assert: ({ root, all }) => {
      const [loader] = all({ part: "spinner" });
      expect(loader.hidden).toBe(true);
      expect(all({ part: "message" }).filter(({ hidden }) => !hidden)).toHaveLength(1);
      expect(root.innerText).toContain("Sending");
    },
    status: "holds",
  },
  {
    id: "SendButton.status.named-at-once",
    says: "the message of a new status is there for assistive technology at once, so the button is never without a name",
    about: "prop status",
    fixture: button(),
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
    id: "SendButton.status.accessible",
    says: "no status breaks an accessibility rule",
    about: "prop status",
    fixture: button(),
    assert: async ({ axe, update }) => {
      for (const status of ["idle", "pending", "done", "failed"] as const) {
        update({ status });
        expect(await axe(), status).toEqual([]);
      }
    },
    status: "holds",
  },
];

export const sendButtonSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "SendButton",
      reference,
      fixture: unbuiltButton,
      statuses: { ...sharedStatuses, "static classes": "holds" },
    }),
    ...rootPromises<typeof reference>("SendButton", unbuiltButton),
    ...sendEntries,
    ...handedOnEntriesOf<typeof reference>({
      component: "SendButton",
      member: unbuiltButton,
      props: ["autoContrast", "color", "fullWidth", "gradient", "radius", "size", "variant"],
    }),
    ...lookEntries,
  ],
};
