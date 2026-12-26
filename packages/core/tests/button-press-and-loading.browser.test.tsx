import { type JSX, render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, beforeAll, expect, onTestFinished, test } from "vite-plus/test";
import { commands } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";
import { linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";

const { Button, CloseButton, IconButton, LoadingOverlay, Skeleton } =
  (await import("#/dist/index.js")) as typeof Library;

beforeAll(linkLibraryStylesheets);
afterEach(() => commands.releasePress());

function mounted(view: () => JSX.Element) {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(view, host);
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  return host;
}

const groups: readonly (readonly [name: string, view: () => JSX.Element])[] = [
  [
    "filled Button",
    () => [
      <Button id="alone">One</Button>,
      <Button.Group>
        <Button id="joined">Two</Button>
        <Button>Three</Button>
      </Button.Group>,
    ],
  ],
  [
    "filled IconButton",
    () => [
      <IconButton id="alone" aria-label="One" />,
      <IconButton.Group>
        <IconButton id="joined" aria-label="Two" />
        <IconButton aria-label="Three" />
      </IconButton.Group>,
    ],
  ],
];

const lookOf = (host: HTMLElement, selector: string) =>
  getComputedStyle(host.querySelector(selector) as HTMLElement);

test.for(groups)("a pressed %s shrinks, and in a group it keeps its size", async ([, view]) => {
  const host = mounted(view);

  await commands.pressOn("#alone");
  await expect.poll(() => lookOf(host, "#alone").transform).toBe("matrix(0.97, 0, 0, 0.97, 0, 0)");
  await commands.releasePress();
  await commands.pressOn("#joined");

  await expect.poll(() => host.querySelector("#joined:active")).not.toBeNull();
  expect(lookOf(host, "#joined").transform).toBe("none");
});

test("a LoadingOverlay in a group covers it, and a Skeleton in a group hides the button in it", () => {
  const host = mounted(() => (
    <Button.Group pos="relative">
      <Button>One</Button>
      <Skeleton visible width="auto">
        <Button>Two</Button>
      </Skeleton>
      <LoadingOverlay visible />
    </Button.Group>
  ));
  const group = host.firstElementChild as HTMLElement;
  const cover = getComputedStyle(
    host.querySelector(".osechi-Skeleton-root") as Element,
    "::before",
  );

  expect(lookOf(host, ".osechi-LoadingOverlay-root").position).toBe("absolute");
  expect(host.querySelector(".osechi-LoadingOverlay-root")?.clientHeight).toBe(group.clientHeight);
  expect([cover.opacity, cover.width]).toEqual(["1", lookOf(host, ".osechi-Skeleton-root").width]);
});

test("an unstyled Button in a group holds its own separator, and a position its app gives it stays", () => {
  const host = mounted(() => (
    <div style={{ position: "relative", height: "400px" }}>
      <Button.Group>
        <Button>One</Button>
        <Button id="bare" unstyled>
          Two
        </Button>
        <Button id="placed" pos="sticky">
          Three
        </Button>
      </Button.Group>
    </div>
  ));
  const bare = host.querySelector("#bare") as HTMLElement;

  expect(parseFloat(getComputedStyle(bare, "::before").height)).toBeCloseTo(
    bare.clientHeight / 2,
    0,
  );
  expect(lookOf(host, "#placed").position).toBe("sticky");
});

test("a CloseButton with text stays as wide as its text in a row that is short of space", () => {
  const host = mounted(() => (
    <div style={{ display: "flex", width: "100px" }}>
      <span style={{ "flex-shrink": 0, width: "90px" }}>Title</span>
      <CloseButton>Dismiss</CloseButton>
    </div>
  ));
  const button = host.querySelector(".osechi-CloseButton-root") as HTMLElement;

  expect(button.scrollWidth).toBe(button.clientWidth);
});

const loadingButtons: readonly (readonly [
  name: string,
  content: string,
  view: (loading: () => boolean) => JSX.Element,
])[] = [
  ["Button", "label", (loading) => <Button loading={loading()}>Save</Button>],
  [
    "IconButton",
    "icon",
    (loading) => (
      <IconButton aria-label="Save" loading={loading()}>
        S
      </IconButton>
    ),
  ],
];

test.for(loadingButtons)(
  "the loader of a %s takes the place of its %s by fading where it stands, and gives it back",
  async ([name, content, view]) => {
    const [loading, setLoading] = createSignal(false);
    const host = mounted(() => view(loading));
    const part = (of: string) => host.querySelector(`.osechi-${name}-${of}`);
    const moving = () => part("loader")?.firstElementChild as HTMLElement | null | undefined;
    const contentLook = getComputedStyle(part(content) as HTMLElement);

    expect([contentLook.transitionProperty, contentLook.transitionDuration]).toEqual([
      "opacity",
      "0.15s",
    ]);
    for (const [next, shown] of [
      [true, "0"],
      [false, "1"],
    ] as const) {
      setLoading(next);
      flush();
      await expect.poll(() => moving()?.style.transitionProperty).toBe("opacity");
      expect(moving()?.style.transform).toBe("");
      await expect.poll(() => contentLook.opacity).toBe(shown);
    }
    await expect.poll(() => part("loader")).toBeNull();
  },
);
