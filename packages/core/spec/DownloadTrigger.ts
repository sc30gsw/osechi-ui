import { expect, vi } from "vite-plus/test";
import { fixture, givesBackItsEntry, unbuilt } from "#/spec/fixtures.ts";
import {
  downloadControl,
  type Fixture,
  type FunctionSpec,
  type Props,
  type Reference,
  stillLoading,
} from "#/spec/format.ts";

const reference = {
  props: ["children", "data", "fileName", "mimeType", "onDownloadComplete", "onError"],
  parts: [],
  variables: [],
  exports: ["DownloadTrigger"],
  factory: false,
} as const satisfies Reference;

const order = "box,price\nThree-tier,18000";

const trigger = (props: Props = {}): Fixture =>
  unbuilt("DownloadTrigger", { data: order, ...props }, downloadControl);

type Saved = {
  readonly name: string;
  readonly href: string;
  readonly wasOnThePage: boolean;
  readonly link: HTMLAnchorElement;
};

type Desk = {
  readonly saved: Saved[];
  readonly blobs: Blob[];
  readonly forgotten: () => readonly string[];
  readonly pass: (ms: number) => Promise<unknown>;
  readonly press: () => Promise<unknown>;
};

async function atTheDesk(
  container: HTMLElement,
  use: (desk: Desk) => Promise<unknown>,
  answer: (blob: Blob) => string = (blob) => `blob:osechi/${blob.size}`,
): Promise<void> {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  const saved: Saved[] = [];
  const blobs: Blob[] = [];
  const made = vi.spyOn(URL, "createObjectURL").mockImplementation((blob) => {
    if (!(blob instanceof Blob)) throw new Error("A MediaSource is no file.");
    blobs.push(blob);
    return answer(blob);
  });
  const forgot = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => undefined);
  const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    const { download: name, href, isConnected: wasOnThePage } = this;
    saved.push({ name, href, wasOnThePage, link: this });
  });
  const pass = (ms: number) => vi.advanceTimersByTimeAsync(ms);
  try {
    await use({
      saved,
      blobs,
      forgotten: () => forgot.mock.calls.map(([url]) => url),
      pass,
      press: () => {
        controlIn(container).click();
        return pass(0);
      },
    });
  } finally {
    vi.useRealTimers();
    for (const spy of [made, forgot, click]) spy.mockRestore();
  }
}

function controlIn(container: HTMLElement): HTMLButtonElement {
  const control = container.querySelector("button");
  if (control === null) throw new Error("The DownloadTrigger drew no control.");
  return control;
}

async function errorsRaisedBy(run: () => Promise<unknown>): Promise<unknown[]> {
  const raised: unknown[] = [];
  const hearError = (event: ErrorEvent) => {
    event.preventDefault();
    raised.push(event.error);
  };
  const hearRejection = (event: PromiseRejectionEvent) => {
    event.preventDefault();
    event.stopImmediatePropagation();
    raised.push(event.reason);
  };
  window.addEventListener("error", hearError, { capture: true });
  window.addEventListener("unhandledrejection", hearRejection, { capture: true });
  try {
    await run();
    vi.useRealTimers();
    await new Promise((resolve) => setTimeout(resolve));
  } finally {
    window.removeEventListener("error", hearError, { capture: true });
    window.removeEventListener("unhandledrejection", hearRejection, { capture: true });
  }
  return raised;
}

const refused = new Error("refused");

const refusesTheFile = (): string => {
  throw refused;
};

export const downloadTriggerSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    {
      id: "DownloadTrigger.statics.extend-with-props",
      says: "DownloadTrigger.extend gives back the entry it is given, and DownloadTrigger.withProps gives a DownloadTrigger whose unset fileName is the one it fixes",
      about: "export DownloadTrigger",
      fixture: { ...trigger(), withProps: { fileName: "fixed.csv" } },
      assert: ({ container, exports, update }) =>
        atTheDesk(container, async ({ saved, press }) => {
          givesBackItsEntry(exports, "DownloadTrigger");
          await press();
          update({ fileName: "own.csv" });
          await press();
          expect(saved.map(({ name }) => name)).toEqual(["fixed.csv", "own.csv"]);
        }),
      status: "holds",
    },
    {
      id: "DownloadTrigger.child.no-own-element",
      says: "a DownloadTrigger renders what its child function returns, with no element of its own, and hands that function every prop it does not read",
      about: "prop children",
      fixture: fixture("Box", {}, [trigger({ "data-place": "menu", fileName: "order.csv" })]),
      assert: ({ root }) => {
        expect(root.innerHTML).toBe('<button data-place="menu">Download</button>');
      },
      status: "holds",
    },
    {
      id: "DownloadTrigger.data.text",
      says: "a text is saved as a file of its own characters in UTF-8, under fileName and of the type mimeType, through a link that is on the page only while it is clicked",
      about: "prop data",
      fixture: trigger({ data: "café", fileName: "greeting.txt", mimeType: "text/plain" }),
      assert: ({ container }) =>
        atTheDesk(container, async ({ blobs, saved, press }) => {
          await press();
          expect(saved).toHaveLength(1);
          const [{ name, wasOnThePage, link }] = saved as [Saved];
          expect(name).toBe("greeting.txt");
          expect([wasOnThePage, link.isConnected], "on the page, then not").toEqual([true, false]);
          expect(link.rel).toBe("noopener");
          const [blob] = blobs as [Blob];
          expect(blob.type).toBe("text/plain");
          expect([...new Uint8Array(await blob.arrayBuffer())]).toEqual([
            0x63, 0x61, 0x66, 0xc3, 0xa9,
          ]);
        }),
      status: "holds",
    },
    {
      id: "DownloadTrigger.data.blob",
      says: "a Blob is saved as it is and keeps its own type",
      about: "prop mimeType",
      fixture: fixture("Box", {}),
      assert: ({ beside, container }) => {
        const drawing = new Blob(["<svg />"], { type: "image/svg+xml" });
        beside(trigger({ data: drawing, mimeType: "text/plain" }));
        return atTheDesk(container, async ({ blobs, press }) => {
          await press();
          expect(blobs).toEqual([drawing]);
          expect(blobs[0]).toBe(drawing);
        });
      },
      status: "holds",
    },
    {
      id: "DownloadTrigger.file-name.of-the-file",
      says: "without fileName a File is saved under its own name, also one a function gives, and fileName wins over it",
      about: "prop fileName",
      fixture: fixture("Box", {}),
      assert: ({ beside, container }) => {
        const invoice = new File(["a"], "invoice.pdf", { type: "application/pdf" });
        const { update } = beside(trigger({ data: invoice }));
        return atTheDesk(container, async ({ saved, press }) => {
          await press();
          update({ data: async () => invoice });
          await press();
          update({ fileName: "renamed.pdf" });
          await press();
          expect(saved.map(({ name }) => name)).toEqual([
            "invoice.pdf",
            "invoice.pdf",
            "renamed.pdf",
          ]);
        });
      },
      status: "holds",
    },
    {
      id: "DownloadTrigger.data.url-forgotten",
      says: "the address of the file is given back to the browser 1000 milliseconds after a download",
      about: "prop data",
      fixture: trigger(),
      assert: ({ container }) =>
        atTheDesk(container, async ({ saved, forgotten, pass, press }) => {
          await press();
          await pass(999);
          expect(forgotten(), "after 999 ms").toEqual([]);
          await pass(1);
          expect(forgotten(), "after 1000 ms").toEqual(saved.map(({ href }) => href));
        }),
      status: "holds",
    },
    {
      id: "DownloadTrigger.data.function",
      says: "a data function runs at each download, loading is true while it is at work and false after, and a press in between starts nothing",
      about: "prop data",
      fixture: fixture("Box", {}),
      assert: ({ beside, container }) => {
        const answers: ((content: string) => void)[] = [];
        const data = () => new Promise<string>((resolve) => answers.push(resolve));
        beside(trigger({ data }));
        return atTheDesk(container, async ({ blobs, press, pass }) => {
          const shown = () => controlIn(container).textContent;
          expect([answers.length, shown()], "before a press").toEqual([0, "Download"]);
          await press();
          await press();
          expect([answers.length, shown()], "at work").toEqual([1, "Loading"]);
          expect(blobs, "at work").toEqual([]);
          answers[0]?.(order);
          await pass(0);
          expect(await blobs[0]?.text()).toBe(order);
          expect(shown(), "after").toBe("Download");
          await press();
          expect(answers, "a second download").toHaveLength(2);
        });
      },
      status: "holds",
    },
    {
      id: "DownloadTrigger.on-download-complete.called",
      says: "onDownloadComplete is called once the link was clicked, for a text and for a function that gives it at once",
      about: "prop onDownloadComplete",
      fixture: fixture("Box", {}),
      assert: ({ beside, container }) => {
        const onDownloadComplete = vi.fn();
        const { update } = beside(trigger({ onDownloadComplete }));
        return atTheDesk(container, async ({ saved, press }) => {
          onDownloadComplete.mockImplementation(() => {
            expect(saved.length).toBe(onDownloadComplete.mock.calls.length);
          });
          await press();
          expect(onDownloadComplete, "a text").toHaveBeenCalledTimes(1);
          update({ data: () => order });
          await press();
          expect(onDownloadComplete, "a function").toHaveBeenCalledTimes(2);
        });
      },
      status: "holds",
    },
    {
      id: "DownloadTrigger.on-error.called",
      says: "onError is called with the error of a data function that throws or rejects, and of a browser that takes no file, no onDownloadComplete follows, and loading ends",
      about: "prop onError",
      fixture: fixture("Box", {}),
      assert: ({ beside, container }) => {
        const onError = vi.fn();
        const onDownloadComplete = vi.fn();
        const { update } = beside(
          trigger({ data: () => Promise.reject(refused), onError, onDownloadComplete }),
        );
        return atTheDesk(
          container,
          async ({ press }) => {
            await press();
            expect(onError.mock.calls, "rejects").toEqual([[refused]]);
            expect(controlIn(container).textContent, "loading").toBe("Download");
            update({ data: refusesTheFile });
            await press();
            expect(onError, "throws").toHaveBeenCalledTimes(2);
            update({ data: order });
            await press();
            expect(onError, "no file taken").toHaveBeenCalledTimes(3);
            expect(onDownloadComplete).not.toHaveBeenCalled();
          },
          refusesTheFile,
        );
      },
      status: "holds",
    },
    {
      id: "DownloadTrigger.on-error.not-given",
      says: "without onError the error is thrown: at the page for a text, and as an unhandled rejection for a function, after which loading ends",
      about: "prop onError",
      fixture: trigger(),
      assert: async ({ container, update }) => {
        const pressed = () =>
          errorsRaisedBy(() => atTheDesk(container, ({ press }) => press(), refusesTheFile));
        expect(await pressed(), "a text").toEqual([refused]);
        update({ data: () => Promise.reject(refused) });
        expect(await pressed(), "a function").toEqual([refused]);
        expect(controlIn(container).textContent, "loading").toBe("Download");
      },
      status: "holds",
    },
    {
      id: "DownloadTrigger.on-error.not-of-the-app",
      says: "an error that onDownloadComplete throws does not reach onError",
      about: "prop onError",
      fixture: fixture("Box", {}),
      assert: async ({ beside, container }) => {
        const onError = vi.fn();
        const { update } = beside(trigger({ onError, onDownloadComplete: refusesTheFile }));
        const pressed = () => errorsRaisedBy(() => atTheDesk(container, ({ press }) => press()));
        expect(await pressed(), "a text").toEqual([refused]);
        update({ data: () => order });
        expect(await pressed(), "a function").toEqual([refused]);
        expect(onError).not.toHaveBeenCalled();
      },
      status: "holds",
    },
    {
      id: "DownloadTrigger.data.loading",
      says: "download saves nothing and raises nothing while its data is still loading, and saves it once it is there",
      about: "prop data",
      fixture: trigger({ data: stillLoading }),
      assert: ({ container, update }) =>
        atTheDesk(container, async ({ saved, press }) => {
          await press();
          expect(saved, "while it loads").toEqual([]);
          update({ data: order });
          await press();
          expect(saved, "once it is there").toHaveLength(1);
        }),
      status: "holds",
    },
    {
      id: "DownloadTrigger.lifecycle.after-dispose",
      says: "a download at work when the DownloadTrigger leaves is saved, and one asked for after is not, also when its data came from the accessor of the <Show> that removed it",
      about: "prop data",
      fixture: fixture("Box", {}),
      assert: ({ beside, container }) => {
        let answer: ((content: string) => void) | undefined;
        const data = () =>
          new Promise<string>((resolve) => {
            answer = resolve;
          });
        const { update } = beside({ ...trigger({ data }), givenThroughShow: "data" });
        const control = controlIn(container);
        return atTheDesk(container, async ({ saved, pass, press }) => {
          await press();
          update({ data: undefined });
          expect(container.contains(control), "still on the page").toBe(false);
          answer?.(order);
          await pass(0);
          expect(saved, "the one at work").toHaveLength(1);
          control.click();
          await pass(0);
          expect(saved, "one asked for after").toHaveLength(1);
        });
      },
      status: "holds",
    },
  ],
};
