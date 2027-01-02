import { createSignal, flush, For, Show } from "solid-js";
import { expect, test, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { framesDrawn } from "#/tests/moments.ts";
import { library, logged, shown } from "#/tests/popover-pages.tsx";
import { refusesDiagnostics, threeSteps, tourPage } from "#/tests/tour-pages.tsx";

const { createTour, Tour } = library;

refusesDiagnostics();

test("the tour shows one step at a time beside its target, and Next, Back, Skip and Close move through it", () => {
  const log = logged();
  using page = tourPage({ log });
  expect(page.part("tooltip")).toBeNull();
  page.start();
  expect(page.partOf("title").textContent).toBe("Title 1");
  expect(page.partOf("body").textContent).toBe("Body 1");
  expect(page.partOf("stepCounter").textContent).toBe("1 of 3");
  expect(page.buttonOf("Back")).toBeUndefined();
  page.press("Next");
  expect(page.partOf("title").textContent).toBe("Title 2");
  page.press("Back");
  page.press("Next");
  page.press("Next");
  expect(page.buttonOf("Next")).toBeUndefined();
  page.press("Close");
  expect(page.isActive()).toBe(false);
  expect(log.said.join(" ")).toBe(
    [
      "open0",
      "change1 close0 open1",
      "change0 close1 open0",
      "change1 close0 open1",
      "change2 close1 open2",
      "close2 ended change0",
    ].join(" "),
  );
  page.start();
  expect(page.partOf("title").textContent).toBe("Title 1");
  page.press("Skip");
  expect(page.isActive()).toBe(false);
});

test("the callbacks of a step run after those of the tour", () => {
  const log = logged();
  using page = tourPage({
    log,
    steps: threeSteps.map((step, index) => ({
      ...step,
      onStepOpen: log.say(`own open${index}`),
      onStepClose: log.say(`own close${index}`),
    })),
  });
  page.start();
  page.press("Next");
  expect(log.said).toEqual([
    "open0",
    "own open0",
    "change1",
    "close0",
    "own close0",
    "open1",
    "own open1",
  ]);
});

test("a tour whose app keeps it active after onClose reports the step closed once and stays", () => {
  const log = logged();
  using page = tourPage({ log, keepsActive: true });
  page.start();
  page.press("Skip");
  page.press("Skip");
  expect(log.said).toEqual(["open0", "close0", "ended", "ended"]);
  expect(page.part("tooltip")).not.toBeNull();
  page.press("Next");
  expect(log.said.slice(4)).toEqual(["change1", "open1"]);
});

test("a given step is the app's: the tour asks for another and keeps its own", () => {
  const log = logged();
  using page = tourPage({ log, tour: { step: 1 } });
  page.start();
  page.press("Next");
  expect(page.partOf("title").textContent).toBe("Title 2");
  expect(log.said).toEqual(["open1", "change2"]);
  page.setTour({ step: 2 });
  expect(page.partOf("title").textContent).toBe("Title 3");
  page.stop();
  page.start();
  expect(page.partOf("title").textContent).toBe("Title 3");
});

test("a step that is not one of the steps shows nothing, and the overlay with it", () => {
  using page = tourPage({ tour: { step: 7 } });
  page.start();
  expect(page.part("tooltip")).toBeNull();
  expect(page.part("overlay")).toBeNull();
});

test("Tour.Step is read through Show, For and a component of the app", () => {
  const Later = () => <Tour.Step title="From a component" />;
  using page = shown(() => (
    <Tour active defaultStep={2} transitionProps={{ duration: 0 }}>
      <Show when={true}>
        <Tour.Step title="From Show" />
      </Show>
      <For each={["From For"]}>{(title) => <Tour.Step title={title} />}</For>
      <Later />
    </Tour>
  ));
  expect(document.querySelector(".osechi-Tour-title")?.textContent).toBe("From a component");
  expect(document.querySelector(".osechi-Tour-stepCounter")?.textContent).toBe("3 of 3");
  expect(page.host.textContent).toBe("");
});

test("Tour.Root draws the parts the app places in it, and createTour reads and moves it", async () => {
  const Counter = () => {
    const tour = createTour();
    return (
      <button data-testid="own" onClick={() => tour.setStep(2)} type="button">
        {tour.step()} {tour.stepsCount()} {tour.labels().skip}
      </button>
    );
  };
  const closed = vi.fn<() => void>();
  using page = shown(() => (
    <Tour.Root active labels={{ skip: "Leave" }} onClose={closed} stepsCount={3}>
      <Tour.Overlay targetRect={{ top: 10, left: 20, width: 30, height: 40 }} />
      <Tour.Tooltip mounted transitionProps={{ duration: 0 }}>
        <Tour.CloseButton />
        <Tour.Title>Own title</Tour.Title>
        <Tour.Body id="own-body">Own body</Tour.Body>
        <Tour.Navigation />
        <Counter />
      </Tour.Tooltip>
    </Tour.Root>
  ));
  const dialog = document.querySelector<HTMLElement>("[role=dialog]");
  const title = document.querySelector("h3");
  expect(dialog?.getAttribute("aria-labelledby")).toBe(title?.id);
  expect(dialog?.getAttribute("aria-describedby")).toBe("own-body");
  expect(dialog?.hasAttribute("aria-label")).toBe(false);
  expect(page.get("own").textContent).toBe("0 3 Leave");
  page.get("own").click();
  flush();
  expect(page.get("own").textContent).toBe("2 3 Leave");
  document.querySelector<HTMLElement>("[aria-label=Close]")?.click();
  expect(closed).toHaveBeenCalledTimes(1);
});

test("createTour works in the title and in the content of a Tour.Step", () => {
  const Where = (props: { readonly part: string }) => {
    const tour = createTour();
    return (
      <button data-testid={props.part} onClick={() => tour.setStep(1)} type="button">
        {tour.step()} of {tour.stepsCount()}
      </button>
    );
  };
  using page = shown(() => (
    <Tour active transitionProps={{ duration: 0 }}>
      <Tour.Step title={<Where part="title" />}>
        <Where part="body" />
      </Tour.Step>
      <Tour.Step title="Second" />
    </Tour>
  ));
  expect([page.get("title").textContent, page.get("body").textContent]).toEqual([
    "0 of 2",
    "0 of 2",
  ]);
  page.get("body").click();
  flush();
  expect(document.querySelector(".osechi-Tour-title")?.textContent).toBe("Second");
});

test("a step that comes or goes leaves the text and the focus of a field in the open step", async () => {
  const [more, setMore] = createSignal(false);
  using page = shown(() => (
    <Tour active transitionProps={{ duration: 0 }}>
      <Tour.Step title="Name">
        <input data-testid="name" />
      </Tour.Step>
      <Show when={more()}>
        <Tour.Step title="More" />
      </Show>
    </Tour>
  ));
  await framesDrawn();
  const field = page.get("name");
  field.focus();
  await userEvent.keyboard("Ada");
  for (const count of [2, 1]) {
    setMore(count === 2);
    flush();
    expect(document.querySelector(".osechi-Tour-stepCounter")?.textContent).toBe(`1 of ${count}`);
    expect(page.get("name")).toBe(field);
    expect(field).toHaveProperty("value", "Ada");
    expect(document.activeElement).toBe(field);
  }
});

test("a dialog with two Tour.Title has the name of the later one, and of the other when either goes", () => {
  const [given, setGiven] = createSignal(["First", "Later"]);
  using _page = shown(() => (
    <Tour.Root active stepsCount={2}>
      <Tour.Tooltip mounted transitionProps={{ duration: 0 }}>
        <For each={given()}>{(title) => <Tour.Title>{title}</Tour.Title>}</For>
      </Tour.Tooltip>
    </Tour.Root>
  ));
  const name = () => {
    const id = document.querySelector("[role=dialog]")?.getAttribute("aria-labelledby");
    return id ? document.getElementById(id)?.textContent : undefined;
  };
  const nameWith = (titles: string[]) => {
    setGiven(titles);
    flush();
    return name();
  };
  expect(name()).toBe("Later");
  expect(nameWith(["First"])).toBe("First");
  expect(nameWith(["First", "Later"])).toBe("Later");
  expect(nameWith(["Later"])).toBe("Later");
  expect(nameWith([])).toBeUndefined();
});

test.each([
  ["its own step", undefined],
  ["a step the app keeps", 0],
])(
  "with %s a tour is told of each step asked for in one callback, and ends on the last",
  (_name, step) => {
    const changed = vi.fn<(step: number) => void>();
    const There = () => {
      const tour = createTour();
      const goThereAndBack = () => {
        tour.setStep(2);
        tour.setStep(0);
        tour.setStep(0);
      };
      return (
        <button data-testid="there" onClick={goThereAndBack} type="button">
          {tour.step()}
        </button>
      );
    };
    using page = shown(() => (
      <Tour.Root active onStepChange={changed} step={step} stepsCount={3}>
        <There />
      </Tour.Root>
    ));
    page.get("there").click();
    flush();
    expect(page.get("there").textContent).toBe("0");
    expect(changed.mock.calls).toEqual([[2], [0]]);
  },
);
