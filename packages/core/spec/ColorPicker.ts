import { expect } from "vite-plus/test";
import { computed, fixture, unbuilt } from "#/spec/fixtures.ts";
import type {
  FunctionEntry,
  FunctionSpec,
  Props,
  PropsOf,
  Reference,
  Rendered,
} from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";
import { keyOn, pressPlace } from "#/spec/slider-gestures.ts";
import { rootPromises } from "#/spec/system-props.ts";
import { expectSeenOverEveryColour } from "#/spec/thumb-contrast.ts";

const reference = {
  props: [
    "alphaLabel",
    "defaultValue",
    "focusable",
    "format",
    "fullWidth",
    "hiddenInputProps",
    "hueLabel",
    "name",
    "onChange",
    "onChangeEnd",
    "onColorSwatchClick",
    "radius",
    "saturationLabel",
    "size",
    "swatches",
    "swatchesPerRow",
    "value",
    "withPicker",
  ],
  parts: [
    "root",
    "preview",
    "body",
    "sliders",
    "slider",
    "sliderOverlay",
    "thumb",
    "saturation",
    "saturationOverlay",
    "swatches",
    "swatch",
  ],
  variables: [
    "--cp-body-spacing",
    "--cp-preview-size",
    "--cp-radius",
    "--cp-saturation-height",
    "--cp-swatch-size",
    "--cp-thumb-size",
    "--cp-width",
  ],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

type Entry = FunctionEntry<typeof reference>;

const { renderRoot: _renderRoot, ...sharedStatuses } = layoutStatuses;
const holds = { status: "holds" } as const;

const labels = { saturationLabel: "Shade", hueLabel: "Hue", alphaLabel: "Opacity" };
const labelled = [
  ["saturationLabel", "the area"],
  ["hueLabel", "the slider of the hue"],
  ["alphaLabel", "the slider of the opacity"],
] as const;
const picker = (props: PropsOf<"ColorPicker"> = {}) =>
  fixture("ColorPicker", { ...labels, ...props });
const withEveryPart = (props: Props) =>
  unbuilt("ColorPicker", { ...labels, format: "hexa", swatches: ["#ff0000"], ...props });

const heard: string[] = [];
const hears = {
  onChange: (value: string) => void heard.push(`change ${value}`),
  onChangeEnd: (value: string) => void heard.push(`end ${value}`),
  onColorSwatchClick: (value: string) => void heard.push(`swatch ${value}`),
};

const part = (name: string) => ({ part: name });
const settled = () => new Promise((resolve) => setTimeout(resolve));
const areaOf = ({ at }: Pick<Rendered, "at">) => at(part("saturation"));
const slidersOf = ({ all }: Pick<Rendered, "all">) => all(part("slider"));
const textOf = (rendered: Pick<Rendered, "at">) => areaOf(rendered).getAttribute("aria-valuetext");

function nth(elements: readonly Element[], at: number): HTMLElement {
  const element = elements[at];
  if (!(element instanceof HTMLElement)) throw new Error(`There is no element ${at}.`);
  return element;
}

async function press(element: Element, key: string) {
  const isTaken = keyOn(element, key);
  await settled();
  return isTaken;
}

const inArea = async (area: Element, x: number, y: number, button = 0) => {
  const { left, top, width, height } = area.getBoundingClientRect();
  await pressPlace(area, { clientX: left + width * x, clientY: top + height * y, button });
};

const formats = [
  ["hex", "#ff0000"],
  ["hexa", "#ff0000ff"],
  ["rgb", "rgb(255, 0, 0)"],
  ["rgba", "rgba(255, 0, 0, 1)"],
  ["hsl", "hsl(0, 100%, 50%)"],
  ["hsla", "hsla(0, 100%, 50%, 1)"],
] as const;

const formatEntries: readonly Entry[] = formats.map(([format, written]) => ({
  ...holds,
  id: `ColorPicker.format.${format}`,
  says: `format="${format}" writes the colour as ${written}`,
  about: "prop format",
  fixture: picker({ defaultValue: "#fe0000", format, ...hears }),
  assert: async (rendered) => {
    heard.length = 0;
    await press(areaOf(rendered), "ArrowUp");
    expect(heard).toEqual([`change ${written}`, `end ${written}`]);
    expect(slidersOf(rendered)).toHaveLength(format.endsWith("a") ? 2 : 1);
    expect(rendered.all(part("preview"))).toHaveLength(format.endsWith("a") ? 1 : 0);
  },
}));

const sizes = [
  ["xs", 180, 100],
  ["sm", 200, 110],
  ["md", 240, 120],
  ["lg", 280, 140],
  ["xl", 320, 160],
] as const;

const sizeEntries: readonly Entry[] = sizes.map(([size, width, height]) => ({
  ...holds,
  id: `ColorPicker.size.${size}`,
  says: `size="${size}" is ${width}px wide, with an area ${height}px high`,
  about: "prop size",
  fixture: picker({ size }),
  assert: (rendered) => {
    expect([computed(rendered.root, "width"), computed(areaOf(rendered), "height")]).toEqual([
      `${width}px`,
      `${height}px`,
    ]);
  },
}));

const valueEntries: readonly Entry[] = [
  {
    ...holds,
    id: "ColorPicker.value.start",
    says: "the picker starts at defaultValue, else at white",
    about: "prop defaultValue",
    fixture: picker({ defaultValue: "#00ff00" }),
    assert: (rendered) => {
      expect(textOf(rendered)).toBe("rgba(0, 255, 0, 1)");
      const beside = rendered.beside(picker());
      const area = document.querySelectorAll('[aria-label="Shade"]')[1];
      expect(area?.getAttribute("aria-valuetext"), "none").toBe("rgba(255, 255, 255, 1)");
      beside.unmount();
    },
  },
  {
    ...holds,
    id: "ColorPicker.value.follows",
    says: "the area, the slider and the form follow value, and a text that is no colour changes nothing",
    about: "prop value",
    fixture: picker({ value: "#00ff00", name: "ink" }),
    assert: (rendered) => {
      const hue = () => nth(slidersOf(rendered), 0).getAttribute("aria-valuenow");
      expect([textOf(rendered), hue()]).toEqual(["rgba(0, 255, 0, 1)", "120"]);
      rendered.update({ value: "rgb(0, 0, 255)" });
      expect([textOf(rendered), hue()]).toEqual(["rgba(0, 0, 255, 1)", "240"]);
      const input = rendered.root.querySelector<HTMLInputElement>('input[type="hidden"]');
      expect([input?.name, input?.value]).toEqual(["ink", "rgb(0, 0, 255)"]);
      rendered.update({ value: "#00" });
      expect([textOf(rendered), hue()], "no colour").toEqual(["rgba(0, 0, 255, 1)", "240"]);
    },
  },
  {
    ...holds,
    id: "ColorPicker.value.hue-kept",
    says: "the hue stays when the colour becomes black or grey",
    about: "prop onChange",
    fixture: picker({ defaultValue: "#0000ff" }),
    assert: async (rendered) => {
      await press(areaOf(rendered), "Home");
      expect(textOf(rendered), "white").toBe("rgba(255, 255, 255, 1)");
      expect(nth(slidersOf(rendered), 0).getAttribute("aria-valuenow")).toBe("240");
      await press(areaOf(rendered), "End");
      expect(textOf(rendered), "blue again").toBe("rgba(0, 0, 255, 1)");
    },
  },
  {
    ...holds,
    id: "ColorPicker.value.hue-kept-rewritten",
    says: "the hue stays in an app that writes the same colour in another way",
    about: "prop value",
    fixture: picker({ value: "#0000FF", ...hears }),
    assert: async (rendered) => {
      const pressAndTake = async (element: Element, key: string) => {
        heard.length = 0;
        await press(element, key);
        rendered.update({ value: heard[0]?.replace("change ", "").toUpperCase() });
      };
      const slider = nth(slidersOf(rendered), 0);
      await pressAndTake(areaOf(rendered), "Home");
      expect([textOf(rendered), slider.getAttribute("aria-valuenow")]).toEqual([
        "rgba(255, 255, 255, 1)",
        "240",
      ]);
      await pressAndTake(slider, "Home");
      expect(slider.getAttribute("aria-valuenow"), "white").toBe("0");
      await pressAndTake(slider, "End");
      await pressAndTake(areaOf(rendered), "End");
      expect(slider.getAttribute("aria-valuenow"), "red").toBe("360");
    },
  },
  {
    ...holds,
    id: "ColorPicker.format.opacity-left-out",
    says: "a change in a format without an opacity gives an opaque colour",
    about: "prop format",
    fixture: picker({ defaultValue: "#ff000080", swatches: ["#ff0000"] }),
    assert: async (rendered) => {
      const ticks = () => rendered.at(part("swatch")).querySelectorAll("svg").length;
      expect(ticks(), "before").toBe(0);
      await press(areaOf(rendered), "End");
      expect([textOf(rendered), ticks()]).toEqual(["rgba(255, 0, 0, 1)", 1]);
    },
  },
  {
    ...holds,
    id: "ColorPicker.value.hue-of-grey",
    says: "the hue slider moves on a picker that starts grey, and the area then goes to that hue",
    about: "part slider",
    fixture: picker({ defaultValue: "#808080" }),
    assert: async (rendered) => {
      const slider = nth(slidersOf(rendered), 0);
      await press(slider, "End");
      expect(slider.getAttribute("aria-valuenow"), "on grey").toBe("360");
      await press(slider, "ArrowLeft");
      expect(slider.getAttribute("aria-valuenow"), "back").toBe("342");
      await press(areaOf(rendered), "End");
      expect(slider.getAttribute("aria-valuenow"), "with a saturation").toBe("342");
    },
  },
  {
    ...holds,
    id: "ColorPicker.value.hue-kept-hsl",
    says: "the hue stays in an app that keeps an hsl() text made from the hex text it is told",
    about: "prop value",
    fixture: picker({ value: "hsl(240, 100%, 50%)" }),
    assert: async (rendered) => {
      const slider = nth(slidersOf(rendered), 0);
      await press(areaOf(rendered), "Home");
      rendered.update({ value: "hsl(0, 0%, 100%)" });
      expect(slider.getAttribute("aria-valuenow"), "white").toBe("240");
      await press(slider, "Home");
      expect(slider.getAttribute("aria-valuenow"), "its hue moves").toBe("0");
    },
  },
  {
    ...holds,
    id: "ColorPicker.value.hue-kept-late",
    says: "the hue stays in an app that answers two changes late, one after the other",
    about: "prop value",
    fixture: picker({ value: "#0000ff" }),
    assert: async (rendered) => {
      const slider = nth(slidersOf(rendered), 0);
      await press(areaOf(rendered), "ArrowDown");
      await press(areaOf(rendered), "Home");
      rendered.update({ value: "#0000f2" });
      rendered.update({ value: "#ffffff" });
      expect(slider.getAttribute("aria-valuenow")).toBe("240");
    },
  },
  {
    ...holds,
    id: "ColorPicker.value.hue-refused",
    says: "a hue the app does not take is undone, also on a grey",
    about: "prop value",
    fixture: picker({ value: "hsl(240, 0%, 50%)", format: "hsl", ...hears }),
    assert: async (rendered) => {
      const slider = nth(slidersOf(rendered), 0);
      await press(slider, "Home");
      expect(slider.getAttribute("aria-valuenow"), "refused").toBe("240");
      heard.length = 0;
      await press(areaOf(rendered), "End");
      expect(heard[0]).toBe("change hsl(240, 100%, 25%)");
    },
  },
  {
    ...holds,
    id: "ColorPicker.value.hue-stated",
    says: "the hue an hsl() grey states is shown, also in place of another grey",
    about: "prop value",
    fixture: picker({ value: "hsl(240, 0%, 50%)", format: "hsl" }),
    assert: (rendered) => {
      const hue = () => nth(slidersOf(rendered), 0).getAttribute("aria-valuenow");
      expect(hue()).toBe("240");
      rendered.update({ value: "hsl(120, 0%, 50%)" });
      expect(hue(), "another").toBe("120");
    },
  },
  {
    ...holds,
    id: "ColorPicker.value.hue-forgotten",
    says: "a colour the app sets later takes the place of the hue the user chose",
    about: "prop value",
    fixture: picker({ value: "#0000ff", ...hears }),
    assert: async (rendered) => {
      const hue = () => nth(slidersOf(rendered), 0).getAttribute("aria-valuenow");
      await press(areaOf(rendered), "Home");
      rendered.update({ value: "#ffffff" });
      expect(hue(), "taken").toBe("240");
      rendered.update({ value: "#ff0000" });
      rendered.update({ value: "#FFFFFF" });
      expect(hue(), "another white").toBe("0");
    },
  },
  {
    ...holds,
    id: "ColorPicker.value.refused",
    says: "a colour the app does not take is undone",
    about: "prop value",
    fixture: picker({ value: "#ff0000", ...hears }),
    assert: async (rendered) => {
      heard.length = 0;
      await press(areaOf(rendered), "Home");
      expect(heard).toEqual(["change #ffffff", "end #ffffff"]);
      expect(textOf(rendered)).toBe("rgba(255, 0, 0, 1)");
    },
  },
  {
    ...holds,
    id: "ColorPicker.format.rewritten",
    says: "a change of format writes the colour again",
    about: "prop format",
    fixture: picker({ defaultValue: "#ff0000", ...hears }),
    assert: async ({ update }) => {
      heard.length = 0;
      update({ format: "rgb" });
      await settled();
      expect(heard).toEqual(["change rgb(255, 0, 0)"]);
    },
  },
  {
    ...holds,
    id: "ColorPicker.format.hue-kept",
    says: "the hue stays when a white is written again in a format without an opacity",
    about: "prop format",
    fixture: picker({ defaultValue: "#0000ff80", format: "hexa" }),
    assert: async (rendered) => {
      await press(areaOf(rendered), "Home");
      rendered.update({ format: "hex" });
      await settled();
      await press(areaOf(rendered), "End");
      expect(textOf(rendered)).toBe("rgba(0, 0, 255, 1)");
    },
  },
];

const areaEntries: readonly Entry[] = [
  {
    ...holds,
    id: "ColorPicker.area.keys",
    says: "in the area Right and Left move the saturation by 5, Up and Down the brightness, and Home and End go to either side",
    about: "part saturation",
    fixture: picker({ defaultValue: "hsl(0, 100%, 25%)", format: "hsl" }),
    assert: async (rendered) => {
      const seen: (string | null)[] = [];
      for (const key of ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"]) {
        expect(await press(areaOf(rendered), key), key).toBe(true);
        seen.push(textOf(rendered));
      }
      expect(seen).toEqual([
        "rgba(128, 6, 6, 1)",
        "rgba(128, 0, 0, 1)",
        "rgba(140, 0, 0, 1)",
        "rgba(128, 0, 0, 1)",
        "rgba(128, 128, 128, 1)",
        "rgba(128, 0, 0, 1)",
      ]);
      expect(await press(areaOf(rendered), "Tab"), "another key").toBe(false);
    },
  },
  {
    ...holds,
    id: "ColorPicker.area.drag",
    says: "a press in the area gives the colour under the pointer, and ends once",
    about: "prop onChangeEnd",
    fixture: picker({ defaultValue: "#ff0000", ...hears }),
    assert: async (rendered) => {
      heard.length = 0;
      await inArea(areaOf(rendered), 0.5, 0);
      expect([heard[0], heard.at(-1)]).toEqual(["change #ff8080", "end #ff8080"]);
      expect(heard.filter((call) => call.startsWith("end"))).toHaveLength(1);
      heard.length = 0;
      await inArea(areaOf(rendered), 0.2, 0.2, 2);
      expect(heard, "another button").toEqual([]);
    },
  },
  {
    ...holds,
    id: "ColorPicker.sliders.keys",
    says: "the sliders change the hue and the opacity",
    about: "part slider",
    fixture: picker({ defaultValue: "#ff0000", format: "hexa", ...hears }),
    assert: async (rendered) => {
      heard.length = 0;
      await press(nth(slidersOf(rendered), 0), "ArrowRight");
      await press(nth(slidersOf(rendered), 1), "Home");
      expect(heard).toEqual([
        "change #ff4d00ff",
        "end #ff4d00ff",
        "change #ff4d0000",
        "end #ff4d0000",
      ]);
    },
  },
  ...labelled.map(([prop, named], at): Entry => ({
    ...holds,
    id: `ColorPicker.labels.${prop}`,
    says: `${prop} names ${named}`,
    about: `prop ${prop}`,
    fixture: picker({ format: "hexa", [prop]: "Named" }),
    assert: (rendered) => {
      expect(
        [areaOf(rendered), ...slidersOf(rendered)].map((one) => one.getAttribute("aria-label")),
      ).toEqual(Object.values(labels).with(at, "Named"));
    },
  })),
  {
    ...holds,
    id: "ColorPicker.focusable.none",
    says: "focusable={false} takes every part out of the tab order",
    about: "prop focusable",
    fixture: picker({ format: "hexa", swatches: ["#ff0000"] }),
    assert: (rendered) => {
      const stops = () =>
        [areaOf(rendered), ...slidersOf(rendered), rendered.at(part("swatch"))].map(
          (one) => one instanceof HTMLElement && one.tabIndex,
        );
      expect(stops(), "true").toEqual([0, 0, 0, 0]);
      rendered.update({ focusable: false });
      expect(stops(), "false").toEqual([-1, -1, -1, -1]);
    },
  },
];

const swatches = ["#ff0000", "#00ff00", "#0000ff"];

const swatchEntries: readonly Entry[] = [
  {
    ...holds,
    id: "ColorPicker.swatches.press",
    says: "a press of a swatch gives its text to onChange and the colour in format to the rest",
    about: "prop onColorSwatchClick",
    fixture: picker({ format: "rgb", swatches, ...hears }),
    assert: async (rendered) => {
      heard.length = 0;
      nth(rendered.all(part("swatch")), 1).click();
      await settled();
      expect(heard).toEqual(["change #00ff00", "swatch rgb(0, 255, 0)", "end rgb(0, 255, 0)"]);
      expect(textOf(rendered)).toBe("rgba(0, 255, 0, 1)");
    },
  },
  {
    ...holds,
    id: "ColorPicker.swatches.chosen",
    says: "the swatch of the colour has a tick and a ring around it, however the colour is written",
    about: "prop swatches",
    fixture: picker({ value: "rgb(0, 255, 0)", swatches }),
    assert: ({ all, update }) => {
      const ticked = () => all(part("swatch")).map((one) => one.querySelector("svg") !== null);
      const ringed = () =>
        all(part("swatch")).map((one) => {
          const { content, top } = getComputedStyle(one, "::before");
          return content === "none" ? undefined : Number.parseFloat(top) / one.offsetWidth;
        });
      expect(ticked()).toEqual([false, true, false]);
      expect(ringed(), "the ring starts outside the swatch").toEqual([
        undefined,
        expect.closeTo(-0.15),
        undefined,
      ]);
      expect(all(part("swatch")).map((one) => one.getAttribute("aria-label"))).toEqual(swatches);
      update({ value: "#123456" });
      expect(ticked(), "none").toEqual([false, false, false]);
      expect(ringed(), "no ring").toEqual([undefined, undefined, undefined]);
    },
  },
  {
    ...holds,
    id: "ColorPicker.swatches.per-row",
    says: "swatchesPerRow gives how many swatches a row holds, 10 unless given",
    about: "prop swatchesPerRow",
    fixture: picker({
      swatches: Array.from({ length: 12 }, (_, at) => `hsl(${at * 30}, 100%, 50%)`),
    }),
    assert: ({ all, update }) => {
      const firstRow = () => {
        const tops = all(part("swatch")).map((one) => one.getBoundingClientRect().top);
        return tops.filter((top) => top === tops[0]).length;
      };
      expect(firstRow(), "none").toBe(10);
      update({ swatchesPerRow: 5 });
      expect(firstRow(), "5").toBe(5);
    },
  },
  {
    ...holds,
    id: "ColorPicker.swatches.only",
    says: "withPicker={false} leaves only the swatches",
    about: "prop withPicker",
    fixture: picker({ withPicker: false, swatches }),
    assert: ({ all, at }) => {
      expect([all(part("saturation")).length, all(part("body")).length]).toEqual([0, 0]);
      expect(computed(at(part("swatches")), "margin-top")).toBe("0px");
    },
  },
];

const lookEntries: readonly Entry[] = [
  {
    ...holds,
    id: "ColorPicker.full-width.parent",
    says: "fullWidth takes the width of the parent",
    about: "prop fullWidth",
    fixture: picker({ fullWidth: true }),
    assert: ({ root }) => {
      const parent = root.parentElement;
      expect(root.getBoundingClientRect().width).toBe(parent?.clientWidth);
    },
  },
  {
    ...holds,
    id: "ColorPicker.radius.every-part",
    says: "radius rounds the area, the tracks, the preview and the swatches",
    about: "prop radius",
    fixture: picker({ format: "hexa", swatches: ["#ff0000"], radius: 3 }),
    assert: ({ at }) => {
      const parts = ["saturationOverlay", "sliderOverlay", "preview", "swatch"];
      expect(parts.map((name) => computed(at(part(name)), "border-top-left-radius"))).toEqual(
        parts.map(() => "3px"),
      );
    },
  },
  ...(
    [
      ["--cp-width", "root", "width"],
      ["--cp-saturation-height", "saturation", "height"],
      ["--cp-thumb-size", "thumb", "width"],
      ["--cp-preview-size", "preview", "width"],
      ["--cp-radius", "saturationOverlay", "border-top-left-radius"],
    ] as const
  ).map(([variable, name, property]): Entry => ({
    ...holds,
    id: `ColorPicker.variable.${variable.slice(5)}`,
    says: `${variable} sets the ${property} of ${name}`,
    about: `variable ${variable}`,
    fixture: picker({ format: "hexa", style: { [variable]: "31px" } }),
    assert: ({ at }) => {
      expect(computed(at(part(name)), property)).toBe("31px");
    },
  })),
  {
    ...holds,
    id: "ColorPicker.variable.body-spacing",
    says: "--cp-body-spacing sets twice the space above the sliders",
    about: "variable --cp-body-spacing",
    fixture: picker({ style: { "--cp-body-spacing": "30px" } }),
    assert: ({ at }) => {
      expect(computed(at(part("body")), "padding-top")).toBe("15px");
    },
  },
  {
    ...holds,
    id: "ColorPicker.variable.swatch-size",
    says: "--cp-swatch-size sets the width of a swatch and the space beside it",
    about: "variable --cp-swatch-size",
    fixture: picker({ swatches, style: { "--cp-swatch-size": "34px" } }),
    assert: ({ at }) => {
      expect(computed(at(part("swatch")), "width")).toBe("30px");
    },
  },
  {
    ...holds,
    id: "ColorPicker.hidden-input.name",
    says: "a form gets the colour under name",
    about: "prop name",
    fixture: picker({ name: "ink", defaultValue: "#ff0000" }),
    assert: ({ root }) => {
      const input = root.querySelector<HTMLInputElement>('input[type="hidden"]');
      expect([input?.name, input?.value]).toEqual(["ink", "#ff0000"]);
    },
  },
  {
    ...holds,
    id: "ColorPicker.hidden-input.props",
    says: "hiddenInputProps go on the hidden input, over what the component gives it, and there is none without a name",
    about: "prop hiddenInputProps",
    fixture: picker({ name: "ink", hiddenInputProps: { disabled: true } }),
    assert: ({ root, update }) => {
      const input = () => root.querySelector<HTMLInputElement>('input[type="hidden"]');
      expect([input()?.name, input()?.disabled]).toEqual(["ink", true]);
      update({ name: undefined });
      expect(input(), "no name").toBeNull();
    },
  },
  {
    ...holds,
    id: "ColorPicker.thumb.seen",
    says: "the edge of the thumb has a contrast of 3 to 1 or more with what is next to it, over every colour",
    about: "part thumb",
    fixture: picker({ format: "hexa" }),
    assert: ({ at }) => expectSeenOverEveryColour(at(part("thumb"))),
  },
  {
    ...holds,
    id: "ColorPicker.accessibility.named",
    says: "axe finds nothing, with every part and with the swatches alone",
    about: "every part",
    fixture: picker({ format: "hexa", swatches, value: "#00ff00" }),
    assert: async ({ update, axe }) => {
      expect(await axe(), "every part").toEqual([]);
      update({ withPicker: false });
      expect(await axe(), "the swatches").toEqual([]);
    },
  },
];

export const colorPickerSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "ColorPicker",
      reference,
      fixture: withEveryPart,
      statuses: { ...sharedStatuses, "static classes": "holds" },
    }),
    ...rootPromises<typeof reference>("ColorPicker", withEveryPart),
    ...formatEntries,
    ...sizeEntries,
    ...valueEntries,
    ...areaEntries,
    ...swatchEntries,
    ...lookEntries,
  ],
};
