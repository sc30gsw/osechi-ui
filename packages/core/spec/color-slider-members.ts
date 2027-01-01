import { expect } from "vite-plus/test";
import { computed } from "#/spec/fixtures.ts";
import { expectSeenOverEveryColour } from "#/spec/thumb-contrast.ts";
import { keyOn, pressAt } from "#/spec/slider-gestures.ts";
import type {
  ComponentName,
  Fixture,
  FunctionEntry,
  Props,
  Reference,
  Rendered,
} from "#/spec/format.ts";

export const colorSliderReference = {
  props: [
    "focusable",
    "look",
    "onChange",
    "onChangeEnd",
    "onScrubEnd",
    "onScrubStart",
    "size",
    "value",
  ],
  parts: ["root", "sliderOverlay", "thumb"],
  variables: ["--cp-thumb-size"],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

type Entry = FunctionEntry<typeof colorSliderReference>;

type ColorSlider = {
  readonly component: ComponentName;
  readonly fixtureOf: (props: Props) => Fixture;
  readonly max: number;
  readonly halfway: number;
  readonly aKeyOn: number;
  readonly aKeyBack: number;
  readonly aQuarter: number;
};

const thumbPart = { part: "thumb" } as const;
const overlayPart = { part: "sliderOverlay" } as const;

const heard: string[] = [];
const hears = {
  onChange: (value: number) => void heard.push(`change ${value}`),
  onChangeEnd: (value: number) => void heard.push(`end ${value}`),
  onScrubStart: () => void heard.push("start"),
  onScrubEnd: () => void heard.push("over"),
};

const middleOf = (element: Element) => {
  const { left, width } = element.getBoundingClientRect();
  return left + width / 2;
};

const shareOf = ({ root, at }: Pick<Rendered, "root" | "at">) => {
  const { left, width } = root.getBoundingClientRect();
  return (middleOf(at(thumbPart)) - left) / width;
};

const thinSizes = { xs: [4, 14], sm: [6, 16], md: [8, 18], lg: [10, 22], xl: [12, 26] };
const thumbSizes = { xs: 8, sm: 12, md: 16, lg: 20, xl: 22 };

function expectReached(root: HTMLElement) {
  const expectPressed = (slider: HTMLElement, where: string) => {
    slider.scrollIntoView({ block: "center" });
    const { left, top, width, height } = slider.getBoundingClientRect();
    for (const away of [-11, 11])
      expect(
        slider.contains(document.elementFromPoint(left + width / 2, top + height / 2 + away)),
        `${where}, ${away}px`,
      ).toBe(true);
  };
  expectPressed(root, "alone");
  const other = root.cloneNode(true);
  if (!(other instanceof HTMLElement)) throw new Error("The copy is no element.");
  other.style.marginBlockStart = "";
  root.after(other);
  expectPressed(root, "over another one");
  expectPressed(other, "under another one");
  other.remove();
}

export function colorSliderEntries({
  component,
  fixtureOf,
  max,
  halfway,
  aKeyOn,
  aKeyBack,
  aQuarter,
}: ColorSlider): readonly Entry[] {
  const slider = (props: Props) => fixtureOf({ ...hears, ...props });
  const holds = { status: "holds" } as const;
  return [
    {
      ...holds,
      id: `${component}.root.slider`,
      says: "the root is the slider that assistive technology and the Tab key reach, from 0 to its end",
      about: "part root",
      fixture: slider({ value: halfway }),
      assert: ({ root }) => {
        const read = ["role", "tabindex", "aria-valuemin", "aria-valuemax", "aria-valuenow"];
        expect(read.map((name) => root.getAttribute(name))).toEqual([
          "slider",
          "0",
          "0",
          String(max),
          String(halfway),
        ]);
      },
    },
    {
      ...holds,
      id: `${component}.value.thumb`,
      says: "the thumb stands where value says, and no further than either end",
      about: "prop value",
      fixture: slider({ value: 0 }),
      assert: ({ root, at, update }) => {
        expect(shareOf({ root, at }), "0").toBeCloseTo(0, 2);
        update({ value: halfway });
        expect(shareOf({ root, at }), "halfway").toBeCloseTo(0.5, 2);
        update({ value: max * 2 });
        expect(shareOf({ root, at }), "past the end").toBeCloseTo(1, 2);
        expect(root.getAttribute("aria-valuenow"), "past the end").toBe(String(max));
        update({ value: -max });
        expect(root.getAttribute("aria-valuenow"), "before the start").toBe("0");
      },
    },
    {
      ...holds,
      id: `${component}.value.kept`,
      says: "a value the app does not take changes nothing that is shown",
      about: "prop value",
      fixture: slider({ value: 0 }),
      assert: async ({ root, at }) => {
        await pressAt(root, 0.5);
        keyOn(root, "End");
        expect(shareOf({ root, at })).toBeCloseTo(0, 2);
      },
    },
    {
      ...holds,
      id: `${component}.drag.calls`,
      says: "a drag calls onScrubStart, onChange, onChangeEnd and onScrubEnd, in this order",
      about: "prop onScrubStart",
      fixture: slider({ value: 0 }),
      assert: async ({ root }) => {
        heard.length = 0;
        await pressAt(root, 0.25);
        expect(heard).toEqual(["start", `change ${aQuarter}`, `end ${aQuarter}`, "over"]);
        heard.length = 0;
        await pressAt(root, 2);
        expect(heard, "past the end").toEqual(["start", `change ${max}`, `end ${max}`, "over"]);
      },
    },
    {
      ...holds,
      id: `${component}.drag.other-buttons`,
      says: "a press of another button than the main one moves nothing",
      about: "prop onScrubEnd",
      fixture: slider({ value: 0 }),
      assert: async ({ root }) => {
        heard.length = 0;
        await pressAt(root, 0.5, 1);
        await pressAt(root, 0.5, 2);
        expect(heard).toEqual([]);
      },
    },
    {
      ...holds,
      id: `${component}.keys.moves`,
      says: "an arrow key moves by a twentieth of the track, and Home and End go to the ends",
      about: "prop onChangeEnd",
      fixture: slider({ value: halfway }),
      assert: ({ root }) => {
        heard.length = 0;
        const moves: readonly (readonly [string, number])[] = [
          ["ArrowRight", aKeyOn],
          ["ArrowUp", aKeyOn],
          ["ArrowLeft", aKeyBack],
          ["ArrowDown", aKeyBack],
          ["Home", 0],
          ["End", max],
        ];
        for (const [key] of moves) expect(keyOn(root, key), `${key} is taken`).toBe(true);
        expect(heard).toEqual(moves.flatMap(([, to]) => [`change ${to}`, `end ${to}`]));
      },
    },
    {
      ...holds,
      id: `${component}.keys.at-the-end`,
      says: "a key at an end stays there and is told again",
      about: "prop onChange",
      fixture: slider({ value: max }),
      assert: ({ root }) => {
        heard.length = 0;
        keyOn(root, "ArrowRight");
        expect(heard).toEqual([`change ${max}`, `end ${max}`]);
      },
    },
    {
      ...holds,
      id: `${component}.keys.left`,
      says: "any other key, and an arrow with Alt, Control or Meta, is left to the browser",
      about: "part root",
      fixture: slider({ value: halfway }),
      assert: ({ root }) => {
        heard.length = 0;
        const taken = [
          ...["a", "Enter", "Tab", "toString"].map((key) => keyOn(root, key)),
          ...["altKey", "ctrlKey", "metaKey"].map((modifier) =>
            keyOn(root, "ArrowLeft", { [modifier]: true }),
          ),
        ];
        expect(taken).not.toContain(true);
        expect(heard).toEqual([]);
      },
    },
    {
      ...holds,
      id: `${component}.keys.own-handler`,
      says: "an onKeyDown of the app runs first, and its preventDefault keeps the slider still",
      about: "part root",
      fixture: slider({
        value: halfway,
        onKeyDown: (event: KeyboardEvent) => {
          if (event.key === "End") event.preventDefault();
        },
      }),
      assert: ({ root }) => {
        heard.length = 0;
        keyOn(root, "End");
        expect(heard, "prevented").toEqual([]);
        keyOn(root, "Home");
        expect(heard, "not prevented").toEqual(["change 0", "end 0"]);
      },
    },
    {
      ...holds,
      id: `${component}.focusable.tab`,
      says: "focusable={false} takes it out of the tab order",
      about: "prop focusable",
      fixture: slider({ value: 0, focusable: false }),
      assert: ({ root, update }) => {
        expect(root.tabIndex, "false").toBe(-1);
        update({ focusable: true });
        expect(root.tabIndex, "true").toBe(0);
      },
    },
    {
      ...holds,
      id: `${component}.size.steps`,
      says: "size gives the thumb its diameter, and the track is 4px higher",
      about: "prop size",
      fixture: slider({ value: 0 }),
      assert: ({ at, update }) => {
        const drawn = () => [
          at(thumbPart).getBoundingClientRect().width,
          at(thumbPart).getBoundingClientRect().height,
          at(overlayPart).getBoundingClientRect().height,
        ];
        expect(drawn(), "none").toEqual([16, 16, 20]);
        for (const [size, length] of Object.entries(thumbSizes)) {
          update({ size });
          expect(drawn(), size).toEqual([length, length, length + 4]);
        }
        update({ size: 30 });
        expect(drawn(), "a number").toEqual([30, 30, 34]);
        update({ size: "2rem" });
        expect(drawn(), "a length").toEqual([32, 32, 36]);
      },
    },
    {
      ...holds,
      id: `${component}.look.thin`,
      says: "look thin draws a thin track with the thumb standing out as far over it as under it, and number sizes stay the diameter of the thumb",
      about: "prop look",
      fixture: slider({ value: 0, look: "thin" }),
      assert: ({ at, update }) => {
        const drawn = () => {
          const track = at(overlayPart).getBoundingClientRect();
          const thumb = at(thumbPart).getBoundingClientRect();
          expect(track.top - thumb.top, "over and under").toBeCloseTo(
            thumb.bottom - track.bottom,
            1,
          );
          return [track.height, thumb.height, thumb.width];
        };
        expect(drawn(), "none").toEqual([8, 18, 18]);
        for (const [size, [track, thumb]] of Object.entries(thinSizes)) {
          update({ size });
          expect(drawn(), size).toEqual([track, thumb, thumb]);
        }
        update({ size: 36 });
        expect(drawn(), "a number").toEqual([16, 36, 36]);
      },
    },
    {
      ...holds,
      id: `${component}.look.thin-ends`,
      says: "with look thin the thumb reaches both ends of the track and goes past neither",
      about: "prop look",
      fixture: slider({ value: 0, look: "thin" }),
      assert: ({ root, at, update }) => {
        const outer = root.parentElement?.getBoundingClientRect();
        const track = at(overlayPart).getBoundingClientRect();
        expect([track.left, track.right], "the track").toEqual([outer?.left, outer?.right]);
        expect(at(thumbPart).getBoundingClientRect().left, "at 0").toBeCloseTo(track.left, 1);
        update({ value: max });
        expect(at(thumbPart).getBoundingClientRect().right, "at the end").toBeCloseTo(
          track.right,
          1,
        );
      },
    },
    {
      ...holds,
      id: `${component}.look.thin-press-area`,
      says: "with look thin too, two of the smallest sliders on one another each take a press 11px over and under their middle",
      about: "prop look",
      fixture: slider({
        value: 0,
        look: "thin",
        size: "xs",
        style: { "margin-block-start": "2rem" },
      }),
      assert: ({ root }) => expectReached(root),
    },
    {
      ...holds,
      id: `${component}.look.thin-seen`,
      says: "with look thin the edge of the thumb has a contrast of 3 to 1 or more with what is next to it, over every colour",
      about: "prop look",
      fixture: slider({ value: 0, look: "thin" }),
      assert: ({ at }) => expectSeenOverEveryColour(at(thumbPart)),
    },
    {
      ...holds,
      id: `${component}.look.thin-unstyled`,
      says: "with look thin too, unstyled leaves nothing of the look on the thumb but the colour that value gives",
      about: "prop look",
      fixture: slider({ value: 0, look: "thin", unstyled: true }),
      assert: ({ at }) => {
        const thumb = at(thumbPart);
        expect(
          [thumb.style.backgroundColor, computed(thumb, "border-top-width")],
          "the white and the ring",
        ).toEqual([component === "HueSlider" ? "rgb(255, 0, 0)" : "", "0px"]);
      },
    },
    {
      ...holds,
      id: `${component}.size.variable`,
      says: "--cp-thumb-size sets the diameter of the thumb",
      about: "variable --cp-thumb-size",
      fixture: slider({ value: 0, style: { "--cp-thumb-size": "28px" } }),
      assert: ({ at }) => {
        expect(computed(at(thumbPart), "width")).toBe("28px");
      },
    },
    {
      ...holds,
      id: `${component}.layout.ends`,
      says: "the thumb stays inside the track, and the track inside its container, at both ends",
      about: "part sliderOverlay",
      fixture: slider({ value: 0 }),
      assert: ({ root, at, update }) => {
        const outer = root.parentElement?.getBoundingClientRect();
        const track = at(overlayPart).getBoundingClientRect();
        expect([track.left, track.right], "the track").toEqual([outer?.left, outer?.right]);
        expect(at(thumbPart).getBoundingClientRect().left, "at 0").toBeCloseTo(track.left + 2, 1);
        update({ value: max });
        expect(at(thumbPart).getBoundingClientRect().right, "at the end").toBeCloseTo(
          track.right - 2,
          1,
        );
      },
    },
    {
      ...holds,
      id: `${component}.layout.press-area`,
      says: "a press 11px over or under the middle of the smallest track reaches the slider, also beside another one of its size",
      about: "part root",
      fixture: slider({ value: 0, size: "xs", style: { "margin-block-start": "2rem" } }),
      assert: ({ root }) => expectReached(root),
    },
    {
      ...holds,
      id: `${component}.direction.kept`,
      says: "from right to left the track, the thumb, the pointer and the keys stay as they are, and ms goes to the right",
      about: "part thumb",
      fixture: slider({ value: 0, ms: 40 }),
      assert: async ({ root, at, container }) => {
        container.dir = "rtl";
        expect(computed(root, "margin-right"), "ms").toBe("40px");
        heard.length = 0;
        expect(shareOf({ root, at }), "the thumb").toBeCloseTo(0, 2);
        await pressAt(root, 0.25);
        keyOn(root, "ArrowRight");
        expect(heard[1], "the pointer").toBe(`change ${aQuarter}`);
        expect(heard.at(-1), "the key").toBe(`end ${max / 20}`);
      },
    },
    {
      ...holds,
      id: `${component}.thumb.seen`,
      says: "the edge of the thumb has a contrast of 3 to 1 or more with what is next to it, over every colour",
      about: "part thumb",
      fixture: slider({ value: 0 }),
      assert: ({ at }) => expectSeenOverEveryColour(at(thumbPart)),
    },
    {
      ...holds,
      id: `${component}.ring.keyboard`,
      says: "the thumb shows the focus ring when the keyboard brings the focus",
      about: "part thumb",
      fixture: slider({ value: 0 }),
      assert: ({ root, at }) => {
        const ring = () => getComputedStyle(at(thumbPart), "::after").outlineStyle;
        expect(ring(), "without the focus").toBe("none");
        root.focus({ focusVisible: true } as FocusOptions);
        expect(ring(), "with it").toBe(root.matches(":focus-visible") ? "solid" : "none");
        root.blur();
      },
    },
    {
      ...holds,
      id: `${component}.ring.theme`,
      says: "a theme's focusRing of always shows the ring at every focus, and never shows none",
      about: "part thumb",
      fixture: { ...slider({ value: 0 }), provider: { props: { theme: { focusRing: "always" } } } },
      assert: ({ root, at, beside }) => {
        const ringOf = (thumb: Element) => getComputedStyle(thumb, "::after").outlineStyle;
        root.focus({ focusVisible: false } as FocusOptions);
        expect(ringOf(at(thumbPart)), "always").toBe("solid");
        const { unmount } = beside({
          ...slider({ value: 0, "data-beside": "" }),
          provider: { props: { theme: { focusRing: "never" } } },
        });
        const other = document.querySelector<HTMLElement>("[data-beside]");
        other?.focus({ focusVisible: true } as FocusOptions);
        expect(other?.lastElementChild && ringOf(other.lastElementChild), "never").toBe("none");
        unmount();
      },
    },
    {
      ...holds,
      id: `${component}.accessibility.named`,
      says: "axe finds nothing in a named slider",
      about: "every part",
      fixture: slider({ value: halfway }),
      assert: async ({ axe }) => {
        expect(await axe()).toEqual([]);
      },
    },
  ];
}
