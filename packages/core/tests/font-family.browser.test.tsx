import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { afterAll, beforeAll, expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import {
  type FontFamilyReads,
  type FontFamilySection,
  type Read,
  rootFont,
  theToken,
  throughTheRoot,
} from "#/tests/font-family.ts";
import { type ComponentName, fixtures } from "#/tests/fixtures.ts";
import { openSolidDiagnosticsGate } from "../../../tests/support/solid-diagnostics.ts";

const folder = "packages/core/tests/font-family";

const sections = Object.entries(
  import.meta.glob<Readonly<Record<string, FontFamilySection>>>("./font-family/*.tsx", {
    eager: true,
  }),
).map(([path, module]) => {
  const name = path.slice(path.lastIndexOf("/") + 1, -".tsx".length);
  const file = `${folder}/${name}.tsx`;
  const exported = `${name.charAt(0).toLowerCase()}${name.slice(1)}FontFamily`;
  const section = module[exported];
  if (section === undefined) {
    throw new Error(`${file}: export the case this module adds to ${folder} as ${exported}.`);
  }
  return [file, section] as const;
});

const declaredIn = new Map<string, string>();
for (const [file, { reads }] of sections) {
  for (const name of Object.keys(reads)) {
    const earlier = declaredIn.get(name);
    if (earlier !== undefined) {
      throw new Error(`${file}: ${name} is read in ${earlier} too. Keep it in one module.`);
    }
    declaredIn.set(name, file);
  }
}

const casesDeclaredIn = new Map<string, string>();
for (const [file, { throughTheRoot = [] }] of sections) {
  for (const { name } of throughTheRoot) {
    const earlier = casesDeclaredIn.get(name);
    if (earlier !== undefined) {
      throw new Error(
        `${file}: the root case ${name} is also in ${earlier}. Keep it in one module.`,
      );
    }
    casesDeclaredIn.set(name, file);
  }
}

const reads: {
  [Name in keyof typeof Library as Name extends ComponentName ? Name : never]: Read[];
} = Object.assign({}, ...sections.map(([, section]) => section.reads)) as FontFamilyReads;

const stylesheet = document.createElement("link");
stylesheet.rel = "stylesheet";
stylesheet.href = new URL("../dist/styles.css", import.meta.url).href;
await new Promise((loaded, failed) => {
  stylesheet.addEventListener("load", loaded);
  stylesheet.addEventListener("error", () => failed(new Error(`${stylesheet.href} did not load.`)));
  document.head.append(stylesheet);
});

const appFont = "Palatino, serif";

const host = document.createElement("div");
host.style.fontFamily = appFont;
document.body.append(host);
let dispose = () => {};

beforeAll(() => {
  const gate = openSolidDiagnosticsGate();
  dispose = render(
    () => [
      ...sections.map(([, { markup }]) => markup()),
      ...sections.flatMap(([, section]) =>
        (section.throughTheRoot ?? []).map(({ name, markup }) => (
          <div data-case={name}>{markup(throughTheRoot)}</div>
        )),
      ),
    ],
    host,
  );
  flush();
  expect(gate.finishDescribed()).toEqual([]);
  expect(fontAs("var(--osechi-font-family)")).not.toBe(fontAs(appFont));
  expect(fontAs(rootFont)).not.toBe(fontAs("var(--osechi-font-family)"));
});

afterAll(() => {
  dispose();
  host.remove();
  stylesheet.remove();
});

function fontAs(written: string): string {
  const probe = document.createElement("span");
  probe.style.fontFamily = written;
  host.append(probe);
  const font = getComputedStyle(probe).fontFamily;
  probe.remove();
  return font;
}

function computedFont(of: Read[2], what: string): string {
  const element = of(host);
  if (element === null) throw new Error(`${what} did not render.`);
  return getComputedStyle(element).fontFamily;
}

test(
  "the modules of packages/core/tests/font-family read every component the fixtures hold, and no other",
  { tags: ["rule:library-text-takes-osechi-font-family"] },
  () => {
    expect([
      ...Object.keys(fixtures)
        .filter((name) => !Object.hasOwn(reads, name))
        .map(
          (name) =>
            `${name}: read its parts in a module directly in ${folder}, which the glob of this test collects.`,
        ),
      ...Object.keys(reads)
        .filter((name) => !Object.hasOwn(fixtures, name))
        .map((name) => `${name}: the fixtures hold no such component; drop its reads.`),
    ]).toEqual([]);
  },
);

test.each(
  Object.entries(reads).flatMap(([name, parts]) =>
    parts.map(([part, font, of]): [string, string, Read[1], Read[2]] => [name, part, font, of]),
  ),
)(
  "under an app's font, the %s's %s computes %s: what shows the library's own text or is a native control the library styles takes the token, and what holds the app's content, UnstyledButton included, keeps the app's",
  { tags: ["rule:library-text-takes-osechi-font-family"] },
  (name, part, font, of) => {
    expect(computedFont(of, `${name}'s ${part}`)).toBe(
      fontAs(font === theToken ? "var(--osechi-font-family)" : appFont),
    );
  },
);

const ofCase =
  (name: string, selector: string): Read[2] =>
  () =>
    host.querySelector(`[data-case="${name}"]`)?.querySelector(selector) ?? null;

test.each(
  sections.flatMap(([, section]) =>
    (section.throughTheRoot ?? []).flatMap(({ name, parts }) =>
      parts.map(([part, selector]): [string, string, Read[2]] => [
        name,
        part,
        ofCase(name, selector),
      ]),
    ),
  ),
)(
  "--osechi-font-family on the %s's root reaches its %s, where ff on that root does not",
  { tags: ["rule:library-text-takes-osechi-font-family"] },
  (name, part, of) => {
    expect(computedFont(ofCase(name, ":scope > *"), `${name}'s root`)).toBe(
      fontAs(throughTheRoot.ff),
    );
    expect(computedFont(of, `${name}'s ${part}`)).toBe(fontAs(rootFont));
  },
);
