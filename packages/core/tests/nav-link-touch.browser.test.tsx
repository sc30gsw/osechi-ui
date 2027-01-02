import { beforeAll, expect, test } from "vite-plus/test";
import { commands } from "vite-plus/test/browser";
import { library } from "#/tests/font-family.ts";
import { mounted, pageOf } from "#/tests/touch-page.ts";
import { linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";

const { NavLink } = library;

beforeAll(linkLibraryStylesheets);

test.for(["xs", "sm", "md", "lg", "xl"] as const)(
  "on a touch screen, a NavLink of size %s takes a press over at least 44 pixels of height",
  async (size) => {
    const host = mounted(() => (
      <NavLink label="Reports" size={size}>
        Nested links
      </NavLink>
    ));
    const { height } = await commands.pressAreaOnATouchScreen(pageOf(host.innerHTML), "button");

    expect(height).toBeGreaterThanOrEqual(44);
  },
);
