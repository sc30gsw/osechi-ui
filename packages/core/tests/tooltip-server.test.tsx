import { type JSX, renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { DirectionProvider, OsechiProvider, Popover, Tooltip } from "#/dist/index.js";
import type { TooltipProps } from "#/src/index.ts";
import { elementsOf } from "#/tests/markup.ts";

const rendered = (view: () => JSX.Element) =>
  renderToString(() => <OsechiProvider>{view()}</OsechiProvider>);

function buttonOf(html: string) {
  const [button] = elementsOf(html).filter(({ tag }) => tag === "button");
  return Object.fromEntries(button.attributes);
}

const save = () => <button class="mine">Save</button>;

test("the server writes the target as it is, and nothing of a closed tooltip", () => {
  const html = rendered(() => (
    <Tooltip label="Saves the page" withinPortal={false}>
      {save()}
    </Tooltip>
  ));
  expect(html).not.toContain("Saves the page");
  expect(buttonOf(html)).toMatchObject({ class: "mine" });
  expect(buttonOf(html)).not.toHaveProperty("aria-describedby");
});

test("the server writes an open tooltip in place, and nothing of one in a portal", () => {
  const opened = (withinPortal: boolean) =>
    rendered(() => (
      <Tooltip label="Saves the page" opened withinPortal={withinPortal}>
        {save()}
      </Tooltip>
    ));
  expect(opened(false)).toContain("Saves the page");
  expect(opened(true)).not.toContain("Saves the page");
});

test("the server renders a tooltip for a target elsewhere without reading the page, and its label not yet", () => {
  const html = rendered(() => (
    <>
      <Tooltip label="By a selector" opened target="#save" withinPortal={false} />
      <Tooltip
        label="By a function"
        opened
        target={() => document.querySelector("#save")}
        withinPortal={false}
      />
      {save()}
    </>
  ));
  expect(html).not.toContain("By a selector");
  expect(html).not.toContain("By a function");
});

test("the server writes a floating tooltip in place with no role, and nothing of one in a portal", () => {
  const floating = (withinPortal: boolean) =>
    rendered(() => (
      <Tooltip.Floating label="Drop here" withinPortal={withinPortal}>
        {save()}
      </Tooltip.Floating>
    ));
  expect(floating(false)).toContain("Drop here");
  expect(floating(false)).not.toContain('role="tooltip"');
  expect(floating(true)).not.toContain("Drop here");
});

test("the server refuses text and a function that takes arguments as a target, as the browser does", () => {
  const given = (child: unknown) => () =>
    renderToString(() => <Tooltip label="Tip">{child as never}</Tooltip>);
  expect(given(() => <b>One</b>)()).toContain("<b>One</b>");
  expect(given("text")).toThrow("Tooltip takes one element");
  expect(given((_given: object) => <b>One</b>)).toThrow("Tooltip takes one element");
});

test("a Tooltip.Group adds nothing to the page", () => {
  expect(rendered(() => <Tooltip.Group openDelay={500}>{save()}</Tooltip.Group>)).toBe(
    rendered(save),
  );
});

test("the server renders a Popover on a target that has shown tooltips in place", () => {
  const html = rendered(() => (
    <Popover>
      <Popover.Target>
        <Tooltip.Floating label="Beside" withinPortal={false}>
          <Tooltip label="Tip" opened withinPortal={false}>
            {save()}
          </Tooltip>
        </Tooltip.Floating>
      </Popover.Target>
      <Popover.Dropdown>Content</Popover.Dropdown>
    </Popover>
  ));
  expect(html).toContain("Beside");
  expect(html).toContain("Tip");
  expect(buttonOf(html)).toMatchObject({ class: "mine" });
});

test("the server puts the arrow of an aligned tooltip near the start of its target, on the right in a right-to-left page", () => {
  const arrowIn = (initialDirection: "ltr" | "rtl") => {
    const html = renderToString(() => (
      <DirectionProvider initialDirection={initialDirection}>
        <Tooltip
          label="Tip"
          opened
          position="bottom-start"
          withArrow
          arrowOffset={7}
          withinPortal={false}
        >
          <button type="button">Target</button>
        </Tooltip>
      </DirectionProvider>
    ));
    const arrow = elementsOf(html).find(({ attributes }) =>
      attributes.some(([name, value]) => name === "role" && value === "presentation"),
    );
    if (arrow === undefined) throw new Error("the tooltip has no arrow.");
    return String(new Map(arrow.attributes).get("style"));
  };
  expect(arrowIn("ltr")).toMatch(/(?:^|;)left:\s*7px/);
  expect(arrowIn("rtl")).toMatch(/(?:^|;)right:\s*7px/);
});

const styleOfTheTooltip = (html: string) => {
  const tooltip = elementsOf(html).find(({ attributes }) =>
    attributes.some(([name, value]) => name === "role" && value === "tooltip"),
  );
  if (tooltip === undefined) throw new Error("the page has no tooltip.");
  const declarations = String(new Map(tooltip.attributes).get("style")).split(";");
  return Object.fromEntries(
    declarations.filter(Boolean).map((declaration) => {
      const colon = declaration.indexOf(":");
      return [declaration.slice(0, colon).trim(), declaration.slice(colon + 1).trim()];
    }),
  );
};

const shownWith = (given: Partial<TooltipProps>, env?: "test") =>
  styleOfTheTooltip(
    renderToString(() => (
      <OsechiProvider env={env}>
        <Tooltip label="Tip" opened withinPortal={false} {...given}>
          {save()}
        </Tooltip>
      </OsechiProvider>
    )),
  );

test("only multiline text with no width of the app's own is as wide as 20rem at most", () => {
  const widest = "min(20rem, calc(100vw - 1rem))";
  expect(shownWith({ multiline: true })["max-width"]).toBe(widest);
  expect(shownWith({})).not.toHaveProperty("max-width");
  expect(shownWith({ multiline: true, w: 240 })).not.toHaveProperty("max-width");
  expect(shownWith({ multiline: true, maw: 200 })["max-width"]).not.toBe(widest);
});

test("in the test environment a tooltip moves in no time and waits for no delay, and elsewhere as it is told", () => {
  const transitionProps = { duration: 300, exitDuration: 200, enterDelay: 50, exitDelay: 70 };
  const timesIn = (env?: "test") => {
    const style = shownWith({ transitionProps }, env);
    return ["enter-duration", "exit-duration", "enter-delay", "exit-delay"].map(
      (name) => style[`--layer-${name}`],
    );
  };
  expect(timesIn()).toEqual(["300ms", "200ms", "50ms", "70ms"]);
  expect(timesIn("test")).toEqual(["0ms", "0ms", "initial", "initial"]);
});

test("the corner of a tooltip is square only where an arrow is merged into it", () => {
  const merged = { arrowPosition: "merge", position: "bottom-start" } as const;
  const corners = (given: Partial<TooltipProps>) =>
    Object.keys(shownWith(given)).filter((name) => name.endsWith("-radius"));
  expect(corners({ ...merged, withArrow: true })).toEqual(["border-top-left-radius"]);
  expect(corners(merged)).toEqual([]);
  expect(corners({ ...merged, arrowPosition: "side", withArrow: true })).toEqual([]);
});

test.for([
  ["top", "translateY(4px)"],
  ["right", "translateX(-4px)"],
  ["bottom", "translateY(-4px)"],
  ["left", "translateX(4px)"],
] as const)("a tooltip at the %s grows out of its target", ([position, from]) => {
  expect(
    Object.values(shownWith({ position, opened: false, keepMounted: true })).join(";"),
  ).toContain(from);
});
