import { expect } from "vite-plus/test";
import { computed, radiusLengths, testColours, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionEntry, FunctionSpec, Props, Reference } from "#/spec/format.ts";
import { inlineControlEntries } from "#/spec/inline-control-members.ts";
import { inTheNextTask, radiusRounds } from "#/spec/inline-control-readings.ts";
import { inlineFieldEntries } from "#/spec/inline-field-members.ts";
import { groupOfSeveralEntries } from "#/spec/inline-group-members.ts";
import { inAForm, toggleEntries } from "#/spec/inline-toggle-members.ts";
import { layoutStatuses, settled } from "#/spec/shared.ts";
import { distanceFromTheStart, inputOf, thumbOf, trackOf } from "#/spec/switch-readings.ts";
import { memberSuite } from "#/spec/system-props.ts";

const parts = [
  "root",
  "body",
  "input",
  "track",
  "thumb",
  "trackLabel",
  "labelWrapper",
  "label",
  "description",
  "error",
] as const;

const reference = {
  props: [
    "autoContrast",
    "checked",
    "color",
    "defaultChecked",
    "description",
    "disabled",
    "error",
    "id",
    "label",
    "labelPosition",
    "offLabel",
    "onChange",
    "onLabel",
    "radius",
    "readOnly",
    "size",
    "thumbIcon",
    "value",
    "variant",
    "withThumbIndicator",
    "wrapperProps",
  ],
  parts: ["input", "track", "thumb", "trackLabel"],
  variables: ["--switch-height", "--switch-radius"],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

type Entry = FunctionEntry<typeof reference>;

const { olive } = testColours;

const sizes = {
  xs: ["32px", "16px"],
  sm: ["40px", "20px"],
  md: ["48px", "24px"],
  lg: ["60px", "30px"],
  xl: ["72px", "36px"],
} as const;

const heights = { xs: sizes.xs[1], lg: sizes.lg[1] };

const control = (props: Props = {}) => unbuilt("Switch", { "aria-label": "Wi-Fi", ...props });

const isOn = (props: Props = {}) => control({ checked: true, ...props });

const suite = memberSuite({
  component: "Switch",
  id: (area) => `Switch.${area}`,
  control: "input",
  reference: {
    props: [],
    parts,
    variables: ["--switch-height"],
    exports: [],
    polymorphic: false,
  },
  fixture: (props) =>
    unbuilt("Switch", { label: "Wi-Fi", description: "Helps", error: "Wrong", ...props }),
  statuses: { ...layoutStatuses, "static classes": "holds" },
}).filter(({ id }) => id !== "Switch.variant.data");

const trackEntries: readonly Entry[] = [
  {
    id: "Switch.native.attributes",
    says: "the input is the browser's own checkbox with role switch, and takes value, name, required and tabindex",
    about: "part input",
    status: "holds",
    fixture: control({ value: "yes", name: "wifi", required: true, tabindex: -1 }),
    assert: ({ root }) => {
      const { type, value, name, required, tabIndex } = inputOf(root);
      expect({ type, value, name, required, tabIndex }).toEqual({
        type: "checkbox",
        value: "yes",
        name: "wifi",
        required: true,
        tabIndex: -1,
      });
    },
  },
  {
    id: "Switch.track.covered",
    says: "the input lies over the whole track and nothing beside it, and takes the press on it",
    about: "part track",
    status: "holds",
    fixture: unbuilt("Switch", { label: "Wi-Fi", description: "Helps", onLabel: "ON" }),
    assert: ({ root }) => {
      const [track, input] = [trackOf(root), inputOf(root)].map((each) =>
        each.getBoundingClientRect(),
      );
      expect([input.left, input.right], "its sides").toEqual([track.left, track.right]);
      expect(input.top, "its top").toBeLessThanOrEqual(track.top);
      expect(input.bottom, "its bottom").toBeGreaterThanOrEqual(track.bottom);
      expect(document.elementFromPoint(track.x + track.width / 2, track.y + track.height / 2)).toBe(
        inputOf(root),
      );
    },
  },
  {
    id: "Switch.track.hidden",
    says: "assistive technology reads neither the track nor what is in it",
    about: "part track",
    status: "holds",
    fixture: isOn({ onLabel: "ON", thumbIcon: "icon" }),
    assert: ({ root }) => {
      expect(trackOf(root).getAttribute("aria-hidden")).toBe("true");
      expect(trackOf(root).innerText).toContain("ON");
    },
  },
  {
    id: "Switch.track.label",
    says: "the track shows offLabel while the switch is off and onLabel while it is on, for a press and for checked",
    about: "prop onLabel",
    status: "holds",
    fixture: control({ onLabel: "ON", offLabel: "OFF" }),
    assert: async ({ root, update }) => {
      const text = () => trackOf(root).innerText;
      expect(text(), "off").toBe("OFF");
      inputOf(root).click();
      await inTheNextTask();
      expect(text(), "pressed").toBe("ON");
      update({ checked: false });
      expect(text(), "the app's").toBe("OFF");
    },
  },
  {
    id: "Switch.track.label-width",
    says: "a label that is longer than the room beside the thumb widens the track, and data-without-labels stands on a track with neither label",
    about: "prop offLabel",
    status: "holds",
    fixture: control({ offLabel: "Not available" }),
    assert: ({ root, update }) => {
      const width = () => trackOf(root).getBoundingClientRect().width;
      expect(width(), "a long label").toBeGreaterThan(40);
      const label = trackOf(root).lastElementChild as HTMLElement;
      expect(label.scrollWidth, "all of it").toBeLessThanOrEqual(label.clientWidth);
      expect(trackOf(root).hasAttribute("data-without-labels"), "a label").toBe(false);
      update({ offLabel: undefined });
      expect(width(), "no label").toBe(40);
      expect(trackOf(root).hasAttribute("data-without-labels"), "no label").toBe(true);
    },
  },
  {
    id: "Switch.thumb.place",
    says: "the thumb stands at the start of the track while the switch is off and at its end while it is on, in both directions of writing",
    about: "part thumb",
    status: "holds",
    fixture: control({ style: { "--switch-track-label-padding": "2px" } }),
    assert: ({ root, update }) => {
      for (const direction of ["ltr", "rtl"]) {
        update({ checked: false, wrapperProps: { dir: direction } });
        settled(thumbOf(root), "left");
        expect(distanceFromTheStart(root), `${direction}, off`).toBe(2);
        update({ checked: true });
        settled(thumbOf(root), "left");
        expect(distanceFromTheStart(root), `${direction}, on`).toBe(40 - 22 - 2);
      }
    },
  },
  {
    id: "Switch.thumb.icon",
    says: "thumbIcon shows in the middle of the thumb",
    about: "prop thumbIcon",
    status: "holds",
    fixture: control({ thumbIcon: "x" }),
    assert: ({ root }) => {
      expect(thumbOf(root).textContent).toBe("x");
      expect(computed(thumbOf(root), "justify-content")).toBe("center");
    },
  },
  {
    id: "Switch.thumb.indicator",
    says: "withThumbIndicator writes data-with-thumb-indicator on the thumb and draws a dot in the colour of the track, but not beside a thumbIcon, and none is drawn unless it is given",
    about: "prop withThumbIndicator",
    status: "holds",
    fixture: isOn({ color: olive }),
    assert: ({ root, update }) => {
      const dot = () => getComputedStyle(thumbOf(root), "::before");
      const marked = () => thumbOf(root).hasAttribute("data-with-thumb-indicator");
      expect([marked(), dot().content], "unset").toEqual([false, "none"]);
      update({ withThumbIndicator: true });
      expect([marked(), dot().content], "given").toEqual([true, '""']);
      expect(dot().backgroundColor, "its colour").toBe(olive);
      update({ thumbIcon: "x" });
      expect([marked(), dot().content], "with an icon").toEqual([false, "none"]);
    },
  },
];

const lookEntries: readonly Entry[] = [
  {
    id: "Switch.auto-contrast.off",
    says: "while the switch is on, the thumb and onLabel are black on a light color, and the theme's white with autoContrast off",
    about: "prop autoContrast",
    status: "holds",
    fixture: isOn({ color: "#ffd43b", onLabel: "ON" }),
    assert: ({ root, at, update }) => {
      const white = "rgb(255, 255, 255)";
      const black = "color(srgb-linear 0 0 0)";
      const drawn = () => [
        settled(thumbOf(root), "background-color"),
        settled(at({ part: "trackLabel" }), "color"),
      ];
      expect(drawn(), "unset").toEqual([black, black]);
      update({ autoContrast: false });
      expect(drawn(), "off").toEqual([white, white]);
      update({ autoContrast: true });
      expect(drawn(), "on").toEqual([black, black]);
    },
  },
  {
    id: "Switch.variant.data",
    says: "variant writes data-variant on the root, filled whatever is given, since the switch has one look",
    about: "prop variant",
    status: "holds",
    fixture: isOn(),
    assert: ({ root, update }) => {
      const marks = () => [root.dataset["variant"], settled(trackOf(root), "background-color")];
      const filled = marks();
      expect(filled[0], "unset").toBe("filled");
      update({ variant: "unknown" });
      expect(marks(), "not listed").toEqual(filled);
    },
    decision: "Q432",
  },
  {
    id: "Switch.size.scale",
    says: "each size from xs to xl makes the track 16, 20, 24, 30 or 36 pixels high and twice as wide through --switch-height, sm unless given, and the label's text and its line grow with it",
    about: "prop size",
    status: "holds",
    fixture: control({ label: "Wi-Fi" }),
    assert: ({ root, at, update }) => {
      const sides = () => ["width", "height"].map((name) => computed(trackOf(root), name));
      expect(sides(), "no size").toEqual(sizes.sm);
      let before = 0;
      for (const [size, [width, height]] of Object.entries(sizes)) {
        update({ size });
        expect(sides(), size).toEqual([width, height]);
        const [text, line] = ["font-size", "line-height"].map((name) =>
          Number.parseFloat(computed(at({ part: "label" }), name)),
        );
        expect(text, "the text").toBeGreaterThan(before);
        expect(line, "the line").toBeGreaterThanOrEqual(Number.parseFloat(height));
        before = text;
      }
    },
  },
  {
    id: "Switch.size.length",
    says: "a size of 40 or 2.5rem makes the track 40 pixels high and 80 wide, with a thumb that fits in it",
    about: "variable --switch-height",
    status: "holds",
    fixture: control({ size: 40 }),
    assert: ({ root, update }) => {
      const sides = () => [
        computed(trackOf(root), "width"),
        computed(trackOf(root), "height"),
        computed(thumbOf(root), "height"),
      ];
      expect(sides(), "a number").toEqual(["80px", "40px", "36px"]);
      update({ size: "2.5rem" });
      expect(sides(), "a length").toEqual(["80px", "40px", "36px"]);
      expect(root.hasAttribute("data-size"), "data-size").toBe(false);
    },
    decision: "Q432",
  },
  {
    id: "Switch.radius.scale",
    says: "radius rounds the track and the thumb by a step of the scale or by a length",
    about: "prop radius",
    status: "holds",
    fixture: control(),
    assert: ({ root, update }) => {
      radiusRounds(trackOf(root), update);
      radiusRounds(thumbOf(root), update);
      update({ radius: undefined, vars: () => ({ root: { "--switch-radius": "9px" } }) });
      expect(computed(trackOf(root), "border-top-left-radius"), "--switch-radius").toBe("9px");
    },
  },
  {
    id: "Switch.radius.default",
    says: "with no radius the track is fully round, whatever the theme's defaultRadius is",
    about: "variable --switch-radius",
    status: "holds",
    fixture: { ...control(), provider: { unbuilt: { theme: { defaultRadius: "xs" } } } },
    assert: ({ root, update }) => {
      const corner = () => computed(trackOf(root), "border-top-left-radius");
      expect(Number.parseFloat(corner()), "its own").toBeGreaterThan(36);
      update({ radius: "xs" });
      expect(corner(), "given").toBe(radiusLengths.xs);
    },
  },
  {
    id: "Switch.form.submitted",
    says: "a form sends the input's value under its name while the switch is on",
    about: "prop value",
    status: "holds",
    fixture: isOn({ name: "wifi", value: 5 }),
    assert: ({ root, update }) => {
      inAForm(root, (form) => {
        const sent = () => [...new FormData(form)];
        expect(sent(), "on").toEqual([["wifi", "5"]]);
        update({ value: undefined });
        expect(sent(), "with no value").toEqual([["wifi", "on"]]);
        update({ checked: false });
        expect(sent(), "off").toEqual([]);
      });
    },
  },
  {
    id: "Switch.accessibility.axe",
    says: "a Switch has no accessibility violation with a label, messages, labels in its track, disabled or on, nor when aria-label names it",
    about: "every part",
    status: "holds",
    fixture: unbuilt("Switch", { label: "Wi-Fi" }),
    assert: async ({ axe, update }) => {
      const states: readonly Props[] = [
        {},
        { description: "Helps", error: "Wrong" },
        { onLabel: "ON", offLabel: "OFF" },
        { checked: true },
        { disabled: true },
        { disabled: false, label: undefined, "aria-label": "Wi-Fi" },
      ];
      for (const state of states) {
        update(state);
        expect(await axe(), JSON.stringify(state)).toEqual([]);
      }
    },
  },
];

export const switchSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...suite,
    ...inlineFieldEntries({
      component: "Switch",
      control,
      inputOf,
      errorOn: "track",
      positionOn: "track",
    }),
    ...inlineControlEntries({
      component: "Switch",
      control,
      inputOf,
      markedControl: "the track of a switch that is on",
      paintedOf: trackOf,
    }),
    ...toggleEntries({ component: "Switch", control, inputOf, paintedOf: trackOf, heights }),
    ...trackEntries,
    ...lookEntries,
    ...groupOfSeveralEntries({
      component: "Switch",
      paintedOf: (input) => input.nextElementSibling as Element,
      height: heights.lg,
    }),
  ],
};
