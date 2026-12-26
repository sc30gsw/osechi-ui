import { type JSX, render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, beforeAll, expect, onTestFinished, test } from "vite-plus/test";
import { commands } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";
import { linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";

const { Button, IconButton, LoadingOverlay, Skeleton } =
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
