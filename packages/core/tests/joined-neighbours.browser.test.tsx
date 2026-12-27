import { render } from "@solidjs/web";
import { afterAll, beforeAll, expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import { portalHost } from "#/tests/portal-host.ts";

const { Button, IconButton } = (await import("#/dist/index.js")) as typeof Library;

const stylesheet = document.createElement("link");

beforeAll(async () => {
  stylesheet.rel = "stylesheet";
  stylesheet.href = new URL("../dist/styles.css", import.meta.url).href;
  const loaded = new Promise((resolve, reject) => {
    stylesheet.addEventListener("load", resolve);
    stylesheet.addEventListener("error", reject);
  });
  document.head.append(stylesheet);
  await loaded;
});

afterAll(() => stylesheet.remove());

const round = "16px";
const thin = { "--button-bd": "1px solid", "--ai-bd": "1px solid" };
const corners = ["start-start", "start-end", "end-end", "end-start"] as const;

const groups = {
  Button: (orientation: "horizontal" | "vertical") => (
    <Button.Group orientation={orientation} borderWidth={4}>
      <Button radius={16} style={thin}>
        One
      </Button>
      <Button radius={16} style={thin}>
        Two
      </Button>
      <Button radius={16} style={thin}>
        Three
      </Button>
    </Button.Group>
  ),
  IconButton: (orientation: "horizontal" | "vertical") => (
    <IconButton.Group orientation={orientation} borderWidth={4}>
      <IconButton radius={16} style={thin} aria-label="One" />
      <IconButton radius={16} style={thin} aria-label="Two" />
      <IconButton radius={16} style={thin} aria-label="Three" />
    </IconButton.Group>
  ),
};

const joins = {
  horizontal: {
    axis: "inline",
    first: ["start-start", "end-start"],
    last: ["start-end", "end-end"],
  },
  vertical: {
    axis: "block",
    first: ["start-start", "start-end"],
    last: ["end-end", "end-start"],
  },
} as const;

test.each([
  ["Button", "horizontal"],
  ["Button", "vertical"],
  ["IconButton", "horizontal"],
  ["IconButton", "vertical"],
] as const)(
  "the neighbours in a %s.Group that is %s share one border and are round only at the group's ends, and the focused one is on top",
  (name, orientation) => {
    const host = portalHost();
    const dispose = render(() => groups[name](orientation), host);
    const { axis, first, last } = joins[orientation];
    const buttons = [...host.querySelectorAll("button")];
    const shown = buttons.map((button) => {
      const style = getComputedStyle(button);
      return {
        round: corners.filter(
          (corner) => style.getPropertyValue(`border-${corner}-radius`) === round,
        ),
        square: corners.filter(
          (corner) => style.getPropertyValue(`border-${corner}-radius`) === "0px",
        ),
        before: style.getPropertyValue(`border-${axis}-start-width`),
        after: style.getPropertyValue(`border-${axis}-end-width`),
        pulled: style.getPropertyValue(`margin-${axis}-start`),
      };
    });

    expect(shown).toEqual([
      { round: first, square: last, before: "1px", after: "4px", pulled: "0px" },
      { round: [], square: corners, before: "4px", after: "4px", pulled: "-4px" },
      { round: last, square: first, before: "4px", after: "1px", pulled: "-4px" },
    ]);

    buttons[1]?.focus({ focusVisible: true });
    expect(buttons.map((button) => getComputedStyle(button).zIndex)).toEqual(["auto", "1", "auto"]);

    dispose();
    host.remove();
  },
);
