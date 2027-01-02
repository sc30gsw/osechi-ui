import { expect } from "vite-plus/test";
import { soon } from "#/spec/combobox-reference.ts";
import { entriesOverInputBase, fieldEntries } from "#/spec/field-members.ts";
import { computed, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionEntry, FunctionSpec, Props, Reference, Rendered } from "#/spec/format.ts";
import { keyOn } from "#/spec/slider-gestures.ts";

const pickerParts = [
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
] as const;

const reference = {
  props: [
    "alphaLabel",
    "closeOnColorSwatchClick",
    "defaultValue",
    "disallowInput",
    "eyeDropperButtonProps",
    "eyeDropperIcon",
    "fixOnBlur",
    "format",
    "fullWidth",
    "hueLabel",
    "inputContainer",
    "leftSection",
    "onChange",
    "onChangeEnd",
    "popoverProps",
    "readOnly",
    "rightSection",
    "saturationLabel",
    "size",
    "swatches",
    "swatchesPerRow",
    "value",
    "withEyeDropper",
    "withPicker",
    "withPreview",
    "label",
    "error",
    "success",
    "required",
    "inputWrapperOrder",
  ],
  parts: ["dropdown", "colorPreview", "eyeDropperButton", "eyeDropperIcon", ...pickerParts],
  variables: [
    "--ci-button-size",
    "--ci-eye-dropper-icon-size",
    "--ci-preview-size",
    "--input-height",
  ],
  exports: [],
} as const satisfies Reference;

type Entry = FunctionEntry<typeof reference>;

const holds = (entry: Omit<Entry, "status">): Entry => ({ ...entry, status: "holds" });

const labels = { saturationLabel: "Shade", hueLabel: "Hue", alphaLabel: "Opacity" };
const labelled = [
  ["saturationLabel", "the area"],
  ["hueLabel", "the slider of the hue"],
  ["alphaLabel", "the slider of the opacity"],
] as const;
const ink = (props: Props = {}) =>
  unbuilt("ColorInput", {
    "aria-label": "Ink",
    ...labels,
    ...props,
    popoverProps: { withinPortal: false, ...Object(props["popoverProps"]) },
  });

const heard: string[] = [];
const hears = {
  onChange: (value: string) => void heard.push(`change ${value}`),
  onChangeEnd: (value: string) => void heard.push(`end ${value}`),
};

const fieldOf = ({ at }: Pick<Rendered, "at">) => at({ part: "input" }) as HTMLInputElement;
const count = ({ all }: Pick<Rendered, "all">, part: string) => all({ part }).length;
const dropdownIn = ({ all }: Pick<Rendered, "all">) =>
  all({ part: "dropdown" }).find(
    (dropdown) => dropdown.matches(":popover-open") && dropdown.checkVisibility(),
  );

const shows = (rendered: Pick<Rendered, "all">, expected = true) =>
  soon(() => expect(dropdownIn(rendered) !== undefined, "the dropdown").toBe(expected));

async function opened(rendered: Pick<Rendered, "all" | "at">) {
  fieldOf(rendered).focus();
  await shows(rendered);
}

function types(rendered: Pick<Rendered, "at">, text: string) {
  const field = fieldOf(rendered);
  field.focus();
  field.value = text;
  field.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText" }));
}

const slidersOf = (rendered: Pick<Rendered, "all" | "at">) => [
  rendered.at({ part: "saturation" }),
  ...rendered.all({ part: "slider" }),
];

const presses = (rendered: Pick<Rendered, "all">, at: number) =>
  rendered.all({ part: "swatch" })[at]?.click();

const reads = (rendered: Pick<Rendered, "at">, text: string) =>
  soon(() => expect(fieldOf(rendered).value, "the field").toBe(text));

const valueEntries: readonly Entry[] = [
  holds({
    id: "ColorInput.value.held",
    says: "the field and its preview show value, and a colour the app does not take is undone",
    about: "prop value",
    fixture: ink({ value: "#ff0000", name: "ink", ...hears }),
    assert: async (rendered) => {
      heard.length = 0;
      expect([fieldOf(rendered).name, fieldOf(rendered).value]).toEqual(["ink", "#ff0000"]);
      types(rendered, "#00ff00");
      expect(heard, "told").toEqual(["change #00ff00", "end #00ff00"]);
      await reads(rendered, "#ff0000");
      rendered.update({ value: "#0000ff" });
      await reads(rendered, "#0000ff");
    },
  }),
  holds({
    id: "ColorInput.value.default",
    says: "the field starts at defaultValue, else empty",
    about: "prop defaultValue",
    fixture: ink({ defaultValue: "#ff0000" }),
    assert: (rendered) => {
      expect(fieldOf(rendered).value).toBe("#ff0000");
      const beside = rendered.beside(ink());
      const fields = rendered.container.querySelectorAll<HTMLInputElement>('[aria-label="Ink"]');
      expect(fields[1]?.value, "none").toBe("");
      beside.unmount();
    },
  }),
  holds({
    id: "ColorInput.value.told-of-a-text",
    says: "onChange hears each text that is typed, a colour or not",
    about: "prop onChange",
    fixture: ink({ onChange: hears.onChange }),
    assert: (rendered) => {
      heard.length = 0;
      types(rendered, "#00");
      types(rendered, "#00f");
      expect(heard).toEqual(["change #00", "change #00f"]);
    },
  }),
  holds({
    id: "ColorInput.value.typed",
    says: "onChange hears each text that is typed, and onChangeEnd the colour in format once it is one",
    about: "prop onChangeEnd",
    fixture: ink({ format: "rgb", ...hears }),
    assert: (rendered) => {
      heard.length = 0;
      types(rendered, "#00f");
      types(rendered, "#00ff");
      types(rendered, "#00ff0");
      expect(heard).toEqual([
        "change #00f",
        "end rgb(0, 0, 255)",
        "change #00ff",
        "end rgb(0, 0, 255)",
        "change #00ff0",
      ]);
    },
  }),
  holds({
    id: "ColorInput.value.fixed",
    says: "a text that is no colour gives way to the last colour when the user leaves, and an empty one stays",
    about: "prop fixOnBlur",
    fixture: ink({ defaultValue: "#ff0000" }),
    assert: async (rendered) => {
      types(rendered, "#00ff00");
      await soon(() =>
        expect(
          computed(rendered.at({ of: "ColorSwatch", part: "colorOverlay" }), "background-color"),
        ).toBe("rgb(0, 255, 0)"),
      );
      types(rendered, "#00ff0");
      await new Promise((resolve) => setTimeout(resolve));
      fieldOf(rendered).blur();
      await reads(rendered, "#00ff00");
      types(rendered, "");
      fieldOf(rendered).blur();
      await reads(rendered, "");
      types(rendered, "nothing");
      await new Promise((resolve) => setTimeout(resolve));
      fieldOf(rendered).blur();
      await reads(rendered, "");
    },
  }),
  holds({
    id: "ColorInput.value.left",
    says: "fixOnBlur={false} leaves any text in the field",
    about: "prop fixOnBlur",
    fixture: ink({ fixOnBlur: false, ...hears }),
    assert: (rendered) => {
      types(rendered, "nothing");
      heard.length = 0;
      fieldOf(rendered).blur();
      expect([fieldOf(rendered).value, ...heard]).toEqual(["nothing"]);
    },
  }),
  holds({
    id: "ColorInput.format.rewritten",
    says: "a change of format writes the colour again, once, and leaves an empty field empty, with the dropdown open too",
    about: "prop format",
    fixture: ink({ defaultValue: "#ff0000", ...hears }),
    assert: async (rendered) => {
      await opened(rendered);
      heard.length = 0;
      rendered.update({ format: "rgb" });
      await reads(rendered, "rgb(255, 0, 0)");
      expect(heard).toEqual(["change rgb(255, 0, 0)"]);
      types(rendered, "");
      heard.length = 0;
      rendered.update({ format: "hex" });
      await reads(rendered, "");
      expect(heard, "empty").toEqual([]);
    },
  }),
];

const dropdownEntries: readonly Entry[] = [
  holds({
    id: "ColorInput.dropdown.opens",
    says: "the focus and a press open the dropdown, and Escape and leaving close it",
    about: "part dropdown",
    fixture: ink({ defaultValue: "#ff0000" }),
    assert: async (rendered) => {
      await shows(rendered, false);
      await opened(rendered);
      keyOn(fieldOf(rendered), "Escape");
      await shows(rendered, false);
      fieldOf(rendered).click();
      await shows(rendered);
      fieldOf(rendered).blur();
      await shows(rendered, false);
      fieldOf(rendered).focus();
      fieldOf(rendered).blur();
      await new Promise((resolve) => setTimeout(resolve));
      expect(dropdownIn(rendered), "the focus only passed through").toBeUndefined();
    },
  }),
  holds({
    id: "ColorInput.dropdown.keeps-focus",
    says: "a press in the dropdown leaves the focus in the field",
    about: "part dropdown",
    fixture: ink(),
    assert: async (rendered) => {
      await opened(rendered);
      const press = new MouseEvent("mousedown", { bubbles: true, cancelable: true });
      dropdownIn(rendered)?.dispatchEvent(press);
      expect(press.defaultPrevented).toBe(true);
    },
  }),
  holds({
    id: "ColorInput.dropdown.none",
    says: "no dropdown opens for a field that cannot change, nor with neither the picker nor a swatch",
    about: "prop withPicker",
    fixture: ink({ withPicker: false }),
    assert: async (rendered) => {
      fieldOf(rendered).focus();
      await shows(rendered, false);
      rendered.update({ swatches: ["#ff0000"] });
      await shows(rendered);
      expect([count(rendered, "swatch"), count(rendered, "saturation")]).toEqual([1, 0]);
      rendered.update({ readOnly: true });
      await shows(rendered, false);
    },
  }),
  holds({
    id: "ColorInput.picker.writes",
    says: "the picker shows the colour of the field and writes the one the user moves to, in format",
    about: "part saturation",
    fixture: ink({ defaultValue: "#ff0000", format: "rgba", ...hears }),
    assert: async (rendered) => {
      await opened(rendered);
      heard.length = 0;
      const area = rendered.at({ part: "saturation" });
      expect(area.getAttribute("aria-valuetext")).toBe("rgba(255, 0, 0, 1)");
      keyOn(area, "Home");
      await reads(rendered, "rgba(255, 255, 255, 1)");
      expect(heard).toEqual(["change rgba(255, 255, 255, 1)", "end rgba(255, 255, 255, 1)"]);
      types(rendered, "#0000ff");
      await soon(() => expect(area.getAttribute("aria-valuetext")).toBe("rgba(0, 0, 255, 1)"));
    },
  }),
  ...labelled.map(([prop, named], at) =>
    holds({
      id: `ColorInput.picker.${prop}`,
      says: `${prop} names ${named}`,
      about: `prop ${prop}`,
      fixture: ink({ format: "rgba", [prop]: "Named" }),
      assert: async (rendered) => {
        await opened(rendered);
        expect(slidersOf(rendered).map((slider) => slider.getAttribute("aria-label"))).toEqual(
          Object.values(labels).with(at, "Named"),
        );
      },
    }),
  ),
  holds({
    id: "ColorInput.picker.tab",
    says: "Tab skips the area and the sliders",
    about: "part slider",
    fixture: ink({ format: "rgba" }),
    assert: async (rendered) => {
      await opened(rendered);
      const sliders = slidersOf(rendered);
      expect(sliders.map((slider) => slider.getAttribute("tabindex"))).toEqual(["-1", "-1", "-1"]);
    },
  }),
  holds({
    id: "ColorInput.swatches.shown",
    says: "the dropdown shows a swatch of each colour of swatches, in their order",
    about: "prop swatches",
    fixture: ink({ swatches: ["#ff0000", "#00ff00"] }),
    assert: async (rendered) => {
      await opened(rendered);
      expect(
        rendered.all({ part: "swatch" }).map((swatch) => swatch.getAttribute("aria-label")),
      ).toEqual(["#ff0000", "#00ff00"]);
    },
  }),
  holds({
    id: "ColorInput.swatches.pressed",
    says: "a swatch writes its text, and closeOnColorSwatchClick closes the dropdown with it",
    about: "prop closeOnColorSwatchClick",
    fixture: ink({ swatches: ["#ff0000", "#00ff00"], swatchesPerRow: 2 }),
    assert: async (rendered) => {
      await opened(rendered);
      presses(rendered, 0);
      await reads(rendered, "#ff0000");
      await shows(rendered);
      rendered.update({ closeOnColorSwatchClick: true });
      presses(rendered, 1);
      await reads(rendered, "#00ff00");
      await shows(rendered, false);
    },
  }),
  holds({
    id: "ColorInput.swatches.per-row",
    says: "swatchesPerRow gives how many swatches a row holds",
    about: "prop swatchesPerRow",
    fixture: ink({ swatches: ["#ff0000", "#00ff00", "#0000ff"], swatchesPerRow: 2 }),
    assert: async (rendered) => {
      await opened(rendered);
      const tops = rendered
        .all({ part: "swatch" })
        .map((swatch) => swatch.getBoundingClientRect().top);
      expect(tops.filter((top) => top === tops[0])).toHaveLength(2);
    },
  }),
  holds({
    id: "ColorInput.full-width.field",
    says: "fullWidth makes the dropdown as wide as the field, and the picker with it",
    about: "prop fullWidth",
    fixture: ink({ fullWidth: true, style: { width: "400px" } }),
    assert: async (rendered) => {
      await opened(rendered);
      await soon(() => expect(dropdownIn(rendered)?.offsetWidth).toBe(400));
      expect(rendered.at({ part: "saturation" }).offsetWidth).toBeGreaterThan(300);
    },
  }),
  holds({
    id: "ColorInput.popover.props",
    says: "popoverProps reach the Popover: opened holds the dropdown, and onChange asks for the change",
    about: "prop popoverProps",
    fixture: ink({ popoverProps: { opened: true } }),
    assert: async (rendered) => {
      await shows(rendered);
      expect(computed(rendered.at({ part: "dropdown" }), "padding-top"), "its padding").toBe("8px");
      rendered.update({ popoverProps: { opened: false, withinPortal: false } });
      fieldOf(rendered).focus();
      await shows(rendered, false);
    },
  }),
  holds({
    id: "ColorInput.popover.asks",
    says: "an app that holds opened is asked once to open at the focus and to close at Escape and at leaving",
    about: "prop popoverProps",
    fixture: ink(),
    assert: async (rendered) => {
      const asked: boolean[] = [];
      const hold = (isOpen: boolean) =>
        rendered.update({
          popoverProps: {
            opened: isOpen,
            withinPortal: false,
            onChange: (next: boolean) => void asked.push(next),
          },
        });
      hold(false);
      fieldOf(rendered).focus();
      await soon(() => expect(asked, "the focus").toEqual([true]));
      await shows(rendered, false);
      hold(true);
      await shows(rendered);
      keyOn(fieldOf(rendered), "Escape");
      await soon(() => expect(asked, "Escape").toEqual([true, false]));
      await shows(rendered);
      fieldOf(rendered).blur();
      await soon(() => expect(asked, "leaving").toEqual([true, false, false]));
      hold(false);
      await shows(rendered, false);
      asked.length = 0;
      rendered.update({ readOnly: true });
      fieldOf(rendered).focus();
      await new Promise((resolve) => setTimeout(resolve));
      expect(asked, "a field that opens nothing").toEqual([]);
    },
  }),
  ...([false, true] as const).map((readOnly) =>
    holds({
      id: `ColorInput.dropdown.escape-in-modal.${readOnly ? "closed" : "open"}`,
      says: readOnly
        ? "Escape in a field that opens no dropdown closes the Modal around it"
        : "Escape closes the open dropdown alone, and the next one the Modal around it",
      about: "part dropdown",
      fixture: unbuilt(
        "Modal",
        {
          label: "Dialog",
          opened: true,
          withinPortal: false,
          onClose: () => void heard.push("modal"),
        },
        [ink({ readOnly })],
      ),
      assert: async (rendered) => {
        heard.length = 0;
        const field = rendered.container.querySelector<HTMLInputElement>(
          ".osechi-ColorInput-input",
        );
        if (field === null) throw new Error("The Modal holds no field.");
        const open = () =>
          rendered.container.querySelector(".osechi-ColorInput-dropdown:popover-open") !== null;
        const dialog = field.closest("[role=dialog]");
        await soon(() =>
          expect(dialog?.contains(document.activeElement), "the Modal took the focus").toBe(true),
        );
        field.blur();
        field.focus();
        if (!readOnly) {
          await soon(() => expect(open()).toBe(true));
          keyOn(field, "Escape");
          await soon(() => expect(open()).toBe(false));
          expect(heard, "the first").toEqual([]);
        }
        keyOn(field, "Escape");
        await soon(() => expect(heard).toEqual(["modal"]));
      },
    }),
  ),
  holds({
    id: "ColorInput.dropdown.attributes",
    says: "the attributes of the dropdown and of a part of the picker reach them, and those of the root stay on the field",
    about: "part dropdown",
    fixture: ink({
      attributes: {
        root: { "data-place": "root" },
        dropdown: { "data-place": "dropdown" },
        saturation: { "data-place": "saturation" },
      },
    }),
    assert: async (rendered) => {
      await opened(rendered);
      const placed = [...rendered.container.querySelectorAll<HTMLElement>("[data-place]")];
      expect(placed.map((element) => element.dataset["place"])).toEqual([
        "root",
        "dropdown",
        "saturation",
      ]);
    },
  }),
];

const fieldEntriesOfItsOwn: readonly Entry[] = [
  holds({
    id: "ColorInput.disallow-input.picks",
    says: "disallowInput takes no text and still opens the dropdown",
    about: "prop disallowInput",
    fixture: ink({ disallowInput: true }),
    assert: async (rendered) => {
      expect([fieldOf(rendered).readOnly, computed(fieldOf(rendered), "cursor")]).toEqual([
        true,
        "pointer",
      ]);
      await opened(rendered);
    },
  }),
  holds({
    id: "ColorInput.read-only.field",
    says: "readOnly leaves the field to be read alone",
    about: "prop readOnly",
    fixture: ink({ readOnly: true, defaultValue: "#ff0000" }),
    assert: async (rendered) => {
      expect(fieldOf(rendered).readOnly).toBe(true);
      fieldOf(rendered).click();
      await shows(rendered, false);
      expect(count(rendered, "eyeDropperButton"), "no eye dropper").toBe(0);
    },
  }),
  holds({
    id: "ColorInput.preview.shown",
    says: "the preview shows the colour until withPreview is false",
    about: "prop withPreview",
    fixture: ink(),
    assert: async (rendered) => {
      expect(count(rendered, "colorPreview")).toBe(1);
      const shown = () =>
        computed(rendered.at({ of: "ColorSwatch", part: "colorOverlay" }), "background-color");
      types(rendered, "ff0000");
      await soon(() => expect(shown(), "a colour typed without #").toBe("rgb(255, 0, 0)"));
      rendered.update({ withPreview: false });
      expect(count(rendered, "colorPreview")).toBe(0);
    },
  }),
  holds({
    id: "ColorInput.preview.left-section",
    says: "a leftSection takes the place of the preview",
    about: "prop leftSection",
    fixture: ink({ leftSection: "L" }),
    assert: (rendered) => {
      expect(count(rendered, "colorPreview")).toBe(0);
      expect(rendered.at({ part: "section" }).textContent).toBe("L");
    },
  }),
  holds({
    id: "ColorInput.container.given",
    says: "inputContainer goes around the field, which keeps its dropdown",
    about: "prop inputContainer",
    fixture: ink({
      inputContainer: (field: unknown) => {
        const box = document.createElement("div");
        box.setAttribute("data-container", "");
        box.append(...[field].flat().filter((node): node is Node => node instanceof Node));
        return box;
      },
    }),
    assert: async (rendered) => {
      const box = rendered.root.querySelector("[data-container]");
      expect(box?.contains(fieldOf(rendered))).toBe(true);
      await opened(rendered);
    },
  }),
  ...(
    [
      ["xs", 16],
      ["sm", 18],
      ["md", 22],
      ["lg", 28],
      ["xl", 36],
    ] as const
  ).map(([size, width]) =>
    holds({
      id: `ColorInput.size.${size}`,
      says: `size="${size}" has a preview of ${width}px`,
      about: "prop size",
      fixture: ink({ size }),
      assert: (rendered) => {
        expect(computed(rendered.at({ part: "colorPreview" }), "width")).toBe(`${width}px`);
      },
    }),
  ),
  holds({
    id: "ColorInput.variable.preview",
    says: "--ci-preview-size sets the size of the preview",
    about: "variable --ci-preview-size",
    fixture: ink({ style: { "--ci-preview-size": "11px" } }),
    assert: (rendered) => {
      expect(computed(rendered.at({ part: "colorPreview" }), "width")).toBe("11px");
    },
  }),
  holds({
    id: "ColorInput.accessibility.named",
    says: "axe finds nothing, closed and open",
    about: "every part",
    fixture: ink({ format: "rgba", swatches: ["#ff0000"], defaultValue: "#00ff00" }),
    assert: async (rendered) => {
      expect(await rendered.axe(), "closed").toEqual([]);
      await opened(rendered);
      expect(await rendered.axe(), "open").toEqual([]);
    },
  }),
];

function withEyeDropper(open: () => Promise<{ sRGBHex: string }>) {
  const own = Object.getOwnPropertyDescriptor(window, "EyeDropper");
  class EyeDropper {
    open = open;
  }
  Object.defineProperty(window, "EyeDropper", { value: EyeDropper, configurable: true });
  return () => {
    if (own === undefined) Reflect.deleteProperty(window, "EyeDropper");
    else Object.defineProperty(window, "EyeDropper", own);
  };
}

const page = unbuilt("Box", {}, "Page");

const widthOf = (element: Element | null) => element && computed(element, "width");

const droppered = ({
  props,
  assert,
  ...entry
}: Pick<Entry, "id" | "says" | "about"> & {
  props: Props;
  assert: (find: (part: string) => HTMLElement | null, update: (props: Props) => void) => void;
}): Entry =>
  holds({
    ...entry,
    fixture: page,
    assert: async (rendered) => {
      const restore = withEyeDropper(() => Promise.resolve({ sRGBHex: "#00ff00" }));
      const beside = rendered.beside(ink(props));
      const find = (part: string) =>
        rendered.container.querySelector<HTMLElement>(`.osechi-ColorInput-${part}`);
      try {
        await soon(() => expect(find("eyeDropperButton")).not.toBeNull());
        assert(find, beside.update);
      } finally {
        beside.unmount();
        restore();
      }
    },
  });

const eyeDropperEntries: readonly Entry[] = [
  holds({
    id: "ColorInput.eye-dropper.picks",
    says: "the eye dropper writes the colour from the screen in format, and a cancelled one writes nothing",
    about: "prop withEyeDropper",
    fixture: page,
    assert: async (rendered) => {
      let answer: () => Promise<{ sRGBHex: string }> = () =>
        Promise.resolve({ sRGBHex: "#00ff00" });
      const restore = withEyeDropper(() => answer());
      const beside = rendered.beside(ink({ format: "rgb", ...hears }));
      try {
        const button = () =>
          rendered.container.querySelector<HTMLElement>(".osechi-ColorInput-eyeDropperButton");
        await soon(() =>
          expect(button()?.getAttribute("aria-label")).toBe("Pick color with eye dropper"),
        );
        const found = button();
        expect(found && computed(found, "pointer-events"), "a pointer reaches it").toBe("all");
        heard.length = 0;
        button()?.click();
        await soon(() => expect(heard).toEqual(["change rgb(0, 255, 0)", "end rgb(0, 255, 0)"]));
        answer = () => Promise.reject(new DOMException("Cancelled", "AbortError"));
        button()?.click();
        await new Promise((resolve) => setTimeout(resolve));
        expect(heard).toHaveLength(2);
        beside.update({ withEyeDropper: false });
        expect(button(), "withEyeDropper={false}").toBeNull();
        beside.update({ withEyeDropper: true });
        await soon(() => expect(button()).not.toBeNull());
        const late = Promise.withResolvers<{ sRGBHex: string }>();
        answer = () => late.promise;
        button()?.click();
        beside.unmount();
        late.resolve({ sRGBHex: "#0000ff" });
        await new Promise((resolve) => setTimeout(resolve));
        expect(heard, "a field that is gone").toHaveLength(2);
      } finally {
        beside.unmount();
        restore();
      }
    },
  }),
  droppered({
    id: "ColorInput.eye-dropper.button-props",
    says: "eyeDropperButtonProps name the button and hear its press",
    about: "prop eyeDropperButtonProps",
    props: {
      eyeDropperButtonProps: {
        "aria-label": "Screen",
        class: "given",
        onClick: () => void heard.push("pressed"),
      },
    },
    assert: (find) => {
      const button = find("eyeDropperButton");
      expect(button?.getAttribute("aria-label")).toBe("Screen");
      expect(button?.classList.contains("given"), "its class").toBe(true);
      heard.length = 0;
      button?.click();
      expect(heard).toEqual(["pressed"]);
    },
  }),
  droppered({
    id: "ColorInput.eye-dropper.icon",
    says: "eyeDropperIcon replaces the icon of the button",
    about: "prop eyeDropperIcon",
    props: {},
    assert: (find, update) => {
      expect(find("eyeDropperIcon"), "its own").not.toBeNull();
      update({ eyeDropperIcon: "+" });
      expect([find("eyeDropperIcon"), find("eyeDropperButton")?.textContent]).toEqual([null, "+"]);
    },
  }),
  droppered({
    id: "ColorInput.variable.button-size",
    says: "--ci-button-size sets the size of the button of the eye dropper",
    about: "variable --ci-button-size",
    props: { style: { "--ci-button-size": "33px" } },
    assert: (find) => expect(widthOf(find("eyeDropperButton"))).toBe("33px"),
  }),
  droppered({
    id: "ColorInput.eye-dropper.button-size",
    says: "a size in eyeDropperButtonProps below the field's own sets both sides of the button",
    about: "prop eyeDropperButtonProps",
    props: { size: "xl", eyeDropperButtonProps: { size: 28 } },
    assert: (find) => {
      const button = find("eyeDropperButton");
      expect(button && [computed(button, "width"), computed(button, "height")]).toEqual([
        "28px",
        "28px",
      ]);
    },
  }),
  droppered({
    id: "ColorInput.variable.eye-dropper-icon-size",
    says: "--ci-eye-dropper-icon-size sets the size of the icon of the eye dropper",
    about: "variable --ci-eye-dropper-icon-size",
    props: { style: { "--ci-eye-dropper-icon-size": "13px" } },
    assert: (find) => expect(widthOf(find("eyeDropperIcon"))).toBe("13px"),
  }),
  holds({
    id: "ColorInput.eye-dropper.right-section",
    says: "a rightSection takes the place of the eye dropper",
    about: "prop rightSection",
    fixture: page,
    assert: (rendered) => {
      const restore = withEyeDropper(() => Promise.resolve({ sRGBHex: "#00ff00" }));
      const beside = rendered.beside(ink({ rightSection: "R" }));
      try {
        expect(rendered.container.querySelector(".osechi-ColorInput-eyeDropperButton")).toBeNull();
      } finally {
        beside.unmount();
        restore();
      }
    },
  }),
];

export const colorInputSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...valueEntries,
    ...dropdownEntries,
    ...fieldEntriesOfItsOwn,
    ...eyeDropperEntries,
    ...entriesOverInputBase("ColorInput", (area) => `ColorInput.${area}`, { size: "sm" }),
    ...fieldEntries("ColorInput", (area) => `ColorInput.${area}`, "input", reference.parts),
  ],
};
