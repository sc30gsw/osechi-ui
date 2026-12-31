import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  inside,
  library,
  type Read,
  theApps,
  theToken,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { Drawer } = library;

const reads = {
  Drawer: [
    ["root", theApps, byTestId("Drawer")],
    ["heading", theToken, inside("Drawer", "h2")],
    ["close button", theToken, inside("Drawer", "button")],
    ["content", theApps, inside("Drawer", "header + div")],
  ],
  DrawerBody: [["root", theApps, byTestId("Drawer.Body")]],
  DrawerCloseButton: [["root", theToken, byTestId("Drawer.CloseButton")]],
  DrawerContent: [["root", theApps, byTestId("Drawer.Content")]],
  DrawerFooter: [["root", theToken, byTestId("Drawer.Footer")]],
  DrawerHeader: [["root", theToken, byTestId("Drawer.Header")]],
  DrawerOverlay: [["root", theApps, byTestId("Drawer.Overlay")]],
  DrawerRoot: [["root", theApps, byTestId("Drawer.Root")]],
  DrawerTitle: [["root", theToken, byTestId("Drawer.Title")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const drawerFontFamily: FontFamilySection = {
  markup: () => (
    <>
      <Drawer
        withinPortal={false}
        data-testid="Drawer"
        label="Places"
        opened={false}
        keepMounted
        onClose={() => undefined}
      >
        Body
      </Drawer>
      <Drawer.Root
        withinPortal={false}
        data-testid="Drawer.Root"
        opened={false}
        keepMounted
        onClose={() => undefined}
      >
        <Drawer.Overlay data-testid="Drawer.Overlay" />
        <Drawer.Content data-testid="Drawer.Content">
          <Drawer.Header data-testid="Drawer.Header">
            <Drawer.Title data-testid="Drawer.Title">Dialog</Drawer.Title>
            <Drawer.CloseButton data-testid="Drawer.CloseButton" />
          </Drawer.Header>
          <Drawer.Body data-testid="Drawer.Body">Body</Drawer.Body>
          <Drawer.Footer data-testid="Drawer.Footer">Footer</Drawer.Footer>
        </Drawer.Content>
      </Drawer.Root>
    </>
  ),
  reads,
  throughTheRoot: [
    {
      name: "Drawer",
      markup: (props) => (
        <Drawer
          withinPortal={false}
          {...props}
          label="Places"
          opened={false}
          keepMounted
          onClose={() => undefined}
        >
          Body
        </Drawer>
      ),
      parts: [
        ["heading", "h2"],
        ["close button", "button"],
      ],
    },
  ],
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
