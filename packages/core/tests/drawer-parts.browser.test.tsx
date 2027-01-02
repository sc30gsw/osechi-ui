import { expect, test } from "vite-plus/test";
import { library, shown } from "#/tests/popover-pages.tsx";
import type * as Library from "#/src/index.ts";

const { Drawer, OsechiProvider } = library;

const one = (selector: string) => {
  const found = document.querySelector<HTMLElement>(selector);
  if (found === null) throw new Error(`the page has no ${selector}.`);
  return found;
};

const dialog = () => one("[role=dialog]");

const overlay = () => one(".osechi-DrawerOverlay-root");

const transitionOf = (element: HTMLElement) => getComputedStyle(element).transitionDuration;

const still: Library.DrawerRootProps["transitionProps"] = { duration: 0 };

test("the ids given to Drawer.Title and Drawer.Body stay on them and name and describe the dialog", async () => {
  using _page = shown(() => (
    <Drawer.Root opened onClose={() => {}} transitionProps={still}>
      <Drawer.Content>
        <Drawer.Title id="own-title">Files</Drawer.Title>
        <Drawer.Body id="own-body">All of them</Drawer.Body>
      </Drawer.Content>
    </Drawer.Root>
  ));
  await expect.poll(() => dialog().getAttribute("aria-labelledby")).toBe("own-title");
  expect(dialog().getAttribute("aria-describedby")).toBe("own-body");
  expect(one("#own-title").textContent).toBe("Files");
  expect(one("#own-body").textContent).toBe("All of them");
});

test("a Drawer.Content with its own aria-labelledby and aria-describedby keeps them", async () => {
  using _page = shown(() => (
    <Drawer.Root opened onClose={() => {}} transitionProps={still}>
      <Drawer.Content aria-describedby="outside-text" aria-labelledby="outside-name">
        <Drawer.Title>Files</Drawer.Title>
        <Drawer.Body>All of them</Drawer.Body>
      </Drawer.Content>
    </Drawer.Root>
  ));
  await expect.poll(() => dialog().getAttribute("aria-labelledby")).toBe("outside-name");
  expect(dialog().getAttribute("aria-describedby")).toBe("outside-text");
});

test("the transitionProps of Drawer.Content and Drawer.Overlay change the time of that part alone", async () => {
  using _page = shown(() => (
    <Drawer.Root opened onClose={() => {}} transitionProps={{ duration: 100 }}>
      <Drawer.Overlay transitionProps={{ duration: 700 }} />
      <Drawer.Content aria-label="Files" transitionProps={{ duration: 900 }}>
        All of them
      </Drawer.Content>
    </Drawer.Root>
  ));
  await expect.poll(() => transitionOf(overlay())).toContain("0.7s");
  expect(transitionOf(dialog())).toContain("0.9s");
});

test("the classes that a theme gives to the parts of DrawerRoot are on those parts", async () => {
  const themed = "DrawerRoot";
  const theme = { components: { [themed]: { classes: { title: "own-title" } } } };
  using _page = shown(() => (
    <OsechiProvider theme={theme}>
      <Drawer.Root opened onClose={() => {}} transitionProps={still}>
        <Drawer.Content>
          <Drawer.Title>Files</Drawer.Title>
        </Drawer.Content>
      </Drawer.Root>
    </OsechiProvider>
  ));
  await expect.poll(() => one(".osechi-DrawerTitle-root").classList).toContain("own-title");
});
