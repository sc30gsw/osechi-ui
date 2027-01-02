import { createComponent, renderToStream } from "@solidjs/web";
import { createMemo, Errored, Loading } from "solid-js";
import { expect, test, vi } from "vite-plus/test";
import type { GridProps } from "#/src/index.ts";
import { library } from "#/tests/built-library.ts";

const breakpoints = { xs: "5em", sm: "10em", md: "20em", lg: "60em", xl: "70em" } as const;
const fallback = "Waiting for the column";
const columnDelay = 200;

type Sink = { write: (chunk: string) => void; end: () => void };

function AsyncColumn() {
  const span = createMemo(async () => {
    await new Promise((resolve) => setTimeout(resolve, columnDelay));
    return 6;
  });
  return createComponent(library.GridCol, {
    get span() {
      return { base: 12, md: span() };
    },
    offset: { md: 1 },
    children: "Half",
  });
}

const queried: Record<"media" | "container", GridProps> = {
  media: { type: "media" },
  container: { type: "container", breakpoints },
};

async function chunksFrom(grid: Parameters<typeof renderToStream>[0]): Promise<string[]> {
  const stream = renderToStream(grid);
  const chunks: string[] = [];
  await new Promise<void>((resolve) => {
    Reflect.apply(Reflect.get(stream, "pipe"), stream, [
      { write: (chunk) => chunks.push(String(chunk)), end: () => resolve() } satisfies Sink,
    ]);
  });
  return chunks;
}

function chunksOf(type: "media" | "container"): Promise<string[]> {
  return chunksFrom(() =>
    createComponent(library.Grid, {
      ...queried[type],
      gap: { base: "xs", md: "xl" },
      get children() {
        return createComponent(Loading, {
          fallback,
          get children() {
            return createComponent(AsyncColumn, {});
          },
        });
      },
    }),
  );
}

test.each(["media", "container"] as const)(
  "a Grid with %s queries streams its shell, with the fallback of a column that waits, before the column",
  async (type) => {
    const [shell = "", ...rest] = await chunksOf(type);

    expect(shell).toContain(fallback);
    expect(shell).toContain("osechi-Grid-root");
    expect(rest.join(""), "the column arrives in a later chunk").toContain("Half");
  },
);

const flexBasisRule = ".sx-col-flex-basis-c1-2{";
const offsetRule = ".sx-col-offset-c1-2{";

type Children = () => ReturnType<typeof createComponent>[];

function SecondAsyncColumn() {
  const span = createMemo(async () => {
    await new Promise((resolve) => setTimeout(resolve, columnDelay + 40));
    return 4;
  });
  return createComponent(library.GridCol, {
    get span() {
      return { base: 12, md: span() };
    },
    children: "Third",
  });
}

function WrappedColumn() {
  return createComponent(library.GridCol, { span: { base: 12, md: 6 }, children: "Wrapped" });
}

const waiting = (
  children: () => ReturnType<typeof createComponent> | ReturnType<typeof createComponent>[],
  boundary = fallback,
) =>
  createComponent(Loading, {
    fallback: boundary,
    get children() {
      return children();
    },
  });

const columnArrangements: [what: string, children: Children, arrived: string[]][] = [
  [
    "a column before a boundary that holds a waiting column",
    () => [
      createComponent(library.GridCol, { span: { base: 12, md: 6 }, children: "First" }),
      waiting(() => createComponent(AsyncColumn, {})),
    ],
    ["Half"],
  ],
  [
    "a column that is the fallback of a waiting column, and one after it",
    () => [
      createComponent(Loading, {
        get fallback() {
          return createComponent(library.GridCol, {
            span: { base: 12, md: 6 },
            children: fallback,
          });
        },
        get children() {
          return createComponent(AsyncColumn, {});
        },
      }),
      createComponent(library.GridCol, { span: { base: 12, md: 6 }, children: "Shell" }),
    ],
    ["Half"],
  ],
  [
    "a wrapped column after a boundary that holds a waiting column",
    () => [waiting(() => createComponent(AsyncColumn, {})), createComponent(WrappedColumn, {})],
    ["Half"],
  ],
  [
    "two sibling boundaries that each hold a waiting column",
    () => [
      waiting(() => createComponent(AsyncColumn, {}), "First fallback"),
      waiting(() => createComponent(SecondAsyncColumn, {}), "Second fallback"),
    ],
    ["Half", "Third"],
  ],
  [
    "a synchronous column and a waiting one in one boundary, and a column after it",
    () => [
      waiting(() => [
        createComponent(library.GridCol, { span: { base: 12, md: 6 }, children: "Beside async" }),
        createComponent(AsyncColumn, {}),
      ]),
      createComponent(library.GridCol, { span: { base: 12, md: 6 }, children: "Second" }),
    ],
    ["Beside async", "Half"],
  ],
];

const writtenRules = /<style[^>]*data-osechi-rules/g;

test.each(columnArrangements)(
  "in a streaming render, a container Grid writes its rules once, in the shell, with %s",
  { tags: ["rule:style-component-renders-carries"] },
  async (_, children, arrived) => {
    const [shell = "", ...rest] = await chunksFrom(() =>
      createComponent(library.Grid, {
        type: "container",
        breakpoints,
        get children() {
          return children();
        },
      }),
    );
    const later = rest.join("");

    expect(shell.match(writtenRules)).toHaveLength(1);
    expect(shell).toContain(flexBasisRule);
    expect(shell).toContain(offsetRule);
    expect(later).not.toMatch(writtenRules);
    for (const text of arrived) expect(later).toContain(text);
  },
);

test("a Breadcrumbs whose child waits streams every breadcrumb and separator first, with the fallback in the child's place", async () => {
  const Folder = () => {
    const name = createMemo(async () => {
      await new Promise((resolve) => setTimeout(resolve, columnDelay));
      return "Reports";
    });
    return <a href="#folder">{name()}</a>;
  };
  const [shell = "", ...rest] = await chunksFrom(() => (
    <library.Breadcrumbs separator="/">
      <a href="#home">Home</a>
      <Loading fallback={fallback}>
        <Folder />
      </Loading>
      <span>Current</span>
    </library.Breadcrumbs>
  ));
  const countOf = (html: string, part: string) =>
    html.split(`osechi-Breadcrumbs-${part}`).length - 1;

  expect(shell).toMatch(/Home[^]*Waiting for the column[^]*Current/);
  expect(countOf(shell, "breadcrumb")).toBe(3);
  expect(countOf(shell, "separator")).toBe(2);
  expect(rest.join(""), "the child arrives in a later chunk").toContain("Reports");
  expect(countOf(rest.join(""), "breadcrumb"), "alone").toBe(0);
});

test("a FocusTrap whose child waits lets the shell and the fallback of its boundary stream first", async () => {
  const Trapped = () => {
    const text = createMemo(async () => {
      await new Promise((resolve) => setTimeout(resolve, columnDelay));
      return "Trapped";
    });
    return createComponent(library.FocusTrap, {
      get children() {
        return text();
      },
    });
  };
  const [shell = "", ...rest] = await chunksFrom(() => waiting(() => createComponent(Trapped, {})));

  expect(shell).toContain(fallback);
  expect(rest.join("")).toContain("Trapped");
});

function AsyncStep() {
  const label = createMemo(async () => {
    await new Promise((resolve) => setTimeout(resolve, columnDelay));
    return "Loaded step";
  });
  return createComponent(library.Stepper.Step, {
    get label() {
      return label();
    },
  });
}

function LoadedSteps() {
  const labels = createMemo(async () => {
    await new Promise((resolve) => setTimeout(resolve, columnDelay));
    return ["Loaded step"];
  });
  return createMemo(() =>
    labels().map((label) => createComponent(library.Stepper.Step, { label })),
  ) as unknown as ReturnType<typeof createComponent>;
}

const stepperOf = (child: () => ReturnType<typeof createComponent>) =>
  createComponent(library.Stepper, {
    get children() {
      return child();
    },
  });

const stepInABoundary =
  "[osechi] Stepper.Step is inside an element, a Loading or an Errored, where its Stepper does not draw it. Take it out of the element, and put the Loading or the Errored around the Stepper or inside the content or the label of a step.";

const reportsOf = (warned: { readonly mock: { readonly calls: readonly unknown[][] } }) =>
  warned.mock.calls.map(([said]) => String(said)).filter((said) => said.startsWith("[osechi] "));

test("a Stepper that waits on the server streams its steps with a Loading around it, and reports a step inside one by its name", async () => {
  using warned = vi.spyOn(console, "warn").mockImplementation(() => {});
  const around = await chunksFrom(() =>
    waiting(() => stepperOf(() => createComponent(AsyncStep, {}))),
  );
  expect(around.join("")).toContain("Loaded step");
  expect(warned).not.toHaveBeenCalled();

  const inside = await chunksFrom(() =>
    stepperOf(() => waiting(() => createComponent(LoadedSteps, {}))),
  );
  expect(inside.join("")).not.toContain("<button");
  expect(reportsOf(warned)).toEqual([stepInABoundary]);
});

test.each([
  ["Loading", Loading],
  ["Errored", Errored],
] as const)(
  "a step that waits for nothing inside %s is reported by its name on the server, with the boundary and where it goes",
  async (_, Boundary) => {
    using warned = vi.spyOn(console, "warn").mockImplementation(() => {});
    const page = await chunksFrom(() =>
      stepperOf(() =>
        createComponent(Boundary, {
          fallback,
          get children() {
            return createComponent(library.Stepper.Step, { label: "Healthy" });
          },
        }),
      ),
    );
    expect(page.join("")).not.toContain("<button");
    expect(reportsOf(warned)).toEqual([stepInABoundary]);
  },
);
