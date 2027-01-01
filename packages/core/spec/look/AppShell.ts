import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec } from "#/spec/format.ts";
import { schemes, separatorReference, visualReference } from "#/spec/look/reference.ts";

const shell = fixture(
  "AppShell",
  { header: { height: 60 }, navbar: { width: 200, breakpoint: 100 } },
  [
    fixture("AppShell.Header", {}, "Header"),
    fixture("AppShell.Navbar", {}, "Navbar"),
    fixture("AppShell.Main", {}, "Main"),
  ],
);

const header = { at: { of: "AppShellHeader", part: "root" } } as const;
const navbar = { at: { of: "AppShellNavbar", part: "root" } } as const;

export const appShellLook: LookSpec = [
  looks(shell, "height", "60px", undefined, header),
  looks(shell, "width", "200px", undefined, navbar),
  looks(shell, "border-bottom-width", separatorReference.thickness, undefined, header),
  looks(shell, "border-right-width", separatorReference.thickness, undefined, navbar),
  ...schemes.flatMap((scheme) => [
    looks(shell, "background-color", visualReference[scheme].background, undefined, {
      ...header,
      scheme,
    }),
    looks(shell, "background-color", visualReference[scheme].background, undefined, {
      ...navbar,
      scheme,
    }),
    looks(shell, "border-bottom-color", separatorReference.color[scheme], undefined, {
      ...header,
      scheme,
    }),
  ]),
];
