import { expect } from "vite-plus/test";
import {
  computed,
  computedAs,
  elementRoot,
  paletteNames,
  radiusLengths,
  loadedOrFailed,
  staticOf,
  testColours,
} from "#/spec/fixtures.ts";
import type {
  Children,
  Fixture,
  FunctionEntry,
  FunctionSpec,
  Props,
  Reference,
  Rendered,
} from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";
import { memberSuite, rootPromises } from "#/spec/system-props.ts";

const reference = {
  props: [
    "component",
    "size",
    "radius",
    "color",
    "variant",
    "gradient",
    "autoContrast",
    "src",
    "alt",
    "imageProps",
    "name",
    "allowedInitialsColors",
    "children",
  ],
  parts: ["root", "image", "placeholder"],
  variables: [
    "--avatar-size",
    "--avatar-radius",
    "--avatar-bg",
    "--avatar-color",
    "--avatar-bd",
    "--avatar-placeholder-fz",
    "--ag-spacing",
  ],
  exports: ["Avatar", "Avatar.Group"],
} as const satisfies Reference;

type AvatarEntry = FunctionEntry<typeof reference>;

const { olive, salmon } = testColours;

const drawn = (color: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="40" height="20"><rect width="40" height="20" fill="${color}"/></svg>`)}`;

const photo = drawn("teal");
const nextPhoto = drawn("navy");
const broken = "data:image/png;base64,broken";
const alt = "Ada Lovelace";

const avatar = (props: Props = {}, children?: Children): Fixture => ({
  component: "Avatar",
  unbuilt: props,
  ...(children === undefined ? {} : { children }),
});

const group = (children: Children, props: Props = {}): Fixture => ({
  component: "AvatarGroup",
  unbuilt: props,
  children,
});

const box = (children: Children, props: Props = {}): Fixture => ({
  component: "Box",
  unbuilt: props,
  children,
});

const failures = () => {
  const events: Event[] = [];
  return { events, onError: (event: Event) => void events.push(event) };
};

const failedOnce = failures();

let referredImage: unknown;

const placeholder = { part: "placeholder" } as const;
const image = { part: "image" } as const;

const shown = ({ all }: Rendered) => {
  const [picture, ...pictures] = all(image);
  const [stand, ...stands] = all(placeholder);
  if (pictures.length + stands.length > 0) throw new Error("The root holds a part twice.");
  return picture === undefined
    ? { placeholder: stand?.textContent }
    : { src: picture.getAttribute("src"), ...(stand === undefined ? {} : { both: true }) };
};

const becomes = async (rendered: Rendered, expected: ReturnType<typeof shown>) => {
  await loadedOrFailed(rendered.all(image)[0]);
  await expect.poll(() => shown(rendered), { message: "what is shown" }).toEqual(expected);
};

const holdsTheIcon = ({ at }: Rendered) => {
  const [only, ...others] = at(placeholder).children;
  return only?.localName === "svg" && others.length === 0 && at(placeholder).textContent === "";
};

const paintOf = ({ at }: Rendered) =>
  ["background-color", "background-image", "color", "border-top-color"].map((property) =>
    computed(at(placeholder), property),
  );

const borderOf = (element: HTMLElement) =>
  ["width", "style", "color"].map((name) => computed(element, `border-top-${name}`));

const variants = [
  "filled",
  "light",
  "gradient",
  "outline",
  "transparent",
  "default",
  "white",
] as const;

const namedLengths = {
  xs: ["24px", "24px", "10px"],
  sm: ["32px", "32px", "12px"],
  md: ["40px", "40px", "14px"],
  lg: ["48px", "48px", "16px"],
  xl: ["56px", "56px", "18px"],
} as const;

const lengthsOf = ({ root, at }: Rendered) => [
  computed(root, "width"),
  computed(root, "height"),
  computed(at(placeholder), "font-size"),
];

const initials: readonly (readonly [name: string, shown: string])[] = [
  ["John Mol", "JM"],
  ["John", "JO"],
  ["J", "J"],
  ["john ronald tolkien", "JR"],
  ["  John \t Doe  ", "JD"],
  ["😀 Smile", "😀S"],
  ["😀😃", "😀😃"],
  ["E\u0301mile Zola", "\u00C9Z"],
  ["👨‍👩‍👧 Family", "👨F"],
  ["ß", "SS"],
];

const pictureEntries: AvatarEntry[] = [
  {
    id: "Avatar.src.shows",
    says: "a src is shown in an img of its own part with the alt, and no placeholder stands beside it",
    about: "prop src",
    fixture: avatar({ src: photo, alt, name: alt }),
    assert: (rendered) => {
      expect(shown(rendered), "what is shown").toEqual({ src: photo });
      expect(rendered.at(image).localName, "the image").toBe("img");
      expect(rendered.at(image).getAttribute("alt"), "alt").toBe(alt);
      expect(rendered.at(image).parentElement, "its parent").toBe(rendered.root);
    },
    status: "holds",
  },
  {
    id: "Avatar.src.fills",
    says: "the picture covers the whole round root and is cut to its shape",
    about: "part image",
    fixture: avatar({ src: photo, alt, size: 60 }),
    assert: ({ root, at }) => {
      const picture = at(image).getBoundingClientRect();
      expect([picture.width, picture.height], "the picture's box").toEqual([60, 60]);
      expect(computed(at(image), "object-fit"), "object-fit").toBe("cover");
      expect(computed(root, "overflow"), "overflow").toBe("hidden");
      expect(
        Number.parseFloat(computed(root, "border-top-left-radius")),
        "radius",
      ).toBeGreaterThanOrEqual(30);
    },
    status: "holds",
  },
  {
    id: "Avatar.src.empty",
    says: "with no src, null or an empty one the placeholder shows, and a src given later takes its place",
    about: "prop src",
    fixture: avatar({ alt, name: alt }),
    assert: (rendered) => {
      for (const src of [undefined, null, ""]) {
        rendered.update({ src });
        expect(shown(rendered), `src=${src}`).toEqual({ placeholder: "AL" });
        rendered.update({ src: photo });
        expect(shown(rendered), `a src after ${src}`).toEqual({ src: photo });
      }
    },
    status: "holds",
  },
  {
    id: "Avatar.src.changed",
    says: "a new src is shown by the same img",
    about: "prop src",
    fixture: avatar({ src: photo, alt }),
    assert: ({ at, update }) => {
      const before = at(image);
      update({ src: nextPhoto });
      expect(at(image), "the img").toBe(before);
      expect(before.getAttribute("src"), "its src").toBe(nextPhoto);
    },
    status: "holds",
  },
  {
    id: "Avatar.src.fails",
    says: "a src that fails to load gives way to the placeholder, and imageProps.onError is called once with the event",
    about: "prop src",
    fixture: avatar({
      src: broken,
      alt,
      name: alt,
      imageProps: { onError: failedOnce.onError },
    }),
    assert: async (rendered) => {
      await becomes(rendered, { placeholder: "AL" });
      expect(
        failedOnce.events.map(({ type }) => type),
        "the events onError received",
      ).toEqual(["error"]);
    },
    status: "holds",
  },
  {
    id: "Avatar.src.tried-again",
    says: "after a failure a new src is tried from the start, and so is the failed one when it is given again",
    about: "prop src",
    fixture: avatar({ src: broken, alt, name: alt }),
    assert: async (rendered) => {
      await becomes(rendered, { placeholder: "AL" });
      rendered.update({ src: photo });
      expect(shown(rendered), "a new src").toEqual({ src: photo });
      rendered.update({ src: broken });
      expect(shown(rendered), "the failed one again").toEqual({ src: broken });
      await becomes(rendered, { placeholder: "AL" });
    },
    status: "holds",
  },
  {
    id: "Avatar.src.same-again",
    says: "after a failure the same src given again keeps the placeholder",
    about: "prop src",
    fixture: avatar({ src: broken, name: alt }),
    assert: async (rendered) => {
      await becomes(rendered, { placeholder: "AL" });
      rendered.update({ src: broken, name: "Grace Hopper" });
      expect(shown(rendered), "what is shown").toEqual({ placeholder: "GH" });
    },
    status: "holds",
  },
  {
    id: "Avatar.alt.title",
    says: "alt is the title of the placeholder, name is without an alt, and with neither it has none",
    about: "prop alt",
    fixture: avatar({ alt, name: "Grace Hopper" }),
    assert: ({ root, at, update }) => {
      expect(at(placeholder).getAttribute("title"), "title").toBe(alt);
      expect(root.hasAttribute("alt"), "alt on the root").toBe(false);
      update({ alt: undefined });
      expect(at(placeholder).getAttribute("title"), "title with no alt").toBe("Grace Hopper");
      update({ name: undefined });
      expect(at(placeholder).hasAttribute("title"), "title with neither").toBe(false);
    },
    status: "holds",
  },
  {
    id: "Avatar.alt.unset",
    says: "with no alt the picture has an empty one, so assistive technology skips it and does not read its address",
    about: "prop alt",
    fixture: avatar({ src: photo, name: "Grace Hopper" }),
    assert: ({ at }) => {
      expect(at(image).getAttribute("alt"), "alt").toBe("");
    },
    status: "holds",
  },
  {
    id: "Avatar.image-props.given",
    says: "imageProps puts its attributes on the img, its class and style beside the part's own, and gives its ref the img",
    about: "prop imageProps",
    fixture: avatar({
      src: photo,
      alt,
      imageProps: {
        "aria-label": "test-label",
        loading: "lazy",
        class: "spec-image",
        style: { opacity: "0.5" },
        ref: (element: unknown) => (referredImage = element),
      },
    }),
    assert: ({ at, classOf }) => {
      const picture = at(image);
      expect(picture.getAttribute("aria-label"), "aria-label").toBe("test-label");
      expect(picture.getAttribute("loading"), "loading").toBe("lazy");
      expect(picture.classList.contains("spec-image"), "the given class").toBe(true);
      expect(picture.classList.contains(classOf(image)), "the part's class").toBe(true);
      expect(computed(picture, "opacity"), "the given style").toBe("0.5");
      expect(computed(picture, "object-fit"), "the part's look").toBe("cover");
      expect(referredImage, "the element ref receives").toBe(picture);
    },
    status: "holds",
  },
  {
    id: "Avatar.attributes.over-own",
    says: "attributes gives the picture an alt and the placeholder a title that win over the Avatar's own",
    about: "part placeholder",
    fixture: avatar({
      src: photo,
      alt,
      attributes: { image: { alt: "Another" }, placeholder: { title: "Someone" } },
    }),
    assert: ({ at, update }) => {
      expect(at(image).getAttribute("alt"), "alt").toBe("Another");
      update({ src: null });
      expect(at(placeholder).getAttribute("title"), "title").toBe("Someone");
    },
    status: "holds",
  },
  {
    id: "Avatar.image-props.under-own",
    says: "the src and alt of the Avatar win over those of imageProps, whose alt stands where the Avatar has none and whose src alone shows no picture",
    about: "prop imageProps",
    fixture: avatar({ src: photo, alt, imageProps: { src: nextPhoto, alt: "Another" } }),
    assert: ({ at, all, update }) => {
      expect(at(image).getAttribute("src"), "src").toBe(photo);
      expect(at(image).getAttribute("alt"), "alt").toBe(alt);
      update({ alt: undefined });
      expect(at(image).getAttribute("alt"), "alt of imageProps").toBe("Another");
      update({ src: undefined });
      expect(all(image).length, "a src of imageProps alone").toBe(0);
    },
    status: "holds",
  },
];

const placeholderEntries: AvatarEntry[] = [
  {
    id: "Avatar.placeholder.icon",
    says: "with no children and no name, or a blank one, the placeholder shows a drawn person of 70 percent of its box, which assistive technology skips",
    about: "part placeholder",
    fixture: avatar({ size: 100, variant: "transparent" }),
    assert: (rendered) => {
      for (const name of [undefined, "", "   "]) {
        rendered.update({ name });
        expect(holdsTheIcon(rendered), `name=${JSON.stringify(name)}`).toBe(true);
      }
      const icon = rendered.at(placeholder).querySelector("[data-avatar-placeholder-icon]");
      expect(icon?.getAttribute("aria-hidden"), "aria-hidden").toBe("true");
      expect(icon?.getBoundingClientRect().width, "width").toBeCloseTo(68.6, 1);
      expect(icon?.getBoundingClientRect().height, "height").toBeCloseTo(68.6, 1);
    },
    status: "holds",
  },
  {
    id: "Avatar.placeholder.children",
    says: "children stand in the placeholder in place of the initials and the icon",
    about: "prop children",
    fixture: avatar({ name: alt }, "+3"),
    assert: (rendered) => {
      expect(shown(rendered), "what is shown").toEqual({ placeholder: "+3" });
    },
    status: "holds",
  },
  {
    id: "Avatar.placeholder.nothing-given",
    says: "children of null, false, true, an empty string or an empty list give way to the name, and 0 shows",
    about: "prop children",
    fixture: avatar({ name: alt }),
    assert: (rendered) => {
      for (const children of [null, false, true, "", []]) {
        rendered.update({ children });
        expect(shown(rendered), JSON.stringify(children)).toEqual({ placeholder: "AL" });
      }
      rendered.update({ children: 0 });
      expect(shown(rendered), "0").toEqual({ placeholder: "0" });
    },
    status: "holds",
    decision: "Q46",
  },
  {
    id: "Avatar.name.initials",
    says: "name gives the first characters of its first two words, or the first two of a single word, in capitals, whatever the spaces around them, a whole emoji counting as one and a letter with its accent too",
    about: "prop name",
    fixture: avatar(),
    assert: (rendered) => {
      for (const [name, expected] of initials) {
        rendered.update({ name });
        expect(shown(rendered), name).toEqual({ placeholder: expected });
      }
    },
    status: "holds",
  },
  {
    id: "Avatar.name.off-the-root",
    says: "name lands on no element",
    about: "prop name",
    fixture: avatar({ name: alt }),
    assert: ({ container }) => {
      expect(container.querySelectorAll("[name]").length, "elements with a name").toBe(0);
    },
    status: "holds",
  },
];

const nameColours = [
  ["John Mol", "orange"],
  ["John", "pink"],
  ["John Doe", "lime"],
  ["", "blue"],
] as const;

const paintedAs = (rendered: Rendered, props: Props) => {
  rendered.update({ color: undefined, variant: undefined, ...props });
  return paintOf(rendered);
};

const colorEntries: AvatarEntry[] = [
  {
    id: "Avatar.color.unset",
    says: "with no color and no variant the placeholder is neutral, whatever autoContrast says, and a color alone paints it light",
    about: "prop color",
    fixture: avatar({ name: alt }),
    assert: (rendered) => {
      const neutral = paintedAs(rendered, {});
      expect(paintedAs(rendered, { autoContrast: false }), "autoContrast={false}").toEqual(neutral);
      rendered.update({ autoContrast: undefined });
      const teal = paintedAs(rendered, { color: "teal" });
      expect(teal, "teal").not.toEqual(neutral);
      expect(paintedAs(rendered, { color: "teal", variant: "light" }), "light teal").toEqual(teal);
      expect(paintedAs(rendered, { variant: "light" }), "a variant alone").toEqual(
        paintedAs(rendered, { color: "gray", variant: "light" }),
      );
    },
    status: "holds",
  },
  {
    id: "Avatar.color.palettes",
    says: "every palette name paints a filled placeholder in a colour of its own",
    about: "prop color",
    fixture: avatar({ variant: "filled" }),
    assert: ({ at, update }) => {
      const painted = paletteNames.map((color) => {
        update({ color });
        return computed(at(placeholder), "background-color");
      });
      expect(new Set(painted).size, "colours").toBe(paletteNames.length);
    },
    status: "holds",
  },
  {
    id: "Avatar.color.value",
    says: "color paints a filled placeholder in a CSS colour or a palette's shade",
    about: "prop color",
    fixture: avatar({ variant: "filled", color: olive }),
    assert: ({ at, update }) => {
      const painted = () => computed(at(placeholder), "background-color");
      expect(painted(), "a CSS colour").toBe(olive);
      update({ color: "red.8" });
      const shade = painted();
      update({ color: "red" });
      expect(painted(), "the palette's own").not.toBe(shade);
    },
    status: "holds",
  },
  {
    id: "Avatar.color.initials",
    says: 'color="initials" paints the placeholder in the colour its name gives, the same for the same name',
    about: "prop color",
    fixture: avatar({ name: alt }),
    assert: (rendered) => {
      for (const [name, color] of nameColours) {
        expect(paintedAs(rendered, { name, color: "initials" }), name).toEqual(
          paintedAs(rendered, { name, color }),
        );
      }
    },
    status: "holds",
  },
  {
    id: "Avatar.color.initials-in-a-variant",
    says: 'color="initials" gives every variant the colour of the name',
    about: "prop variant",
    fixture: avatar({ name: "John Doe" }),
    assert: (rendered) => {
      for (const variant of variants) {
        expect(paintedAs(rendered, { color: "initials", variant }), variant).toEqual(
          paintedAs(rendered, { color: "lime", variant }),
        );
      }
    },
    status: "holds",
  },
  {
    id: "Avatar.color.allowed",
    says: "allowedInitialsColors is the list the name picks from, CSS colours among them, and an empty list leaves the placeholder neutral",
    about: "prop allowedInitialsColors",
    fixture: avatar({ name: "John Doe" }),
    assert: (rendered) => {
      const picked = (allowedInitialsColors: unknown) =>
        paintedAs(rendered, { color: "initials", allowedInitialsColors });
      expect(picked(["red", "blue"]), "of two").toEqual(paintedAs(rendered, { color: "blue" }));
      expect(picked([olive]), "a CSS colour").toEqual(paintedAs(rendered, { color: olive }));
      expect(picked([]), "an empty list").toEqual(paintedAs(rendered, {}));
    },
    status: "holds",
  },
  {
    id: "Avatar.color.initials-without-a-name",
    says: 'color="initials" with no name leaves the placeholder neutral',
    about: "prop color",
    fixture: avatar({}),
    assert: (rendered) => {
      expect(paintedAs(rendered, { color: "initials" }), "no name").toEqual(
        paintedAs(rendered, {}),
      );
    },
    status: "holds",
  },
  ...(
    [
      ["bg", "background-color"],
      ["color", "color"],
    ] as const
  ).map(([name, property]): AvatarEntry => ({
    id: `Avatar.color.variable-${name}`,
    says: `--avatar-${name} on the root holds the ${property} of the placeholder, and vars gives another`,
    about: `variable --avatar-${name}`,
    fixture: avatar({ variant: "light", color: "red" }),
    assert: ({ root, at, update }) => {
      const own = computed(at(placeholder), property);
      expect(computedAs(property, computed(root, `--avatar-${name}`)), "its value").toBe(own);
      update({ vars: () => ({ root: { [`--avatar-${name}`]: salmon } }) });
      expect(computed(at(placeholder), property), "vars").toBe(salmon);
    },
    status: "holds",
  })),
  {
    id: "Avatar.color.border",
    says: "--avatar-bd is the whole border of the placeholder: an outline one has a solid border of its color, and vars gives another width, style and colour",
    about: "variable --avatar-bd",
    fixture: avatar({ variant: "outline", color: olive }),
    assert: ({ at, update }) => {
      expect(borderOf(at(placeholder)), "a variant and a color").toEqual(["1px", "solid", olive]);
      update({ vars: () => ({ root: { "--avatar-bd": `3px dashed ${salmon}` } }) });
      expect(borderOf(at(placeholder)), "vars").toEqual(["3px", "dashed", salmon]);
    },
    status: "holds",
  },
  {
    id: "Avatar.gradient.image",
    says: 'variant="gradient" with gradient draws a linear gradient behind the placeholder, and another variant draws none',
    about: "prop gradient",
    fixture: avatar({ variant: "gradient", gradient: { from: "red", to: "blue", deg: 90 } }),
    assert: ({ at, update }) => {
      const drawnImage = () => computed(at(placeholder), "background-image");
      expect(drawnImage(), "the gradient").toMatch(/^linear-gradient\(90deg/);
      update({ variant: "filled" });
      expect(drawnImage(), "a filled one").toBe("none");
    },
    status: "holds",
  },
  {
    id: "Avatar.auto-contrast.default",
    says: "autoContrast is on unless false is given: a filled yellow placeholder's text is the one autoContrast picks",
    about: "prop autoContrast",
    fixture: avatar({ variant: "filled", color: "yellow" }),
    assert: ({ at, update }) => {
      const text = () => computed(at(placeholder), "color");
      const unset = text();
      update({ autoContrast: false });
      expect(text(), "the text without autoContrast").not.toBe(unset);
      update({ autoContrast: true });
      expect(text(), "the text with autoContrast").toBe(unset);
    },
    status: "holds",
  },
  {
    id: "Avatar.variant.each",
    says: "each variant writes its name in data-variant, and a color alone writes light",
    about: "prop variant",
    fixture: avatar({ color: "teal" }),
    assert: ({ root, update }) => {
      expect(root.getAttribute("data-variant"), "no variant").toBe("light");
      for (const variant of variants) {
        update({ variant });
        expect(root.getAttribute("data-variant"), "data-variant").toBe(variant);
      }
    },
    status: "holds",
  },
];

const sizeEntries: AvatarEntry[] = [
  {
    id: "Avatar.size.scale",
    says: "each size from xs to xl gives the root its width and height and the placeholder its font size, and no size gives md's",
    about: "prop size",
    fixture: avatar(),
    assert: (rendered) => {
      expect(lengthsOf(rendered), "no size").toEqual(namedLengths.md);
      for (const [size, lengths] of Object.entries(namedLengths)) {
        rendered.update({ size });
        expect(lengthsOf(rendered), size).toEqual(lengths);
        expect(rendered.root.getAttribute("data-size"), "data-size").toBe(size);
      }
    },
    status: "holds",
  },
  {
    id: "Avatar.size.theme-scale",
    says: "a theme's scale of 2 doubles the lengths of each size from xs to xl, and of an Avatar that is given none",
    about: "prop size",
    fixture: { ...avatar(), provider: { props: { theme: { scale: 2 } } } },
    assert: (rendered) => {
      const doubled = (lengths: readonly string[]) =>
        lengths.map((length) => `${2 * Number.parseFloat(length)}px`);
      expect(lengthsOf(rendered), "no size").toEqual(doubled(namedLengths.md));
      for (const [size, lengths] of Object.entries(namedLengths)) {
        rendered.update({ size });
        expect(lengthsOf(rendered), size).toEqual(doubled(lengths));
      }
    },
    status: "holds",
  },
  {
    id: "Avatar.size.length",
    says: "a size of 50 or 5rem gives that width and height, and a font size of that length divided by 2.5",
    about: "prop size",
    fixture: avatar({ size: 50 }),
    assert: (rendered) => {
      expect(lengthsOf(rendered), "a number of pixels").toEqual(["50px", "50px", "20px"]);
      rendered.update({ size: "5rem" });
      expect(lengthsOf(rendered), "a CSS length").toEqual(["80px", "80px", "32px"]);
      expect(rendered.root.hasAttribute("data-size"), "data-size").toBe(false);
    },
    status: "holds",
  },
  {
    id: "Avatar.size.variable",
    says: "size sets --avatar-size, and vars gives another",
    about: "variable --avatar-size",
    fixture: avatar({ size: "lg" }),
    assert: ({ root, update }) => {
      expect(computedAs("width", computed(root, "--avatar-size")), "lg").toBe("48px");
      update({ vars: () => ({ root: { "--avatar-size": "70px" } }) });
      expect([root.offsetWidth, root.offsetHeight], "vars").toEqual([70, 70]);
    },
    status: "holds",
  },
  {
    id: "Avatar.size.font-variable",
    says: "size sets the font size through --avatar-placeholder-fz, and vars gives another",
    about: "variable --avatar-placeholder-fz",
    fixture: avatar({ size: "lg" }),
    assert: ({ root, at, update }) => {
      expect(computedAs("width", computed(root, "--avatar-placeholder-fz")), "lg").toBe("16px");
      update({ vars: () => ({ root: { "--avatar-placeholder-fz": "27px" } }) });
      expect(computed(at(placeholder), "font-size"), "vars").toBe("27px");
    },
    status: "holds",
  },
  {
    id: "Avatar.size.in-a-row",
    says: "in a flex row too narrow for it the root keeps its width",
    about: "prop size",
    fixture: avatar({ size: 60 }),
    assert: ({ root }) => {
      root.parentElement?.style.setProperty("display", "flex");
      root.parentElement?.style.setProperty("width", "20px");
      expect(root.offsetWidth, "the width").toBe(60);
    },
    status: "holds",
  },
  {
    id: "Avatar.radius.scale",
    says: "each radius from xs to xl gives the root and the placeholder that step of the radius scale, and 10 gives 10 pixels, through --avatar-radius",
    about: "variable --avatar-radius",
    fixture: avatar(),
    assert: ({ root, at, update }) => {
      for (const [radius, length] of [
        ...Object.entries(radiusLengths),
        [10, "10px"] as const,
        [0, "0px"] as const,
      ]) {
        update({ radius });
        expect(computed(root, "border-top-left-radius"), `${radius}`).toBe(length);
        expect(computed(at(placeholder), "border-top-left-radius"), `${radius} inside`).toBe(
          length,
        );
      }
    },
    status: "holds",
  },
  {
    id: "Avatar.radius.unset",
    says: "with no radius the root is a circle at every named size and at a length, whatever the theme's default radius is",
    about: "prop radius",
    fixture: { ...avatar(), provider: { unbuilt: { theme: { defaultRadius: "xs" } } } },
    assert: ({ root, update }) => {
      for (const size of [...Object.keys(namedLengths), 200]) {
        update({ size });
        const radius = Number.parseFloat(computed(root, "border-top-left-radius"));
        expect(radius, String(size)).toBeGreaterThanOrEqual(root.offsetHeight / 2);
      }
    },
    status: "holds",
  },
];

const staticClasses: AvatarEntry = {
  id: "Avatar.statics.classes",
  says: "Avatar.classes maps the root, the image and the placeholder to their stable classes",
  about: "export Avatar",
  fixture: avatar(),
  assert: ({ exports, classOf }) => {
    expect(staticOf(exports, "Avatar", "classes"), "static classes").toEqual({
      root: classOf({ part: "root" }),
      image: classOf(image),
      placeholder: classOf(placeholder),
    });
  },
  status: "holds",
};

const rootOnly: AvatarEntry[] = [
  {
    id: "Avatar.component.default",
    says: "with no component the root is a div",
    about: "prop component",
    fixture: avatar(),
    assert: ({ root }) => {
      expect(root.localName, "the root").toBe("div");
    },
    status: "holds",
  },
  {
    id: "Avatar.component.element",
    says: 'as component="a" the root is a link that keeps its href, and as a button it has no border and no fill of the browser\'s and stays as large',
    about: "prop component",
    fixture: box([
      avatar({ component: "a", href: "#ada", name: alt }),
      avatar({ component: "button", type: "button", name: alt, variant: "transparent" }),
    ]),
    assert: ({ root }) => {
      const [link, button] = root.children;
      if (!(link instanceof HTMLElement && button instanceof HTMLElement)) {
        throw new Error("The box holds no link and button.");
      }
      expect(link.localName, "the link").toBe("a");
      expect(link.getAttribute("href"), "href").toBe("#ada");
      expect(computed(link, "text-decoration-line"), "underline").toBe("none");
      expect(button.localName, "the button").toBe("button");
      expect(computed(button, "border-top-width"), "border").toBe("0px");
      expect(computed(button, "background-color"), "fill").toBe("rgba(0, 0, 0, 0)");
      expect(button.firstElementChild?.getBoundingClientRect().width, "what it holds").toBe(40);
    },
    status: "holds",
  },
  {
    id: "Avatar.component.pressed",
    says: "a link or a button can be pressed and has the pointer cursor, which a div and a disabled button do not have",
    about: "prop component",
    fixture: box([
      avatar({ component: "a", href: "#ada", name: alt }),
      avatar({ component: "button", type: "button", name: alt }),
      avatar({ component: "button", type: "button", name: alt, disabled: true }),
      avatar({ name: alt }),
    ]),
    assert: ({ root }) => {
      expect(
        Array.from(root.children, (each) => getComputedStyle(each).cursor === "pointer"),
        "the pointer cursor",
      ).toEqual([true, true, false, false]);
    },
    status: "holds",
  },
  {
    id: "Avatar.component.function",
    says: "component given a function renders what it returns, given the attributes and class Avatar puts on its root",
    about: "prop component",
    fixture: avatar({ component: elementRoot("article"), "data-given": "given" }),
    assert: ({ root, classOf }) => {
      expect(root.localName, "the root").toBe("article");
      expect(root.getAttribute("data-given"), "a given attribute").toBe("given");
      expect(root.classList.contains(classOf({ part: "root" })), "the part's class").toBe(true);
    },
    status: "holds",
  },
  {
    id: "Avatar.parts.image-class",
    says: "with a src the parts are the root and the image, each with its stable class, which attributes, classes and styles reach",
    about: "part image",
    fixture: avatar({
      src: photo,
      alt,
      attributes: { image: { "data-given": "given" } },
      classes: { image: "spec-image" },
      styles: { image: { opacity: "0.5" } },
    }),
    assert: ({ parts, at }) => {
      expect(parts(), "parts").toEqual(["image", "root"]);
      expect(at(image).getAttribute("data-given"), "attributes").toBe("given");
      expect(at(image).classList.contains("spec-image"), "classes").toBe(true);
      expect(computed(at(image), "opacity"), "styles").toBe("0.5");
    },
    status: "holds",
  },
  {
    id: "Avatar.unstyled.keeps",
    says: "unstyled drops the look of every part and keeps their stable classes, the variables that size and radius set and the initials",
    about: "every part",
    fixture: avatar({ unstyled: true, size: "lg", radius: 7, name: alt }),
    assert: (rendered) => {
      const { root, at, parts, update } = rendered;
      expect(computed(at(placeholder), "display"), "display").toBe("inline");
      expect(computed(root, "overflow"), "overflow").toBe("visible");
      expect(parts(), "parts").toEqual(["placeholder", "root"]);
      expect(computedAs("width", computed(root, "--avatar-size")), "--avatar-size").toBe("48px");
      expect(computedAs("width", computed(root, "--avatar-radius")), "--avatar-radius").toBe("7px");
      expect(shown(rendered), "what is shown").toEqual({ placeholder: "AL" });
      update({ unstyled: false });
      expect(computed(at(placeholder), "display"), "unstyled={false}").toBe("flex");
    },
    status: "holds",
  },
  {
    id: "Avatar.accessibility.axe",
    says: "axe finds no violation in a picture with an alt, in initials, in an icon with an alt and in a group of them",
    about: "export Avatar.Group",
    fixture: group([
      avatar({ src: photo, alt }),
      avatar({ name: alt }),
      avatar({ name: alt, color: "initials" }),
      avatar({ alt }),
    ]),
    assert: async ({ axe }) => {
      expect(await axe(), "axe").toEqual([]);
    },
    status: "holds",
  },
];

const three = (props: Props = {}, each: Props = {}): Fixture =>
  group([avatar(each), avatar(each), avatar(each)], props);

const avatars = { of: "Avatar", part: "root" } as const;

const stepsOf = ({ all }: Rendered) => {
  const lefts = all(avatars).map((each) => each.getBoundingClientRect().left);
  return lefts.slice(1).map((left, at) => left - (lefts[at] ?? 0));
};

const people = ["Ada", "Bo", "Cy", "Di", "Ed"];

const crowd = (props: Props = {}): Fixture =>
  group(
    people.map((name) => avatar({ name })),
    props,
  );

const textsOf = ({ root }: Rendered) => Array.from(root.children, (each) => each.textContent);

const groupEntries: AvatarEntry[] = [
  {
    id: "Avatar.group.max",
    says: "max shows that many children and an Avatar that counts the others, and without max, or with one they do not pass, every child shows and nothing counts",
    about: "export Avatar.Group",
    fixture: crowd({ max: 3 }),
    assert: (rendered) => {
      const { all, update } = rendered;
      const [first] = all(avatars);
      expect(textsOf(rendered), "max={3}").toEqual(["AD", "BO", "CY", "+2"]);
      expect(all(avatars)[3]?.hasAttribute("data-within-group"), "the counter").toBe(true);
      update({ max: 1 });
      expect(textsOf(rendered), "max={1}").toEqual(["AD", "+4"]);
      update({ max: 0 });
      expect(textsOf(rendered), "max={0}").toEqual(["+5"]);
      for (const max of [5, 9, undefined]) {
        update({ max });
        expect(textsOf(rendered), `max={${max}}`).toEqual(["AD", "BO", "CY", "DI", "ED"]);
      }
      expect(all(avatars)[0], "the first Avatar").toBe(first);
    },
    status: "holds",
  },
  {
    id: "Avatar.group.total",
    says: "total is the number that the counter counts from, with or without max, and one that the shown children reach leaves the counter out",
    about: "export Avatar.Group",
    fixture: crowd({ total: 12 }),
    assert: (rendered) => {
      expect(textsOf(rendered).at(-1), "total alone").toBe("+7");
      rendered.update({ max: 2 });
      expect(textsOf(rendered), "total and max").toEqual(["AD", "BO", "+10"]);
      rendered.update({ total: 2 });
      expect(textsOf(rendered), "a total that shows").toEqual(["AD", "BO"]);
    },
    status: "holds",
  },
  {
    id: "Avatar.group.render-overflow",
    says: "renderOverflow draws the counter from the number of people not shown, null draws none, and with nobody left out it is not called",
    about: "export Avatar.Group",
    fixture: crowd({ max: 3, renderOverflow: (count: number) => `${count} more` }),
    assert: (rendered) => {
      const { root, update } = rendered;
      const own = () => root.lastChild instanceof Text && root.lastChild.data;
      expect(root.textContent, "max={3}").toBe("ADBOCY2 more");
      update({ total: 9 });
      expect(own(), "total={9}").toBe("6 more");
      update({ renderOverflow: () => null });
      expect(textsOf(rendered), "null").toEqual(["AD", "BO", "CY"]);
      const counted: number[] = [];
      update({
        max: undefined,
        total: undefined,
        renderOverflow: (count: number) => counted.push(count),
      });
      expect(counted, "the counts it was given").toEqual([]);
    },
    status: "holds",
  },
  {
    id: "Avatar.group.counts-what-shows",
    says: "children of null, false, true and an empty string are not counted",
    about: "export Avatar.Group",
    fixture: {
      component: "AvatarGroup",
      unbuilt: { max: 1, children: [null, "Ada", false, "Bo", true, ""] },
    },
    assert: ({ root }) => {
      expect(root.textContent, "what is shown").toBe("Ada+1");
    },
    status: "holds",
  },
  {
    id: "Avatar.group.marks",
    says: "an Avatar inside a group has data-within-group, however deep, and one outside has none",
    about: "export Avatar.Group",
    fixture: box([group([avatar(), box([avatar()])]), avatar()]),
    assert: ({ all }) => {
      expect(
        all(avatars).map((each) => each.getAttribute("data-within-group")),
        "data-within-group",
      ).toEqual(["", "", null]);
    },
    status: "holds",
  },
  {
    id: "Avatar.group.focused-on-top",
    says: "an Avatar of a group that is a link lies over the next one while it shows its focus ring, so the ring is seen whole",
    about: "part root",
    fixture: group([avatar({ component: "a", href: "#test-link" }), avatar()]),
    assert: ({ all }) => {
      const link = all(avatars)[0];
      if (link === undefined) throw new Error("The group is empty.");
      expect(computed(link, "z-index"), "at rest").toBe("auto");
      link.focus({ focusVisible: true });
      expect(computed(link, "z-index"), "with the ring").toBe("1");
    },
    status: "holds",
  },
  {
    id: "Avatar.group.overlaps",
    says: "each Avatar of a group lies over the end of the one before it, 8 pixels unless spacing says otherwise, and the first starts where the group does",
    about: "export Avatar.Group",
    fixture: three(),
    assert: (rendered) => {
      expect(stepsOf(rendered), "from one to the next").toEqual([32, 32]);
      const [first, second] = rendered.all(avatars);
      if (first === undefined || second === undefined) throw new Error("The group is empty.");
      const start = rendered.root.getBoundingClientRect().left;
      expect(first.getBoundingClientRect().left, "the start").toBe(start);
      const { left, top, height } = second.getBoundingClientRect();
      const onTop = document.elementFromPoint(left + 4, top + height / 2);
      expect(second.contains(onTop), "the later one on top").toBe(true);
    },
    status: "holds",
  },
  {
    id: "Avatar.group.spacing",
    says: "spacing takes each key of the spacing scale, a number of pixels and a length, through --ag-spacing, and vars gives another",
    about: "variable --ag-spacing",
    fixture: three({}, { size: 60 }),
    assert: (rendered) => {
      for (const [spacing, overlap] of [
        ["xs", 8],
        ["sm", 12],
        ["md", 16],
        ["lg", 20],
        ["xl", 32],
        [30, 30],
        ["1.5rem", 24],
        [0, 0],
      ] as const) {
        rendered.update({ spacing });
        expect(stepsOf(rendered), String(spacing)).toEqual([60 - overlap, 60 - overlap]);
      }
      rendered.update({ vars: () => ({ root: { "--ag-spacing": "11px" } }) });
      expect(stepsOf(rendered), "vars").toEqual([49, 49]);
    },
    status: "holds",
  },
  {
    id: "Avatar.group.unstyled-overlaps-nothing",
    says: "an unstyled group draws its Avatars over no other, also when it is given a spacing",
    about: "export Avatar.Group",
    fixture: three({ unstyled: true, spacing: "lg" }),
    assert: (rendered) => {
      for (const each of rendered.all(avatars)) {
        expect(computed(each, "margin-inline-start"), "the overlap").toBe("0px");
      }
    },
    status: "holds",
  },
  {
    id: "Avatar.group.hides-what-it-covers",
    says: "an Avatar with a see-through placeholder hides the one it lies over with a colour of its own, which a ring of 2 pixels around it has too",
    about: "export Avatar.Group",
    fixture: three({}, { variant: "light" }),
    assert: ({ all }) => {
      for (const each of all(avatars)) {
        const behind = computed(each, "background-color");
        expect(behind, "behind the placeholder").not.toMatch(/^rgba|\//);
        expect(computed(each, "box-shadow"), "around it").toBe(`${behind} 0px 0px 0px 2px`);
      }
    },
    status: "holds",
  },
  {
    id: "Avatar.group.from-right",
    says: 'under dir="rtl" the Avatars go from right to left, each over the end of the one before it',
    about: "export Avatar.Group",
    fixture: box([three()], { dir: "rtl" }),
    assert: (rendered) => {
      expect(stepsOf(rendered), "from one to the next").toEqual([-32, -32]);
    },
    status: "holds",
  },
];

export const avatarSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "Avatar",
      reference: { ...reference, parts: ["root", "placeholder"] },
      fixture: avatar,
      statuses: { ...layoutStatuses, variant: "Button 3", "static classes": "holds" },
    }).filter(({ id }) => id !== staticClasses.id),
    staticClasses,
    ...rootPromises<typeof reference>("Avatar", avatar),
    ...pictureEntries,
    ...placeholderEntries,
    ...colorEntries,
    ...sizeEntries,
    ...rootOnly,
    ...memberSuite({
      component: "AvatarGroup",
      id: (area) => `Avatar.group.${area.replace(".", "-")}`,
      reference: {
        props: ["spacing"],
        parts: ["root"],
        variables: ["--ag-spacing"],
        exports: [],
        polymorphic: false,
      },
      fixture: (props) => three({ spacing: 3, ...props }),
      statuses: { ...layoutStatuses, "static classes": "holds" },
    }),
    ...groupEntries,
  ],
};
