import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theApps,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { AppShell } = library;

const reads = {
  AppShell: [["root", theApps, byTestId("AppShell")]],
  AppShellAside: [["root", theApps, byTestId("AppShell.Aside")]],
  AppShellFooter: [["root", theApps, byTestId("AppShell.Footer")]],
  AppShellHeader: [["root", theApps, byTestId("AppShell.Header")]],
  AppShellMain: [["root", theApps, byTestId("AppShell.Main")]],
  AppShellNavbar: [["root", theApps, byTestId("AppShell.Navbar")]],
  AppShellSection: [["root", theApps, byTestId("AppShell.Section")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const appShellFontFamily: FontFamilySection = {
  markup: () => (
    <AppShell data-testid="AppShell">
      <AppShell.Aside data-testid="AppShell.Aside">Aside</AppShell.Aside>
      <AppShell.Footer data-testid="AppShell.Footer">Footer</AppShell.Footer>
      <AppShell.Header data-testid="AppShell.Header">Header</AppShell.Header>
      <AppShell.Main data-testid="AppShell.Main">Main</AppShell.Main>
      <AppShell.Navbar data-testid="AppShell.Navbar">Navbar</AppShell.Navbar>
      <AppShell.Section data-testid="AppShell.Section">Section</AppShell.Section>
    </AppShell>
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
