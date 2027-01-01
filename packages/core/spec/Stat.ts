import { expect } from "vite-plus/test";
import { computed, unbuilt } from "#/spec/fixtures.ts";
import type {
  ComponentName,
  ContractId,
  Fixture,
  FunctionEntry,
  FunctionSpec,
  Props,
  Reference,
  Rendered,
} from "#/spec/format.ts";
import { layoutStatuses } from "#/spec/shared.ts";
import { type MemberEntry, memberSuite, onMember, outsideItsRoot } from "#/spec/system-props.ts";
import { newYear, onAHeldClock } from "#/spec/timer-clock.ts";

const reference = {
  props: [
    "animate",
    "animationDuration",
    "color",
    "decimalScale",
    "decimalSeparator",
    "diff",
    "diffFormatter",
    "diffLabels",
    "fixedDecimalScale",
    "format",
    "formatter",
    "icon",
    "label",
    "labels",
    "loading",
    "onFinish",
    "onTick",
    "positiveDirection",
    "prefix",
    "size",
    "suffix",
    "thousandSeparator",
    "value",
    "withDiffIcon",
    "withIcon",
  ],
  parts: ["root", "body", "icon", "label", "value", "prefix", "suffix", "diff", "diffIcon"],
  variables: [
    "--stat-gap",
    "--stat-value-fz",
    "--stat-label-fz",
    "--stat-diff-fz",
    "--stat-icon-size",
  ],
  exports: [
    "StatCountdown",
    "StatDiff",
    "StatIcon",
    "StatLabel",
    "StatValue",
    "Stat.Countdown",
    "Stat.Diff",
    "Stat.Icon",
    "Stat.Label",
    "Stat.Value",
  ],
  polymorphic: false,
} as const satisfies Reference;

type Entry = FunctionEntry<typeof reference>;

const valueRoot = { of: "Stat.Value", part: "root" } as const;
const diffRoot = { of: "Stat.Diff", part: "root" } as const;
const diffIcon = { of: "Stat.Diff", part: "diffIcon" } as const;
const labelRoot = { of: "Stat.Label", part: "root" } as const;
const iconRoot = { of: "Stat.Icon", part: "root" } as const;
const countdownRoot = { of: "Stat.Countdown", part: "root" } as const;

const stat = (props: Props) => unbuilt("Stat", { label: "Users", value: 92_410.5, ...props });

type Case = readonly [props: Props, text: string];

const textsAt =
  (address: typeof valueRoot | typeof diffRoot, cases: readonly Case[]) =>
  ({ at, update }: Rendered) => {
    for (const [props, text] of cases) {
      update(props);
      expect(at(address).textContent, JSON.stringify(props)).toBe(text);
    }
  };

const heard: string[] = [];

type Counting = {
  readonly after: (milliseconds: number) => void;
  readonly shown: () => string | null | undefined;
  readonly update: (props: Props) => void;
};

const counting =
  (props: Props, check: (countdown: Counting) => void) =>
  ({ beside, container, update }: Rendered) =>
    onAHeldClock(
      () => update({}),
      (after) => {
        heard.length = 0;
        const { unmount, update: change } = beside(unbuilt("Stat.Countdown", props));
        after(0);
        check({
          after,
          shown: () =>
            container.ownerDocument.querySelector(".osechi-StatCountdown-value [aria-live=off]")
              ?.textContent,
          update: (next) => {
            change(next);
            after(0);
          },
        });
        unmount();
      },
    );

const entries: readonly Entry[] = [
  {
    id: "Stat.shown.parts",
    says: "it shows its icon, its label, its value between a prefix and a suffix, and its change, and none of those it is not given",
    about: "every part",
    fixture: stat({ icon: "i", prefix: "$", suffix: "USD", diff: 4.1 }),
    assert: async ({ all, at, axe, root, update }) => {
      expect(at(iconRoot).textContent, "icon").toBe("i");
      expect(at(labelRoot).textContent, "label").toBe("Users");
      expect(at(valueRoot).textContent, "value").toBe("$92410.5USD");
      expect(at(diffRoot).textContent, "diff").toBe("+4.1% increase");
      expect(computed(at(valueRoot), "font-variant-numeric"), "its digits").toBe("tabular-nums");
      expect(await axe(), "axe").toEqual([]);
      update({ icon: undefined, label: undefined, value: undefined, diff: undefined });
      for (const part of [iconRoot, labelRoot, valueRoot, diffRoot]) {
        expect(all(part), part.of).toHaveLength(0);
      }
      expect(root.textContent, "nothing").toBe("");
    },
    status: "holds",
  },
  {
    id: "Stat.value.number",
    says: "the value is written with the separators and the decimals it is given, a text of digits too, and another text as it is",
    about: "prop thousandSeparator",
    fixture: stat({}),
    assert: textsAt(valueRoot, [
      [{ thousandSeparator: true }, "92,410.5"],
      [{ decimalScale: 2, fixedDecimalScale: true }, "92,410.50"],
      [{ thousandSeparator: ".", decimalSeparator: "," }, "92.410,50"],
      [{ value: "1234.5" }, "1.234,50"],
      [{ value: "N/A" }, "N/A"],
      [{ value: "" }, ""],
      [{ value: 0 }, "0,00"],
      [{ value: Number.NaN }, ""],
      [{ value: Number.POSITIVE_INFINITY }, ""],
    ]),
    status: "holds",
  },
  {
    id: "Stat.value.formatter",
    says: "a formatter writes the value it is given itself, and is not asked while there is none",
    about: "prop formatter",
    fixture: stat({}),
    assert: ({ all, at, update }) => {
      const asked: unknown[] = [];
      const formatter = (value: unknown) => {
        asked.push(value);
        return `about ${String(value)}`;
      };
      update({ formatter, value: undefined });
      expect(all(valueRoot), "no value").toHaveLength(0);
      expect(asked, "asked with no value").toEqual([]);
      update({ value: 90, thousandSeparator: true, animate: true });
      expect(at(valueRoot).textContent, "a number").toBe("about 90");
      update({ value: "1e3" });
      expect(at(valueRoot).textContent, "a text").toBe("about 1e3");
    },
    status: "holds",
  },
  {
    id: "Stat.value.animate",
    says: "with animate a number rolls, and a text does not",
    about: "prop animate",
    fixture: stat({ animate: true, thousandSeparator: true }),
    assert: ({ all, at, update }) => {
      const rolling = { of: "RollingNumber", part: "root" } as const;
      expect(at(rolling).getAttribute("aria-label"), "its name").toBe("92,410.5");
      update({ value: "12" });
      expect(all(rolling), "a text of digits").toHaveLength(0);
      expect(at(valueRoot).textContent, "its text").toBe("12");
    },
    status: "holds",
  },
  {
    id: "Stat.value.color",
    says: "color sets the colour of the value alone",
    about: "prop color",
    fixture: stat({ color: "blue", diff: 0 }),
    assert: ({ at, update }) => {
      const colourOf = (address: typeof valueRoot | typeof diffRoot) =>
        computed(at(address), "color");
      const [value, diff] = [colourOf(valueRoot), colourOf(diffRoot)];
      update({ color: undefined });
      expect(colourOf(valueRoot), "the value").not.toBe(value);
      expect(colourOf(diffRoot), "the change").toBe(diff);
    },
    status: "holds",
  },
  {
    id: "Stat.value.narrow",
    says: "a unit with no room beside its number goes under it, inside the Stat, and stays beside it where there is room",
    about: "prop suffix",
    fixture: stat({ prefix: "$", suffix: "USD", value: 1340.5, w: 150 }),
    assert: ({ at, root, update }) => {
      const sides = () => ({
        number: at({ of: "NumberFormatter", part: "root" }).getBoundingClientRect(),
        unit: at({ of: "Stat.Value", part: "suffix" }).getBoundingClientRect(),
      });
      const narrow = sides();
      expect(narrow.unit.right, "inside").toBeLessThanOrEqual(root.getBoundingClientRect().right);
      expect(narrow.unit.top, "under").toBeGreaterThanOrEqual(narrow.number.bottom - 1);
      update({ w: 400 });
      const wide = sides();
      expect(wide.unit.left, "beside").toBeGreaterThan(wide.number.right);
    },
    status: "holds",
  },
  {
    id: "Stat.diff.percentage",
    says: "the change is a signed percentage, rounded to one decimal at most, and one that rounds to zero points nowhere",
    about: "prop diff",
    fixture: stat({ diff: 12.4 }),
    assert: (rendered) => {
      textsAt(diffRoot, [
        [{ diff: 12.4 }, "+12.4% increase"],
        [{ diff: -8.25 }, "-8.3% decrease"],
        [{ diff: 8.25 }, "+8.3% increase"],
        [{ diff: 5 }, "+5% increase"],
        [{ diff: 0.04 }, "0% no change"],
        [{ diff: -0.04 }, "0% no change"],
        [{ diff: 0 }, "0% no change"],
      ])(rendered);
      const { all, at, update } = rendered;
      expect(at(diffRoot).dataset.direction, "zero").toBe("none");
      expect(all(diffIcon), "its arrow").toHaveLength(0);
      update({ diff: -0.06 });
      expect(at(diffRoot).dataset.direction, "rounds away from zero").toBe("down");
      update({ diff: Number.NaN });
      expect(all(diffRoot), "NaN").toHaveLength(0);
    },
    status: "holds",
  },
  {
    id: "Stat.diff.sentiment",
    says: "positiveDirection says which way is good, up unless given, and none keeps both neutral",
    about: "prop positiveDirection",
    fixture: stat({ diff: 1 }),
    assert: ({ at, update }) => {
      const cases = [
        [undefined, "positive", "negative"],
        ["down", "negative", "positive"],
        ["none", "neutral", "neutral"],
      ] as const;
      for (const [positiveDirection, above, below] of cases) {
        update({ positiveDirection, diff: 1 });
        expect(at(diffRoot).dataset.sentiment, `${positiveDirection}, above zero`).toBe(above);
        update({ diff: -1 });
        expect(at(diffRoot).dataset.sentiment, `${positiveDirection}, below zero`).toBe(below);
      }
    },
    status: "holds",
  },
  {
    id: "Stat.diff.formatter",
    says: "diffFormatter writes the change, whose direction is then that of the whole number",
    about: "prop diffFormatter",
    fixture: stat({ diff: 0.04, diffFormatter: (diff: number) => `${diff * 100} bp` }),
    assert: ({ at }) => {
      expect(at(diffRoot).textContent).toBe("4 bp increase");
      expect(at(diffRoot).dataset.direction).toBe("up");
    },
    status: "holds",
  },
  {
    id: "Stat.diff.formatter-of-nothing",
    says: "a diffFormatter that gives nothing writes nothing, and not the percentage",
    about: "prop diffFormatter",
    fixture: stat({ diff: 0.123456, diffFormatter: () => null }),
    assert: ({ at }) => {
      expect(at(diffRoot).querySelector("bdi")?.textContent).toBe("");
    },
    status: "holds",
  },
  {
    id: "Stat.diff.labels",
    says: "diffLabels gives the words read after the change, each on its own",
    about: "prop diffLabels",
    fixture: stat({ diff: 1, diffLabels: { increase: "more", neutral: "same" } }),
    assert: textsAt(diffRoot, [
      [{ diff: 1 }, "+1% more"],
      [{ diff: -1 }, "-1% decrease"],
      [{ diff: 0 }, "0% same"],
    ]),
    status: "holds",
  },
  {
    id: "Stat.diff.icon",
    says: "the arrow is hidden from assistive technology, turns with the direction, and withDiffIcon={false} takes it off",
    about: "prop withDiffIcon",
    fixture: stat({ diff: 1 }),
    assert: ({ all, at, update }) => {
      const path = () => at(diffIcon).querySelector("path")?.getAttribute("d");
      expect(at(diffIcon).getAttribute("aria-hidden"), "aria-hidden").toBe("true");
      const up = path();
      update({ diff: -1 });
      expect(path(), "below zero").not.toBe(up);
      update({ withDiffIcon: false });
      expect(all(diffIcon), "without it").toHaveLength(0);
    },
    status: "holds",
  },
  {
    id: "Stat.diff.left-to-right",
    says: "the change reads left to right in a page that reads the other way",
    about: "part diff",
    fixture: stat({ diff: -8.2, dir: "rtl" }),
    assert: ({ at }) => {
      expect(at(diffRoot).querySelector("bdi")?.dir).toBe("ltr");
    },
    status: "holds",
  },
  {
    id: "Stat.diff.own",
    says: "a Stat.Diff takes its good direction from the Stat, or its own, and shows children in place of the written change",
    about: "export Stat.Diff",
    fixture: unbuilt("Stat", { positiveDirection: "down" }, [
      unbuilt("Stat.Diff", { value: 1, labels: { increase: "more" } }),
    ]),
    assert: ({ at, update }) => {
      expect(at(diffRoot).dataset.sentiment, "that of the Stat").toBe("negative");
      expect(at(diffRoot).textContent, "its own words").toBe("+1% more");
      update({ positiveDirection: "up" }, 1);
      expect(at(diffRoot).dataset.sentiment, "its own").toBe("positive");
      update({ value: 0.04, children: "a little more" }, 1);
      expect(at(diffRoot).textContent, "children").toBe("a little more more");
      update({ value: undefined }, 1);
      expect(at(diffRoot).textContent, "children with no value").toBe("a little more");
    },
    status: "holds",
  },
  {
    id: "Stat.diff.direction-over-theme",
    says: "the good direction of the Stat wins over a theme's default for Stat.Diff, which wins over up",
    about: "prop positiveDirection",
    fixture: unbuilt(
      "OsechiProvider",
      {
        getRootElement: () => undefined,
        theme: { components: { StatDiff: { defaultProps: { positiveDirection: "down" } } } },
      },
      [stat({ diff: 1, positiveDirection: "up" }), stat({ diff: 1 })],
    ),
    assert: ({ all }) => {
      expect(all(diffRoot).map(({ dataset }) => dataset.sentiment)).toEqual([
        "positive",
        "negative",
      ]);
    },
    status: "holds",
  },
  {
    id: "Stat.loading.placeholder",
    says: "while loading a placeholder covers the value, the prefix and the suffix stay, the change is away and the root is busy",
    about: "prop loading",
    fixture: stat({ loading: true, prefix: "$", suffix: "USD", diff: 1 }),
    assert: ({ all, at, root, update }) => {
      const skeleton = { of: "Skeleton", part: "root" } as const;
      expect(root.getAttribute("aria-busy"), "aria-busy").toBe("true");
      expect(root.hasAttribute("data-loading"), "data-loading").toBe(true);
      expect(at(valueRoot).textContent, "its text").toBe("$0000USD");
      expect(
        at(skeleton).querySelector("[aria-hidden=true]")?.textContent,
        "hidden from assistive technology",
      ).toBe("0000");
      expect(all(diffRoot), "the change").toHaveLength(0);
      update({ value: undefined });
      expect(all(skeleton), "with no value yet").toHaveLength(1);
      update({ value: 7, loading: false });
      expect(root.hasAttribute("aria-busy"), "after it").toBe(false);
      expect(at(valueRoot).textContent, "the value").toBe("$7USD");
      expect(all(diffRoot), "the change is back").toHaveLength(1);
    },
    status: "holds",
  },
  {
    id: "Stat.children.layout",
    says: "children take the place of what the other props show, with every Stat.Icon before the body and the rest in it as written",
    about: "part body",
    fixture: unbuilt("Stat", { label: "Users", value: 1, icon: "own" }, [
      unbuilt("Stat.Label", {}, "Revenue"),
      unbuilt("Stat.Icon", {}, "i"),
      unbuilt("Stat.Diff", { value: 1 }),
      unbuilt("Stat.Value", { prefix: "$" }, "1,340"),
    ]),
    assert: ({ at, root }) => {
      expect([...root.children], "the root").toEqual([at(iconRoot), at({ part: "body" })]);
      expect([...at({ part: "body" }).children], "the body").toEqual([
        at(labelRoot),
        at(diffRoot),
        at(valueRoot),
      ]);
      expect(root.textContent, "its text").toBe("iRevenue+1% increase$1,340");
    },
    status: "holds",
  },
  {
    id: "Stat.countdown.ticks",
    says: "Stat.Countdown shows the time left until its moment, tells it at each tick, stops at zero and calls onFinish once",
    about: "prop onFinish",
    fixture: unbuilt("Box", {}),
    assert: counting(
      {
        value: newYear + 3000,
        onTick: (left: number) => void heard.push(`${left}`),
        onFinish: () => void heard.push("finished"),
      },
      ({ after, shown }) => {
        expect(shown(), "at first").toBe("00:00:03");
        after(1000);
        expect(shown(), "after 1 s").toBe("00:00:02");
        after(5000);
        expect(shown(), "at its end").toBe("00:00:00");
        expect(
          heard.filter((each) => each === "finished"),
          "onFinish",
        ).toHaveLength(1);
        expect(heard, "onTick").toContain("2000");
      },
    ),
    status: "holds",
  },
  {
    id: "Stat.countdown.format",
    says: "format says which units it shows, the first of them holds the larger ones, and a text in brackets stays",
    about: "prop format",
    fixture: unbuilt("Box", {}),
    assert: counting({ value: newYear + 90_061_250 }, ({ after, shown, update }) => {
      expect(shown(), "at first").toBe("25:01:02");
      update({ format: "D [days] HH:mm" });
      expect(shown(), "days").toBe("1 days 01:02");
      update({ format: "s.SSS" });
      after(50);
      expect(shown(), "thousandths").toMatch(/^90061\.2\d\d$/);
    }),
    status: "holds",
  },
  {
    id: "Stat.countdown.new-moment",
    says: "another value starts the countdown again, a Date too, and an invalid one shows zeros and calls nothing",
    about: "prop value",
    fixture: unbuilt("Box", {}),
    assert: counting(
      { value: newYear + 1000, onFinish: () => void heard.push("finished") },
      ({ after, shown, update }) => {
        after(2000);
        expect(heard, "the first moment").toEqual(["finished"]);
        update({ value: new Date(newYear + 5000) });
        expect(shown(), "another moment").toBe("00:00:03");
        after(4000);
        expect(heard, "both moments").toEqual(["finished", "finished"]);
        update({ value: new Date(Number.NaN) });
        after(2000);
        expect(shown(), "an invalid moment").toBe("00:00:00");
        expect(heard, "an invalid moment calls nothing").toHaveLength(2);
      },
    ),
    status: "holds",
  },
  {
    id: "Stat.countdown.shown",
    says: "Stat.Countdown has the parts of a Stat with its size and its colour, and its ticks are not read out",
    about: "export Stat.Countdown",
    fixture: unbuilt("Stat.Countdown", {
      value: 0,
      label: "Ends in",
      icon: "i",
      prefix: "in",
      suffix: "left",
      size: "xl",
      color: "blue",
    }),
    assert: async ({ all, at, axe }) => {
      expect(at(countdownRoot).textContent, "its text").toBe("iEnds inin00:00:00left");
      expect(computed(at(valueRoot), "font-size"), "size").toBe("44px");
      expect(at(valueRoot).querySelector("[aria-live=off]")?.textContent, "aria-live").toBe(
        "00:00:00",
      );
      expect(all(diffRoot), "no change").toHaveLength(0);
      expect(await axe(), "axe").toEqual([]);
    },
    status: "holds",
  },
];

const givenElement = () => Object.assign(document.createElement("em"), { textContent: "given" });

type Promise = {
  readonly about: Entry["about"];
  readonly says: string;
  readonly fixture: Fixture;
  readonly assert: Entry["assert"];
};

const lengthVariables = [
  ["--stat-gap", { part: "root" }, "column-gap", "the space beside the icon"],
  ["--stat-value-fz", valueRoot, "font-size", "the size of the value"],
  ["--stat-label-fz", labelRoot, "font-size", "the size of the label"],
  ["--stat-diff-fz", diffRoot, "font-size", "the size of the change"],
  ["--stat-icon-size", iconRoot, "width", "the size of the icon"],
] as const;

const shownIn = [
  ["prop label", "label", labelRoot],
  ["prop icon", "icon", iconRoot],
  ["prop prefix", "prefix", { part: "prefix" }],
  ["prop suffix", "suffix", { part: "suffix" }],
] as const;

const written = [
  ["prop decimalScale", { decimalScale: 0 }, "92411"],
  ["prop fixedDecimalScale", { decimalScale: 3, fixedDecimalScale: true }, "92410.500"],
  ["prop decimalSeparator", { decimalSeparator: "," }, "92410,5"],
] as const;

const inALayout = [
  ["StatLabel", "Stat.Label", labelRoot, { children: "Revenue" }, "Revenue"],
  ["StatIcon", "Stat.Icon", iconRoot, { children: "i" }, "i"],
  ["StatValue", "Stat.Value", valueRoot, { children: "9", prefix: "$", suffix: "k" }, "$9k"],
] as const;

const promises: readonly Promise[] = [
  ...lengthVariables.map(([variable, address, property, what]): Promise => ({
    about: `variable ${variable}`,
    says: `${variable} is ${what}`,
    fixture: stat({ icon: "i", diff: 1, style: { [variable]: "7px" } }),
    assert: ({ at }) => {
      expect(computed(at(address), property)).toBe("7px");
    },
  })),
  ...shownIn.map(([about, prop, address]): Promise => ({
    about,
    says: `${prop} takes an element too, and shows it in its part`,
    fixture: stat({ [prop]: givenElement }),
    assert: ({ at }) => {
      expect(at(address).querySelector("em")?.textContent).toBe("given");
    },
  })),
  ...written.map(([about, props, text]): Promise => ({
    about,
    says: `${about.slice("prop ".length)} writes 92410.5 as ${text}`,
    fixture: stat(props),
    assert: ({ at }) => {
      expect(at(valueRoot).textContent).toBe(text);
    },
  })),
  ...inALayout.flatMap(([exported, member, address, props, text]) =>
    ([exported, member] as const).map((name): Promise => ({
      about: `export ${name}`,
      says: `${name} shows its children in a layout of the app's own`,
      fixture: unbuilt("Stat", {}, [unbuilt(name, props)]),
      assert: ({ at }) => {
        expect(at(address).textContent).toBe(text);
      },
    })),
  ),
  {
    about: "export StatDiff",
    says: "StatDiff is Stat.Diff",
    fixture: unbuilt("Stat", {}, [unbuilt("StatDiff", { value: -2 })]),
    assert: ({ at }) => {
      expect(at(diffRoot).textContent).toBe("-2% decrease");
    },
  },
  {
    about: "export StatCountdown",
    says: "StatCountdown is Stat.Countdown",
    fixture: unbuilt("StatCountdown", { value: 0, format: "mm:ss" }),
    assert: ({ at }) => {
      expect(at(countdownRoot).textContent).toBe("00:00");
    },
  },
  {
    about: "part body",
    says: "children that show nothing leave the place to the other props",
    fixture: unbuilt("Stat", { label: "Users", value: 1, icon: "own", children: null }),
    assert: ({ root }) => {
      expect(root.textContent).toBe("ownUsers1");
    },
  },
  {
    about: "prop labels",
    says: "labels gives a Stat.Diff the words read after its change",
    fixture: unbuilt("Stat", {}, [
      unbuilt("Stat.Diff", { value: -1, labels: { decrease: "less" } }),
    ]),
    assert: ({ at }) => {
      expect(at(diffRoot).textContent).toBe("-1% less");
    },
  },
  {
    about: "prop withIcon",
    says: "withIcon={false} takes the arrow off a Stat.Diff",
    fixture: unbuilt("Stat", {}, [unbuilt("Stat.Diff", { value: 1 })]),
    assert: ({ all, update }) => {
      expect(all(diffIcon), "unless given").toHaveLength(1);
      update({ withIcon: false }, 1);
      expect(all(diffIcon), "false").toHaveLength(0);
    },
  },
  {
    about: "prop size",
    says: "size takes a name, or one length for every text and the icon",
    fixture: stat({ icon: "i", size: "xl" }),
    assert: ({ at, update }) => {
      expect(computed(at(valueRoot), "font-size"), "xl").toBe("44px");
      update({ size: 50 });
      expect(computed(at(valueRoot), "font-size"), "the value at 50").toBe("50px");
      expect(computed(at(iconRoot), "width"), "the icon at 50").toBe("50px");
    },
  },
  {
    about: "prop animationDuration",
    says: "animationDuration is the time that a number takes to roll",
    fixture: stat({ animate: true, animationDuration: 90 }),
    assert: ({ at }) => {
      expect(computed(at({ of: "RollingNumber", part: "root" }), "--rn-duration")).toBe("90ms");
    },
  },
  {
    about: "prop onTick",
    says: "onTick hears the milliseconds left at each tick",
    fixture: unbuilt("Box", {}),
    assert: counting(
      { value: newYear + 3000, onTick: (left: number) => void heard.push(`${left}`) },
      ({ after }) => {
        after(2000);
        expect(heard).toEqual(expect.arrayContaining(["2000", "1000"]));
      },
    ),
  },
];

const promised = promises.map((entry): Entry => ({
  ...entry,
  id: `Stat.promised.${entry.about.replaceAll(/[^A-Za-z]+/g, "-")}` as ContractId,
  status: "holds",
}));

const statuses = { ...layoutStatuses, "static classes": "holds", renderRoot: undefined } as const;

const memberReference = {
  props: [],
  parts: ["root"],
  variables: [],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

const memberStatuses = {
  ...statuses,
  vars: undefined,
  "static varsResolver": undefined,
} as const;

const memberProps = {
  StatIcon: { children: "i" },
  StatLabel: { children: "Revenue" },
  StatValue: { children: "1,340.50", prefix: "$", suffix: "USD" },
  StatDiff: { value: 4.1 },
} as const satisfies Partial<Record<ComponentName, Props>>;

type Member = keyof typeof memberProps;

const members = Object.keys(memberProps) as Member[];

const partOf = (name: Member) => name.slice("Stat".length).toLowerCase();

const parted = (root: Props, given: Readonly<Partial<Record<Member, Props>>> = {}): Fixture =>
  unbuilt(
    "Stat",
    root,
    members.map((name) => unbuilt(name, { ...memberProps[name], ...given[name] })),
  );

const classesOf = (component: "Stat" | "StatCountdown", id: ContractId): MemberEntry => ({
  id,
  says: `${component}: ${component}.classes maps every part, the ones of its members too, to their stable classes`,
  about: "every part",
  fixture: parted({}),
  assert: ({ exports, classOf }) => {
    expect(Reflect.get(Object(exports[component]), "classes"), "static classes").toEqual(
      Object.fromEntries(reference.parts.map((part) => [part, classOf({ of: component, part })])),
    );
  },
  status: "holds",
});

const whole = memberSuite({
  component: "Stat",
  id: (area) => `Stat.${area}` as ContractId,
  reference,
  fixture: (props) => stat({ icon: "i", prefix: "$", suffix: "USD", diff: 4.1, ...props }),
  statuses,
}).filter(({ id }) => id !== "Stat.statics.classes");

const countdown = memberSuite({
  component: "StatCountdown",
  id: (area) => `Stat.countdown-${area}` as ContractId,
  reference: { ...memberReference, parts: ["root", "body", "label", "value"] },
  fixture: (props) => unbuilt("StatCountdown", { label: "Ends in", value: 0, ...props }),
  statuses: memberStatuses,
}).filter(({ id }) => id !== "Stat.countdown-statics.classes");

const partsOfItsOwn = {
  StatIcon: [],
  StatLabel: [],
  StatValue: ["prefix", "suffix"],
  StatDiff: ["diffIcon"],
} as const satisfies Record<Member, readonly string[]>;

const memberSuites = members.flatMap((name): MemberEntry[] => {
  const part = partOf(name);
  return [
    ...memberSuite({
      component: name,
      id: (area) => `Stat.${part}-${area}` as ContractId,
      reference: { ...memberReference, parts: ["root", ...partsOfItsOwn[name]] },
      fixture: (props) => parted({}, { [name]: props }),
      statuses: memberStatuses,
    }).map((entry) => onMember(name, members, entry)),
    outsideItsRoot(
      name,
      `Stat.${name.slice("Stat".length)}`,
      "Stat",
      `Stat.${part}-context.outside` as ContractId,
    ),
  ];
});

const membersCarry: MemberEntry = {
  id: "Stat.members.styles-api",
  says: "Stat: classes and styles reach its members by name, and unstyled takes their look off",
  about: "every part",
  fixture: parted({
    classes: { icon: "a-icon", label: "a-label", value: "a-value", diff: "a-diff" },
    styles: { value: { opacity: "0.3" } },
  }),
  assert: ({ at, update }) => {
    for (const name of members) {
      expect(at({ of: name, part: "root" }).classList.contains(`a-${partOf(name)}`), name).toBe(
        true,
      );
    }
    const value = getComputedStyle(at(valueRoot));
    expect(value.opacity, "styles.value").toBe("0.3");
    expect(value.fontWeight, "its look").toBe("700");
    update({ unstyled: true });
    expect(value.fontWeight, "unstyled").toBe("400");
  },
  status: "holds",
};

export const statSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...entries,
    ...promised,
    ...whole,
    classesOf("Stat", "Stat.statics.classes"),
    ...countdown,
    classesOf("StatCountdown", "Stat.countdown-statics.classes" as ContractId),
    ...memberSuites,
    membersCarry,
  ],
};
