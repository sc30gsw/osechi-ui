import type { JSX } from "@solidjs/web";
import { beforeAll, expect, test } from "vite-plus/test";
import { commands } from "vite-plus/test/browser";
import { library } from "#/tests/font-family.ts";
import { mounted, pageOf } from "#/tests/touch-page.ts";
import { linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";

const { Breadcrumbs, IconButton, Link } = library;

beforeAll(linkLibraryStylesheets);

test("on a touch screen, each link of a wrapped path is at least 44 pixels high and 24 wide, and no other link or separator covers it", async () => {
  const folders = ["Workspace", "Projects", "Design system", "Components", "X", "Navigation"];
  const host = mounted(() => (
    <div style={{ width: "240px" }}>
      <Breadcrumbs>
        {folders.map((folder, index) =>
          index % 2 === 0 ? <Link href="#path">{folder}</Link> : <a href="#path">{folder}</a>,
        )}
      </Breadcrumbs>
    </div>
  ));
  const targets = await commands.targetsOnATouchScreen(pageOf(host.innerHTML), "a");

  expect(targets.map(({ isReached }) => isReached)).toEqual(folders.map(() => true));
  expect(Math.min(...targets.map(({ height }) => height))).toBeGreaterThanOrEqual(44);
  expect(Math.min(...targets.map(({ width }) => width))).toBeGreaterThanOrEqual(24);
});

test("on a touch screen, the least size of a link in a path follows the theme's scale once", async () => {
  const host = mounted(() => (
    <Breadcrumbs>
      <a href="#path">X</a>
    </Breadcrumbs>
  ));
  const [target] = await commands.targetsOnATouchScreen(
    `${pageOf(host.innerHTML)}<style>:root{--osechi-scale:2!important}</style>`,
    "a",
  );

  expect([target.width, target.height]).toEqual([48, 88]);
});

test("on a touch screen, a drawn button in a path keeps the size it has elsewhere", async () => {
  const button = () => (
    <IconButton aria-label="Home" component="a" href="#home">
      H
    </IconButton>
  );
  const sizeOf = async (view: () => JSX.Element) => {
    const [target] = await commands.targetsOnATouchScreen(pageOf(mounted(view).innerHTML), "a");
    return [target.width, target.height];
  };

  expect(await sizeOf(() => <Breadcrumbs>{button()}</Breadcrumbs>)).toEqual(await sizeOf(button));
});
