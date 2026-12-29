import { expect } from "vite-plus/test";
import { computed, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionSpec, Props, Reference, Rendered } from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

const reference = {
  props: [
    "animationDuration",
    "decimalScale",
    "decimalSeparator",
    "fixedDecimalScale",
    "prefix",
    "suffix",
    "tabularNumbers",
    "thousandSeparator",
    "timingFunction",
    "value",
    "withLiveRegion",
  ],
  parts: ["root", "inner", "copyValue", "digit", "digitColumn", "char"],
  variables: ["--rn-duration", "--rn-timing-function"],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

const { renderRoot: _renderRoot, ...statuses } = layoutStatuses;

const given = (props: Props) => unbuilt("RollingNumber", { value: 1234.5, ...props });

const slow = (props: Props) => given({ animationDuration: 100_000, ...props });

const inner = { part: "inner" } as const;
const copyValue = { part: "copyValue" } as const;
const digit = { part: "digit" } as const;
const digitColumn = { part: "digitColumn" } as const;
const char = { part: "char" } as const;

type Drawn = Pick<Rendered, "at" | "all">;

const stays = (element: Element) => !element.hasAttribute("data-empty");

function restingDigit(column: HTMLElement): string {
  const [animation] = column.getAnimations();
  animation?.finish();
  const window = column.parentElement?.getBoundingClientRect();
  if (window === undefined) throw new Error("the column has no digit around it");
  const text = column.firstChild;
  if (text === null) throw new Error("the column holds no text");
  const range = document.createRange();
  const middle = window.top + window.height / 2;
  for (let index = 0; index < (text.textContent ?? "").length; index += 2) {
    range.setStart(text, index);
    range.setEnd(text, index + 1);
    const { top, bottom } = range.getBoundingClientRect();
    if (top < middle && middle < bottom) return range.toString();
  }
  return "";
}

const drawnText = ({ at }: Drawn) =>
  [...at(inner).children]
    .slice(1)
    .filter(stays)
    .map((slot) => {
      const column = slot.firstElementChild;
      return column instanceof HTMLElement ? restingDigit(column) : slot.textContent;
    })
    .join("");

function turns({ all }: Drawn): readonly number[] {
  return all(digitColumn).map((column) => {
    const [animation] = column.getAnimations();
    if (!(animation?.effect instanceof KeyframeEffect)) return 0;
    const height = Number.parseFloat(computed(column, "font-size")) * 1.125;
    animation.pause();
    const heightAt = (progress: number) => {
      animation.currentTime = progress * 100_000;
      return new DOMMatrix(computed(column, "transform")).f / height;
    };
    const start = heightAt(0);
    return Math.round(start - heightAt(0.999_999));
  });
}

type Case = readonly [props: Props, text: string];

function expectTexts(rendered: Rendered, cases: readonly Case[]): void {
  for (const [props, text] of cases) {
    rendered.update(props);
    const name = JSON.stringify(props);
    expect(rendered.at(copyValue).textContent, `${name}, copied`).toBe(text);
    expect(rendered.root.getAttribute("aria-label"), `${name}, read`).toBe(text);
    expect(drawnText(rendered), `${name}, drawn`).toBe(text);
  }
}

export const rollingNumberSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "RollingNumber",
      reference,
      fixture: given,
      statuses: { ...statuses, "static classes": "holds" },
    }),
    ...rootPromises<typeof reference>("RollingNumber", given),
    {
      id: "RollingNumber.value.shown",
      says: "value is drawn, copied and read as the same text, with no exponent, at most 20 decimals and no minus sign on a zero; NaN and an infinity show 0",
      about: "prop value",
      fixture: given({}),
      assert: (rendered) => {
        expect(rendered.root.localName, "root").toBe("span");
        expectTexts(rendered, [
          [{ value: 0 }, "0"],
          [{ value: -42 }, "-42"],
          [{ value: 9_876_543_210 }, "9876543210"],
          [{ value: 1e21 }, "1000000000000000000000"],
          [{ value: 1e-7 }, "0.0000001"],
          [{ value: -5e-324 }, "0"],
          [{ value: Number.NaN }, "0"],
          [{ value: Number.POSITIVE_INFINITY }, "0"],
          [{ value: -0.4, decimalScale: 0 }, "0"],
          [{ value: -0.6 }, "-1"],
        ]);
      },
      status: "holds",
    },
    {
      id: "RollingNumber.value.rolls",
      says: "a change turns each digit that differs, up when the number moves away from zero and down when it moves toward it, by the fewest cells in that direction; a new digit and the first number do not turn",
      about: "part digitColumn",
      fixture: slow({ value: 15 }),
      assert: (rendered) => {
        expect(turns(rendered), "15 at first").toEqual([0, 0]);
        for (const [value, expected] of [
          [23, [1, 8]],
          [15, [-1, -8]],
          [-26, [1, 1]],
          [-15, [-1, -1]],
          [99, [8, 4]],
          [100, [0, 1, 1]],
          [99, [-1, -1, -1]],
        ] as const) {
          rendered.update({ value });
          expect(turns(rendered), `to ${value}`).toEqual(expected);
          expect(
            rendered.all(digitColumn).map((column) => column.getAttribute("data-direction")),
            `directions to ${value}`,
          ).toEqual(expected.map((steps) => (steps === 0 ? null : steps > 0 ? "up" : "down")));
        }
      },
      status: "holds",
    },
    {
      id: "RollingNumber.value.keeps-turning",
      says: "a digit that a later change leaves alone finishes the turn it began, also when other props change with it, and one that changes again starts a new turn",
      about: "part digitColumn",
      fixture: slow({ value: 9 }),
      assert: ({ all, update }) => {
        const last = () => all(digitColumn).at(-1);
        update({ value: 10 });
        const turning = last();
        const [animation] = turning?.getAnimations() ?? [];
        expect(animation, "9 to 10").toBeDefined();
        update({ value: 20, classes: { digitColumn: "consumer" } });
        expect(last()?.classList.contains("consumer"), "10 to 20").toBe(true);
        expect(last(), "10 to 20").toBe(turning);
        expect(last()?.getAnimations()[0], "10 to 20").toBe(animation);
        update({ value: 21 });
        expect(last()?.getAnimations()[0], "20 to 21").not.toBe(animation);
        expect(last()?.getAttribute("data-direction"), "20 to 21").toBe("up");
      },
      status: "holds",
    },
    {
      id: "RollingNumber.value.leaves",
      says: "a digit, a separator or a minus sign that the new number lacks shrinks to no width and fades, and is gone at the next change",
      about: "part digit",
      fixture: given({ value: -1000.5, thousandSeparator: true, animationDuration: 0 }),
      assert: ({ all, update }) => {
        const leaving = () =>
          [...all(digit), ...all(char)]
            .filter((slot) => !stays(slot))
            .map((slot) => slot.className);
        expect(leaving(), "at first").toEqual([]);
        update({ value: 999 });
        const shrunk = [...all(digit), ...all(char)].filter((slot) => !stays(slot));
        expect(shrunk, "to 999").toHaveLength(5);
        for (const slot of shrunk) {
          expect(slot.getBoundingClientRect().width, slot.className).toBe(0);
          expect(computed(slot, "opacity"), slot.className).toBe("0");
        }
        update({ value: 998 });
        expect(leaving(), "to 998").toEqual([]);
        expect(all(digit), "to 998").toHaveLength(3);
      },
      status: "holds",
    },
    {
      id: "RollingNumber.decimal-scale.rounds",
      says: "decimalScale rounds to that many decimals and drops the zeros at their end",
      about: "prop decimalScale",
      fixture: given({ value: 3.14159 }),
      assert: (rendered) => {
        expectTexts(rendered, [
          [{}, "3.14159"],
          [{ decimalScale: 2 }, "3.14"],
          [{ value: 1.5 }, "1.5"],
          [{ value: 99.999 }, "100"],
          [{ value: 2 }, "2"],
        ]);
      },
      status: "holds",
    },
    {
      id: "RollingNumber.fixed-decimal-scale.fills",
      says: "fixedDecimalScale fills the decimals with zeros up to decimalScale, and does nothing without one",
      about: "prop fixedDecimalScale",
      fixture: given({ value: 1.5, fixedDecimalScale: true }),
      assert: (rendered) => {
        expectTexts(rendered, [
          [{}, "1.5"],
          [{ decimalScale: 2 }, "1.50"],
          [{ value: 3 }, "3.00"],
          [{ fixedDecimalScale: false }, "3"],
        ]);
      },
      status: "holds",
    },
    {
      id: "RollingNumber.prefix.before-sign",
      says: "prefix comes before the minus sign, whole, with its spaces",
      about: "prop prefix",
      fixture: given({ value: -5, prefix: "💰  " }),
      assert: (rendered) => {
        expectTexts(rendered, [[{}, "💰  -5"]]);
        expect(
          rendered.all(char).map(({ textContent }) => textContent),
          "chars",
        ).toEqual(["💰  ", "-"]);
        rendered.update({ prefix: undefined });
        expect(rendered.all(char), "no prefix").toHaveLength(1);
      },
      status: "holds",
    },
    {
      id: "RollingNumber.suffix.after",
      says: "suffix comes after the number, whole, with its spaces",
      about: "prop suffix",
      fixture: given({ value: 5, suffix: "  👍🏽" }),
      assert: (rendered) => {
        expectTexts(rendered, [
          [{}, "5  👍🏽"],
          [{ suffix: "%" }, "5%"],
        ]);
      },
      status: "holds",
    },
    {
      id: "RollingNumber.thousand-separator.given",
      says: "thousandSeparator stands between groups of three digits: true writes a comma, and false or an empty text makes no groups",
      about: "prop thousandSeparator",
      fixture: given({ value: 1_234_567.8912 }),
      assert: (rendered) => {
        expectTexts(rendered, [
          [{}, "1234567.8912"],
          [{ thousandSeparator: true }, "1,234,567.8912"],
          [{ thousandSeparator: "  " }, "1  234  567.8912"],
          [{ thousandSeparator: "" }, "1234567.8912"],
          [{ value: 999, thousandSeparator: true }, "999"],
          [{ value: 1000, thousandSeparator: false }, "1000"],
        ]);
      },
      status: "holds",
    },
    {
      id: "RollingNumber.decimal-separator.given",
      says: "decimalSeparator stands before the decimals, and is a point unless given",
      about: "prop decimalSeparator",
      fixture: given({ value: 1234.5, thousandSeparator: "." }),
      assert: (rendered) => {
        expectTexts(rendered, [
          [{}, "1.234.5"],
          [{ decimalSeparator: "," }, "1.234,5"],
        ]);
      },
      status: "holds",
    },
    {
      id: "RollingNumber.tabular-numbers.width",
      says: "tabularNumbers gives every digit the same width in the font, and writes data-tabular-numbers, unless it is false",
      about: "prop tabularNumbers",
      fixture: given({}),
      assert: ({ root, update }) => {
        expect(computed(root, "font-variant-numeric"), "not given").toBe("tabular-nums");
        expect(root.hasAttribute("data-tabular-numbers"), "not given").toBe(true);
        update({ tabularNumbers: false });
        expect(computed(root, "font-variant-numeric"), "false").toBe("normal");
        expect(root.hasAttribute("data-tabular-numbers"), "false").toBe(false);
      },
      status: "holds",
    },
    {
      id: "RollingNumber.animation-duration.value",
      says: "animationDuration is the milliseconds a change takes, 600 unless given",
      about: "prop animationDuration",
      fixture: given({ value: 1 }),
      assert: ({ at, root, update }) => {
        update({ value: 2 });
        expect(computed(at(digitColumn), "animation-duration"), "not given").toBe("0.6s");
        expect(computed(at(digit), "transition-duration"), "not given").toBe("0.6s");
        update({ animationDuration: 1000 });
        expect(computed(at(digitColumn), "animation-duration"), "1000").toBe("1s");
        expect(computed(root, "--rn-duration"), "1000").toBe("1000ms");
      },
      status: "holds",
    },
    {
      id: "RollingNumber.animation-duration.variable",
      says: "--rn-duration is the time a change takes",
      about: "variable --rn-duration",
      fixture: given({ style: { "--rn-duration": "2s" } }),
      assert: ({ at }) => {
        expect(computed(at(digitColumn), "animation-duration")).toBe("2s");
      },
      status: "holds",
    },
    {
      id: "RollingNumber.timing-function.value",
      says: "timingFunction is the easing of a change, ease unless given",
      about: "prop timingFunction",
      fixture: given({ value: 1 }),
      assert: ({ at, update }) => {
        const easing = () => computed(at(digitColumn), "animation-timing-function");
        expect(easing(), "not given").toBe("ease");
        update({ timingFunction: "linear" });
        expect(easing(), "linear").toBe("linear");
        expect(computed(at(digit), "transition-timing-function"), "linear").toBe("linear");
      },
      status: "holds",
    },
    {
      id: "RollingNumber.timing-function.variable",
      says: "--rn-timing-function is the easing of a change",
      about: "variable --rn-timing-function",
      fixture: given({ style: { "--rn-timing-function": "steps(4)" } }),
      assert: ({ at }) => {
        expect(computed(at(digitColumn), "animation-timing-function")).toBe("steps(4)");
      },
      status: "holds",
    },
    {
      id: "RollingNumber.motion.reduced",
      says: "a reader who asks for reduced motion sees the new number at once",
      about: "part digitColumn",
      fixture: slow({ value: 1 }),
      media: { reducedMotion: true },
      assert: ({ root, update }) => {
        update({ value: 1000 });
        update({ value: 9 });
        expect(root.getAnimations({ subtree: true })).toEqual([]);
      },
      status: "holds",
    },
    {
      id: "RollingNumber.with-live-region.off",
      says: "the root is an img named by the number, and nothing inside it is read; a caller's role and aria-label win",
      about: "prop withLiveRegion",
      fixture: given({ value: 1234, prefix: "$ ", thousandSeparator: true }),
      assert: async ({ all, at, axe, root, update }) => {
        expect(root.getAttribute("role"), "role").toBe("img");
        expect(root.getAttribute("aria-label"), "name").toBe("$ 1,234");
        for (const part of [at(copyValue), ...all(digit), ...all(char)]) {
          expect(part.getAttribute("aria-hidden"), part.className).toBe("true");
        }
        expect(await axe(), "axe").toEqual([]);
        update({ role: "text", "aria-label": "Revenue" });
        expect(root.getAttribute("role"), "a caller's role").toBe("text");
        expect(root.getAttribute("aria-label"), "a caller's name").toBe("Revenue");
      },
      status: "holds",
    },
    {
      id: "RollingNumber.with-live-region.on",
      says: "withLiveRegion makes the root a status with no aria-label, whose one text that is read is the number",
      about: "prop withLiveRegion",
      fixture: given({ value: 10, suffix: "%", withLiveRegion: true }),
      assert: async ({ all, at, axe, root, update }) => {
        expect(root.getAttribute("role"), "role").toBe("status");
        expect(root.hasAttribute("aria-label"), "name").toBe(false);
        for (const part of [...all(digit), ...all(char)]) {
          expect(part.getAttribute("aria-hidden"), part.className).toBe("true");
        }
        expect(at(copyValue).hasAttribute("aria-hidden"), "the text").toBe(false);
        const text = at(copyValue);
        update({ value: 25 });
        expect(at(copyValue), "the text's element").toBe(text);
        expect(text.textContent, "the text").toBe("25%");
        expect(await axe(), "axe").toEqual([]);
      },
      status: "holds",
    },
    {
      id: "RollingNumber.copy.text",
      says: "selecting the whole number copies its text once, as it is drawn",
      about: "part copyValue",
      fixture: given({ prefix: "$ ", suffix: " USD", thousandSeparator: true }),
      assert: ({ at, root }) => {
        const selection = document.getSelection();
        if (selection === null) throw new Error("the page has no selection");
        selection.selectAllChildren(root);
        const copied = selection.toString().trim();
        selection.removeAllRanges();
        expect(copied).toBe("$ 1,234.5 USD");
        expect(at(copyValue).getBoundingClientRect().width, "the room it takes").toBe(0);
      },
      status: "holds",
    },
    {
      id: "RollingNumber.direction.kept",
      says: "the number runs from left to right on a right-to-left page",
      about: "part inner",
      fixture: given({ value: -12, prefix: "$ ", dir: "rtl" }),
      assert: ({ at }) => {
        const lefts = [...at(inner).children]
          .slice(1)
          .map((slot) => slot.getBoundingClientRect().left);
        expect(lefts).toEqual([...lefts].sort((one, other) => one - other));
      },
      status: "holds",
    },
    {
      id: "RollingNumber.digits.line",
      says: "the digits, the other characters and the copied text stand on one line, and no part of a neighbouring digit shows",
      about: "part digit",
      fixture: given({ value: 12.5, fz: 40 }),
      assert: ({ all, at, root }) => {
        const tops = [...all(digit), ...all(char), at(copyValue)].map(
          (slot) => slot.getBoundingClientRect().top - root.getBoundingClientRect().top,
        );
        expect(new Set(tops.map(Math.round)), "tops").toEqual(new Set([0]));
        for (const slot of all(digit)) {
          expect(slot.getBoundingClientRect().height, "height").toBe(40);
          expect(computed(slot, "overflow"), "overflow").toBe("hidden");
        }
      },
      status: "holds",
    },
  ],
};
