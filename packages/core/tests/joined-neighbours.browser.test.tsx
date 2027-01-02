import { render } from "@solidjs/web";
import { beforeAll, expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import { portalHost } from "#/tests/portal-host.ts";
import { linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";

const { Button, IconButton } = (await import("#/dist/index.js")) as typeof Library;

beforeAll(linkLibraryStylesheets);

const round = "16px";
const thin = { "--button-bd": "1px solid", "--ai-bd": "1px solid" };
const corners = ["start-start", "start-end", "end-end", "end-start"] as const;

type Orientation = "horizontal" | "vertical";

const joinedButtons = (orientation: Orientation) => (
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
);

const joinedIconButtons = (orientation: Orientation) => (
  <IconButton.Group orientation={orientation} borderWidth={4}>
    <IconButton radius={16} style={thin} aria-label="One" />
    <IconButton radius={16} style={thin} aria-label="Two" />
    <IconButton radius={16} style={thin} aria-label="Three" />
  </IconButton.Group>
);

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
  ["Button.Group", "horizontal", joinedButtons],
  ["Button.Group", "vertical", joinedButtons],
  ["IconButton.Group", "horizontal", joinedIconButtons],
  ["IconButton.Group", "vertical", joinedIconButtons],
] as const)(
  "the neighbours in a %s that is %s share one border and are round only at the group's ends, and the focused one is on top",
  (_name, orientation, joined) => {
    const host = portalHost();
    const dispose = render(() => joined(orientation), host);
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

test.each([
  ["Button.Group", "horizontal", joinedButtons],
  ["Button.Group", "vertical", joinedButtons],
  ["IconButton.Group", "horizontal", joinedIconButtons],
  ["IconButton.Group", "vertical", joinedIconButtons],
] as const)(
  "a line half as long as the side and as wide as the border parts the neighbours in a %s that is %s",
  (_name, orientation, joined) => {
    const host = portalHost();
    const dispose = render(() => joined(orientation), host);
    const [length, breadth, start] = (
      {
        horizontal: ["height", "width", "left"],
        vertical: ["width", "height", "top"],
      } as const
    )[orientation];
    for (const button of [...host.querySelectorAll("button")].slice(1)) {
      const line = getComputedStyle(button, "::before");
      const side = orientation === "horizontal" ? button.clientHeight : button.clientWidth;
      expect(parseFloat(line[length])).toBeCloseTo(side / 2, 0);
      expect([line[breadth], line[start]]).toEqual(["4px", "-4px"]);
    }
    dispose();
    host.remove();
  },
);
