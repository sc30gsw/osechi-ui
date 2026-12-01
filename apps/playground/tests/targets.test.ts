import fc from "fast-check";
import type { Page } from "playwright";
import { expect, test } from "vite-plus/test";
import { inEveryEngine } from "#/tests/support/playground.ts";
import { readTarget, targetMark } from "#/tests/support/targets.ts";
import { assertProperty } from "../../../tests/support/properties.ts";

type Piece = { word: string; hidden: boolean };
type Naming =
  | { by: "content" }
  | { by: "aria-label"; label: string }
  | { by: "aria-labelledby"; pieces: readonly Piece[]; referencedHidden: boolean }
  | { by: "label around"; pieces: readonly Piece[] }
  | { by: "label for"; pieces: readonly Piece[] };
type Named = {
  tag: "button" | "a" | "h2" | "input" | "textarea";
  pieces: readonly Piece[];
  naming: Naming;
  insideHidden: boolean;
};

const words = ["Save", "Open", "Close"];
const roles = ["button", "link", "heading", "textbox"] as const;
const piece = fc.record({ word: fc.constantFrom(...words), hidden: fc.boolean() });
const pieces = fc.array(piece, { minLength: 1, maxLength: 3 });
const fieldNaming = fc.oneof(
  fc.record({ by: fc.constant("aria-label" as const), label: fc.constantFrom(...words, " ") }),
  fc.record({
    by: fc.constant("aria-labelledby" as const),
    pieces,
    referencedHidden: fc.boolean(),
  }),
  fc.record({ by: fc.constant("label around" as const), pieces }),
  fc.record({ by: fc.constant("label for" as const), pieces }),
);
const named: fc.Arbitrary<Named> = fc.oneof(
  fc.record({
    tag: fc.constantFrom("button" as const, "a" as const, "h2" as const),
    pieces,
    naming: fc.oneof(fc.constant({ by: "content" as const }), fieldNaming),
    insideHidden: fc.boolean(),
  }),
  fc.record({
    tag: fc.constantFrom("input" as const, "textarea" as const),
    pieces: fc.constant([]),
    naming: fieldNaming,
    insideHidden: fc.boolean(),
  }),
);
const query = fc.record({
  role: fc.constantFrom(...roles),
  name: fc.constantFrom(...words, "Save Open", "Open Save", "Save Save", "Close Open"),
});

function htmlOf(pieces: readonly Piece[]): string {
  return pieces
    .map(({ word, hidden }) => (hidden ? `<span aria-hidden="true">${word} </span>` : `${word} `))
    .join("");
}

function markupOf(elements: readonly Named[]): string {
  return elements
    .map(({ tag, pieces: content, naming, insideHidden }, index) => {
      const id = `field-${index}`;
      const reference = `name-${index}`;
      const attributes = [
        `id="${id}"`,
        ...(tag === "a" ? ['href="#"'] : []),
        ...(naming.by === "aria-label" ? [`aria-label="${naming.label}"`] : []),
        ...(naming.by === "aria-labelledby" ? [`aria-labelledby="${reference}"`] : []),
      ].join(" ");
      const element =
        tag === "input"
          ? `<input ${attributes}>`
          : `<${tag} ${attributes}>${htmlOf(content)}</${tag}>`;
      const labelled =
        naming.by === "label around"
          ? `<label>${htmlOf(naming.pieces)}${element}</label>`
          : naming.by === "label for"
            ? `<label for="${id}">${htmlOf(naming.pieces)}</label>${element}`
            : naming.by === "aria-labelledby"
              ? `<span id="${reference}"${naming.referencedHidden ? ' aria-hidden="true"' : ""}>${htmlOf(naming.pieces)}</span>${element}`
              : element;
      return insideHidden ? `<div aria-hidden="true">${labelled}</div>` : `<div>${labelled}</div>`;
    })
    .join("");
}

type Resolved = { mark: string } | { found: number };

async function resolvedBy(
  page: Page,
  role: (typeof roles)[number],
  name: string,
): Promise<Resolved> {
  const mark = `${role}:${name}`;
  return page.evaluate(readTarget, { target: { role, name }, mark }).then(
    () => ({ mark }),
    (error: unknown) => ({ found: Number(/is (\d+) elements/.exec(String(error))?.[1] ?? -1) }),
  );
}

function agreesWithPlaywright(page: Page) {
  return fc.asyncProperty(
    fc.array(named, { minLength: 1, maxLength: 4 }),
    fc.array(query, { minLength: 1, maxLength: 6 }),
    async (elements, queries) => {
      await page.setContent(`<!doctype html><html><body>${markupOf(elements)}</body></html>`);
      for (const { role, name } of queries) {
        const found = page.getByRole(role, { name, exact: true });
        const count = await found.count();
        const resolved = await resolvedBy(page, role, name);

        expect(resolved, `${role} named "${name}" in ${markupOf(elements)}`).toEqual(
          count === 1 ? { mark: `${role}:${name}` } : { found: count },
        );
        if (count === 1) expect(await found.getAttribute(targetMark)).toBe(`${role}:${name}`);
        await page.evaluate((attribute) => {
          for (const each of document.querySelectorAll(`[${attribute}]`)) {
            each.removeAttribute(attribute);
          }
        }, targetMark);
      }
    },
  );
}

const shown = (word: string): Piece => ({ word, hidden: false });
const hidden = (word: string): Piece => ({ word, hidden: true });
const gapsFound: [Named[], { role: (typeof roles)[number]; name: string }[]][] = [
  [
    [
      {
        tag: "a",
        pieces: [hidden("Close"), shown("Save")],
        naming: { by: "content" },
        insideHidden: false,
      },
    ],
    [{ role: "link", name: "Save" }],
  ],
  [
    [
      {
        tag: "button",
        pieces: [shown("Save")],
        naming: { by: "aria-labelledby", pieces: [hidden("Save")], referencedHidden: false },
        insideHidden: false,
      },
    ],
    [{ role: "button", name: "Save" }],
  ],
  [
    [{ tag: "button", pieces: [shown("Save")], naming: { by: "content" }, insideHidden: true }],
    [{ role: "button", name: "Save" }],
  ],
  [
    [
      {
        tag: "button",
        pieces: [shown("Close")],
        naming: { by: "label around", pieces: [shown("Open")] },
        insideHidden: false,
      },
    ],
    [{ role: "button", name: "Open" }],
  ],
  [
    [
      {
        tag: "input",
        pieces: [],
        naming: { by: "label around", pieces: [hidden("Open"), shown("Save")] },
        insideHidden: false,
      },
    ],
    [{ role: "textbox", name: "Save" }],
  ],
  [
    [
      {
        tag: "input",
        pieces: [],
        naming: {
          by: "aria-labelledby",
          pieces: [hidden("Open"), shown("Save")],
          referencedHidden: true,
        },
        insideHidden: false,
      },
    ],
    [{ role: "textbox", name: "Open Save" }],
  ],
];

inEveryEngine((browser) => {
  test("the in-page resolver that styleOf uses finds, for generated markup and names, exactly the element Playwright's getByRole finds, and fails when it finds none or several", async (context) => {
    const page = await browser().newPage();

    await assertProperty(context, agreesWithPlaywright(page), { numRuns: 40, examples: gapsFound });

    await page.close();
  }, 180_000);
});
