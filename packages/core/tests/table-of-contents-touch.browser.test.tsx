import { beforeAll, expect, test } from "vite-plus/test";
import { commands } from "vite-plus/test/browser";
import { library } from "#/tests/font-family.ts";
import { mounted, pageOf } from "#/tests/touch-page.ts";
import { thisPage } from "#/tests/touch-screen/TableOfContents.tsx";
import { linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";

const { TableOfContents } = library;

beforeAll(linkLibraryStylesheets);

test.for(["xs", "sm", "md", "lg", "xl"] as const)(
  "on a touch screen, a control of a TableOfContents of size %s is at least 44 pixels high",
  async (size) => {
    const host = mounted(() => <TableOfContents size={size} scrollSpyOptions={thisPage} />);
    const { atRest } = await commands.looksOnATouchScreen(
      pageOf(host.innerHTML),
      "button",
      "button",
    );

    expect(atRest.height).toBeGreaterThanOrEqual(44);
  },
);

test("on a touch screen, a control whose text takes three lines keeps its height in a TableOfContents that scrolls", async () => {
  const lines = { ...thisPage, getValue: () => "A heading of the page that is long" };
  const heightIn = async (mah?: number) => {
    const host = mounted(() => (
      <TableOfContents w={120} mah={mah} style={{ overflow: "auto" }} scrollSpyOptions={lines} />
    ));
    const { atRest } = await commands.looksOnATouchScreen(
      pageOf(host.innerHTML),
      "button",
      "button",
    );
    return atRest.height;
  };

  const whole = await heightIn();
  expect(whole).toBeGreaterThan(60);
  expect(await heightIn(40)).toBe(whole);
});
