import { type JSX, render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, beforeAll, expect, onTestFinished, test } from "vite-plus/test";
import { commands, page } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";
import { linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";

const { createAgent } = await import("#/dist/headless.js");
const { Button, CloseButton, IconButton, LoadingOverlay, OsechiProvider, Skeleton, Toggle } =
  (await import("#/dist/index.js")) as typeof Library;

beforeAll(linkLibraryStylesheets);
afterEach(async () => {
  await commands.releasePress();
  await commands.takePointerAway();
});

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
  await expect
    .poll(() => {
      const { a, b, c, d, e, f } = new DOMMatrix(lookOf(host, "#alone").transform);
      return {
        scale: [a, b, c, d].map((each) => Number(each.toFixed(4))),
        shiftUnderATenth: Math.hypot(e, f) < 0.1,
      };
    })
    .toEqual({ scale: [0.97, 0, 0, 0.97], shiftUnderATenth: true });
  await commands.releasePress();
  await commands.pressOn("#joined");

  await expect.poll(() => host.querySelector("#joined:active")).not.toBeNull();
  expect(lookOf(host, "#joined").transform).toBe("none");
});

test("a pressed Toggle shrinks", async () => {
  const host = mounted(() => <Toggle id="toggle">Bold</Toggle>);

  await commands.pressOn("#toggle");
  await expect.poll(() => lookOf(host, "#toggle").transform).toBe("matrix(0.97, 0, 0, 0.97, 0, 0)");
});

async function lightnessIn(element: HTMLElement) {
  const base64 = await page.screenshot({ element, base64: true, save: false });
  const image = new Image();
  image.src = `data:image/png;base64,${base64}`;
  await image.decode();
  const context = new OffscreenCanvas(image.width, image.height).getContext("2d");
  if (context === null) throw new Error("The browser gives no canvas to read the picture with.");
  context.drawImage(image, 0, 0);
  const scale = image.width / element.offsetWidth;
  return (x: number, y: number) =>
    context.getImageData(Math.round(x * scale), Math.round(y * scale), 1, 1).data[0] ?? 0;
}

const onWhite = (dir: "ltr" | "rtl", view: () => JSX.Element) =>
  mounted(() => (
    <div
      id="card"
      dir={dir}
      style={{ background: "white", padding: "20px", width: "fit-content", "line-height": 0 }}
    >
      {view()}
    </div>
  )).querySelector("#card") as HTMLElement;

const margin = 20;
const white = 255;
const leastStepFromWhite = 12;

test("in light mode a default Button is white, and its edge shows all the way round on a white card", async () => {
  const card = onWhite("ltr", () => <Button variant="default" w={80} />);
  const at = await lightnessIn(card);
  const { width, height } = (card.firstElementChild as HTMLElement).getBoundingClientRect();
  const darkestNear = (points: readonly (readonly [x: number, y: number])[]) =>
    Math.min(...points.map(([x, y]) => at(x, y)));
  const steps = [-1, 0, 1];

  expect(at(margin + width / 4, margin + height / 2), "its face").toBe(white);
  for (const [side, points] of Object.entries({
    top: steps.map((step) => [margin + width / 2, margin + step] as const),
    bottom: steps.map((step) => [margin + width / 2, margin + height + step] as const),
    left: steps.map((step) => [margin + step, margin + height / 2] as const),
    right: steps.map((step) => [margin + width + step, margin + height / 2] as const),
  })) {
    expect(white - darkestNear(points), side).toBeGreaterThanOrEqual(leastStepFromWhite);
  }
});

const besideARaisedOne = {
  default: { variant: "default" },
  "disabled default": { variant: "default", disabled: true },
  subtle: { variant: "subtle" },
} as const;
type JoinedProps = {
  id?: string;
  w: number;
  h: number;
  variant: "default" | "subtle";
  disabled?: boolean;
  unstyled?: boolean;
  style?: JSX.CSSProperties;
};
const joinedFamilies = [
  {
    name: "Button",
    Group: Button.Group,
    Section: Button.GroupSection,
    Member: (props: JoinedProps) => <Button {...props} />,
  },
  {
    name: "IconButton",
    Group: IconButton.Group,
    Section: IconButton.GroupSection,
    Member: (props: JoinedProps) => <IconButton aria-label="Star" {...props} />,
  },
];
const joinedWays = joinedFamilies.flatMap((family) =>
  Object.entries(besideARaisedOne).flatMap(([neighbour, props]) =>
    (
      [
        ["ltr", "horizontal"],
        ["rtl", "horizontal"],
        ["ltr", "vertical"],
      ] as const
    ).map(([dir, orientation]) => ({ ...family, neighbour, props, dir, orientation })),
  ),
);

test.for(joinedWays)(
  "the shadow of a default $name in a $orientation $dir group stays off a $neighbour one before it, after it and at both sides",
  async ({ Group, Member, props, dir, orientation }) => {
    const side = 60.4;
    const size = { w: side, h: side };
    const raised = { variant: "default" } as const;

    for (const members of [
      [raised, props],
      [props, raised],
      [props, raised, props],
    ]) {
      const card = onWhite(dir, () => (
        <Group orientation={orientation}>
          {members.map((member) => (
            <Member {...size} {...member} />
          ))}
        </Group>
      ));
      const at = await lightnessIn(card);
      const seams = members.slice(1).map((_, index) => margin + (index + 1) * side - index);
      const besideTheSeams = seams.flatMap((seam) =>
        Array.from({ length: 13 }, (_, step) => seam - 6 + step),
      );
      const across = margin + side / 8;

      expect(
        besideTheSeams.map((along) =>
          orientation === "horizontal" ? at(along, across) : at(across, along),
        ),
        members.map(({ variant }) => variant).join(", "),
      ).toEqual(besideTheSeams.map(() => white));
    }
  },
);

const unbrokenWays = joinedFamilies.flatMap((family) =>
  [
    { side: 60, borderWidth: 1 },
    { side: 60, borderWidth: 2 },
    { side: 60, borderWidth: 3 },
    { side: 60.3, borderWidth: 1 },
    { side: 60.5, borderWidth: 1 },
    { side: 60.7, borderWidth: 1 },
  ].flatMap((sizes) =>
    (
      [
        ["ltr", "horizontal"],
        ["rtl", "horizontal"],
        ["ltr", "vertical"],
      ] as const
    ).map(([dir, orientation]) => ({ ...family, ...sizes, dir, orientation })),
  ),
);

test.for(unbrokenWays)(
  "the shadow of a $orientation $dir group of default $name parts runs on unbroken where they join, each $side px long with borderWidth $borderWidth",
  async ({ Group, Member, side, borderWidth, dir, orientation }) => {
    const size = orientation === "horizontal" ? { w: side, h: 60 } : { w: 60, h: side };
    const card = onWhite(dir, () => (
      <Group orientation={orientation} borderWidth={borderWidth}>
        {[0, 1, 2].map(() => (
          <Member {...size} variant="default" />
        ))}
      </Group>
    ));
    const at = await lightnessIn(card);
    const justOutside = margin + 60;
    const shadowAt = (along: number) =>
      orientation === "horizontal" ? at(along, justOutside) : at(justOutside, along);
    const fromTheMiddleOfTheFirstToThatOfTheLast = Array.from(
      { length: Math.floor(2 * (side - borderWidth)) },
      (_, step) => margin + side / 2 + step,
    );
    const shades = fromTheMiddleOfTheFirstToThatOfTheLast.map(shadowAt);

    expect(white - Math.max(...shades), "its lightest point").toBeGreaterThanOrEqual(
      leastStepFromWhite,
    );
    expect(Math.max(...shades) - Math.min(...shades), "its spread").toBeLessThanOrEqual(
      leastStepFromWhite / 2,
    );
  },
);

const directions = [
  { dir: "ltr", orientation: "horizontal" },
  { dir: "rtl", orientation: "horizontal" },
  { dir: "ltr", orientation: "vertical" },
] as const;

test.for(joinedFamilies.flatMap((family) => directions.map((way) => ({ ...family, ...way }))))(
  "the shadow of a $orientation $dir group of default $name parts closes both its ends and follows their round corners",
  async ({ Group, Member, dir, orientation }) => {
    const side = 60;
    const card = onWhite(dir, () => (
      <Group orientation={orientation}>
        {[0, 1, 2].map(() => (
          <Member w={side} h={side} variant="default" style={{ "border-radius": "30px" }} />
        ))}
      </Group>
    ));
    const { width, height } = (card.firstElementChild as HTMLElement).getBoundingClientRect();
    const at = await lightnessIn(card);
    const long = orientation === "horizontal" ? width : height;
    const pointOf = (along: number, across: number) =>
      orientation === "horizontal"
        ? at(margin + along, margin + across)
        : at(margin + across, margin + along);

    for (const end of [0, long]) {
      const around = [-1, 0, 1].map((step) => pointOf(end + step, side / 2));
      expect(Math.min(...around), `the end at ${end}`).toBeLessThan(white);
    }
    for (const nearACorner of [6, long - 6]) {
      expect(pointOf(nearACorner, -2), `the corner at ${nearACorner}`).toBe(white);
    }
  },
);

test.for(joinedFamilies)(
  "a link in a default section of a $name group is under the pointer",
  ({ Group, Member, Section }) => {
    const host = mounted(() => (
      <Group>
        <Member w={60} h={60} variant="default" />
        <Section variant="default">
          <a href="#section">Two</a>
        </Section>
      </Group>
    ));
    const link = host.querySelector("a") as HTMLElement;
    const { x, y, width, height } = link.getBoundingClientRect();

    expect(document.elementFromPoint(x + width / 2, y + height / 2)).toBe(link);
  },
);

test.for(joinedFamilies)(
  "a default $name in a group has no shadow when it is unstyled or when it turns the shadow colour off itself",
  ({ Group, Member }) => {
    const size = { w: 60, h: 60 };
    const card = onWhite("ltr", () => (
      <Group>
        <Member {...size} variant="default" />
        <Member {...size} variant="default" unstyled />
        <Member
          {...size}
          variant="default"
          style={{ "--osechi-color-raised-shadow": "transparent" }}
        />
      </Group>
    ));
    const [raised, unstyled, turnedOff] = Array.from(card.querySelectorAll("button"), (button) =>
      getComputedStyle(button, "::after").boxShadow.replaceAll(
        /rgba\(0, 0, 0, 0\)|transparent/g,
        "no colour",
      ),
    );

    expect(raised).toContain("0.12");
    expect(unstyled).toBe("none");
    expect(turnedOff?.match(/no colour/g)).toHaveLength(3);
  },
);

const partNameSettings = [{ classNamesPrefix: "app" }, { withStaticClasses: false }] as const;

test.for(
  joinedFamilies.flatMap((family) =>
    partNameSettings.map((setting) => ({ ...family, setting, given: JSON.stringify(setting) })),
  ),
)(
  "a group of $name parts and a section joins them under $given as it does without it",
  async ({ Group, Member, Section, setting }) => {
    const size = { w: 60, h: 60 };
    const members = (id: string) => (
      <Group>
        <Member {...size} variant="default" />
        <Section variant="default">Two</Section>
        <Member {...size} id={id} variant="default" />
      </Group>
    );
    const host = mounted(() => [
      members("named"),
      <OsechiProvider {...setting}>{members("renamed")}</OsechiProvider>,
    ]);
    const joinsOf = (group: Element) =>
      Array.from(group.children, (child) => ({
        shadow: getComputedStyle(child).boxShadow,
        line: getComputedStyle(child, "::before").content,
        groupShadow: getComputedStyle(child, "::after").boxShadow,
      }));
    const [named, renamed] = Array.from(host.querySelectorAll('[role="group"]'), joinsOf);

    expect(named?.map(({ shadow, line }) => [shadow, line])).toEqual([
      ["none", "none"],
      ["none", '""'],
      ["none", '""'],
    ]);
    expect(renamed).toEqual(named);
    await commands.pressOn("#renamed");
    await expect.poll(() => host.querySelector("#renamed:active")).not.toBeNull();
    expect(lookOf(host, "#renamed").transform).toBe("none");
  },
);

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
    const [busy, setBusy] = createSignal(false);
    const host = mounted(() => view(busy));
    const part = (of: string) => host.querySelector(`.osechi-${name}-${of}`);
    const moving = () => part("loader")?.firstElementChild as HTMLElement | null | undefined;
    const contentLook = getComputedStyle(part(content) as HTMLElement);

    expect([contentLook.transitionProperty, contentLook.transitionDuration]).toEqual([
      "opacity",
      "0.15s",
    ]);
    for (const turn of ["first", "second"]) {
      for (const [next, shown] of [
        [true, "0"],
        [false, "1"],
      ] as const) {
        setBusy(next);
        flush();
        await expect
          .poll(() => moving()?.style.transitionProperty, { message: turn })
          .toBe("opacity");
        expect(moving()?.style.transform).toBe("");
        await expect.poll(() => contentLook.opacity).toBe(shown);
      }
      await expect.poll(() => part("loader"), { message: turn }).toBeNull();
    }
  },
);

test("an agent can press a Button, and is told that a disabled or a loading one takes no press", async () => {
  mounted(() => [
    <Button>Save</Button>,
    <Button disabled>Send</Button>,
    <Button loading>Load</Button>,
  ]);
  const agent = await createAgent();
  const seen = agent.snapshot().filter(({ component }) => component === "button");
  expect(seen.map(({ label, disabled, actions }) => ({ label, disabled, actions }))).toEqual([
    { label: "Save", disabled: undefined, actions: ["press"] },
    { label: "Send", disabled: true, actions: [] },
    { label: "Load", disabled: true, actions: [] },
  ]);
});
