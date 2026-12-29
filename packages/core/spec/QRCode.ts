import { expect } from "vite-plus/test";
import { computed, unbuilt } from "#/spec/fixtures.ts";
import type {
  Fixture,
  FunctionEntry,
  FunctionSpec,
  Props,
  Reference,
  Rendered,
} from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";

const reference = {
  props: ["value", "size", "errorCorrectionLevel", "color", "margin", "logo"],
  parts: ["root", "svg", "logo"],
  variables: ["--qr-size", "--qr-color", "--qr-logo-fit"],
  exports: ["encodeQR"],
  polymorphic: false,
} as const satisfies Reference;

type Entry = FunctionEntry<typeof reference>;

type EncodeQR = (value: string) => {
  readonly matrix: readonly (readonly boolean[])[];
  readonly size: number;
};

const svg = { part: "svg" } as const;
const logo = { part: "logo" } as const;

const code = (props: Props = {}): Fixture => unbuilt("QRCode", { value: "tea", ...props });

const viewBoxOf = ({ at }: Pick<Rendered, "at">) => at(svg).getAttribute("viewBox");

const square = (side: number) => `0 0 ${side} ${side}`;

const tallPicture = () =>
  Object.assign(document.createElement("img"), {
    src: "data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20width='300'%20height='600'/%3E",
  });

const tooLong = "a".repeat(3000);

const entries: readonly Entry[] = [
  {
    id: "QRCode.value.drawn",
    says: "the code is one image named by its value, and a new value draws another code",
    about: "prop value",
    fixture: code(),
    assert: ({ at, update }) => {
      const path = () => at(svg).querySelector("path")?.getAttribute("d");
      const before = path();
      expect(at(svg).getAttribute("role"), "its role").toBe("img");
      expect(at(svg).getAttribute("aria-label"), "its name").toBe("tea");
      expect(before, "the finder pattern after the quiet zone").toMatch(/^M4,4h7v1h-7z/);
      update({ value: "rice" });
      expect(at(svg).getAttribute("aria-label"), "the next name").toBe("rice");
      expect(path(), "the next code").not.toBe(before);
    },
    status: "holds",
  },
  {
    id: "QRCode.value.too-long",
    says: "a value too long for a QR code at its level draws an empty square and does not throw",
    about: "prop value",
    fixture: code({ value: tooLong }),
    assert: ({ at, root }) => {
      expect(at(svg).querySelector("path"), "modules").toBeNull();
      expect(viewBoxOf({ at }), "the quiet zone alone").toBe(square(8));
      expect(computed(root, "width"), "its size").toBe("160px");
    },
    status: "holds",
  },
  {
    id: "QRCode.name.given",
    says: "aria-label and aria-labelledby name the image and not the root",
    about: "every part",
    fixture: code({ "aria-label": "Order tea", "aria-labelledby": "heading" }),
    assert: ({ at, root }) => {
      for (const [attribute, value] of [
        ["aria-label", "Order tea"],
        ["aria-labelledby", "heading"],
      ]) {
        expect(at(svg).getAttribute(attribute), `${attribute} on the image`).toBe(value);
        expect(root.hasAttribute(attribute), `${attribute} on the root`).toBe(false);
      }
    },
    status: "holds",
  },
  {
    id: "QRCode.errorCorrectionLevel.modules",
    says: "a higher level draws more modules for the same value",
    about: "prop errorCorrectionLevel",
    fixture: code({ value: "a".repeat(15), errorCorrectionLevel: "L", margin: 0 }),
    assert: ({ at, update }) => {
      expect(viewBoxOf({ at }), "L").toBe(square(21));
      update({ errorCorrectionLevel: "H" });
      expect(viewBoxOf({ at }), "H").toBe(square(29));
    },
    status: "holds",
  },
  {
    id: "QRCode.margin.quiet-zone",
    says: "the margin is a whole number of modules, never less than none, and 4 when it is no number",
    about: "prop margin",
    fixture: code(),
    assert: ({ at, update }) => {
      expect(viewBoxOf({ at }), "4 unless given").toBe(square(29));
      for (const [margin, side] of [
        [2.7, 25],
        [-3, 21],
        [Number.NaN, 29],
      ]) {
        update({ margin });
        expect(viewBoxOf({ at }), `margin={${margin}}`).toBe(square(side));
      }
    },
    status: "holds",
  },
  {
    id: "QRCode.logo.shown",
    says: "a logo stands over the middle of the code, and nothing does without one",
    about: "prop logo",
    fixture: code(),
    assert: ({ at, parts, root, update }) => {
      expect(parts(), "without one").not.toContain("logo");
      update({ logo: "Tea" });
      const whole = root.getBoundingClientRect();
      const middle = at(logo).getBoundingClientRect();
      expect(middle.width, "a quarter of the code").toBe(whole.width / 4);
      expect(middle.left - whole.left, "as far from the left").toBeCloseTo(
        whole.right - middle.right,
      );
      expect(middle.top - whole.top, "as from the top").toBeCloseTo(whole.bottom - middle.bottom);
    },
    status: "holds",
  },
  {
    id: "QRCode.logo.fits",
    says: "an image in the logo shows whole inside its place, whatever its size",
    about: "prop logo",
    fixture: code(),
    assert: async ({ at, update }) => {
      const inPicture = document.createElement("picture");
      const other = document.createElement("source");
      other.srcset = `${tallPicture().src} 1x`;
      inPicture.append(other, tallPicture());
      const bySet = document.createElement("img");
      bySet.srcset = other.srcset;
      for (const [where, drawing] of [
        ["on its own", tallPicture()],
        ["in a picture", inPicture],
        ["by its srcset alone", bySet],
      ] as const) {
        update({ logo: drawing });
        const place = at(logo);
        const image = place.querySelector("img");
        if (image === null) throw new Error("the logo has no image");
        await image.decode();
        expect(computed(image, "object-fit"), `its shape is kept ${where}`).toBe("contain");
        const [room, taken] = [place.getBoundingClientRect(), image.getBoundingClientRect()];
        expect(taken.width, `wide ${where}`).toBeLessThanOrEqual(room.width);
        expect(taken.height, `high ${where}`).toBeLessThanOrEqual(room.height);
        expect(taken.height, `it has a size ${where}`).toBeGreaterThan(0);
      }
    },
    status: "holds",
  },
  {
    id: "QRCode.variable.qr-logo-fit",
    says: "--qr-logo-fit is how an image fills the place of the logo",
    about: "variable --qr-logo-fit",
    fixture: code({ style: { "--qr-logo-fit": "cover" } }),
    assert: ({ at, update }) => {
      update({ logo: tallPicture() });
      const image = at(logo).querySelector("img");
      expect(image && computed(image, "object-fit")).toBe("cover");
    },
    status: "holds",
  },
  {
    id: "QRCode.color.modules",
    says: "color paints the dark modules, black unless given",
    about: "prop color",
    fixture: code(),
    assert: ({ at, update }) => {
      expect(computed(at(svg), "fill"), "without it").toBe("rgb(0, 0, 0)");
      update({ color: "rgb(1, 2, 3)" });
      expect(computed(at(svg), "fill"), "given").toBe("rgb(1, 2, 3)");
    },
    status: "holds",
  },
  {
    id: "QRCode.size.length",
    says: "size is the width and the height, 160 pixels unless given",
    about: "prop size",
    fixture: code(),
    assert: ({ root, update }) => {
      const box = () => [computed(root, "width"), computed(root, "height")];
      expect(box(), "unless given").toEqual(["160px", "160px"]);
      update({ size: "20rem" });
      expect(box(), "a length").toEqual(["320px", "320px"]);
    },
    status: "holds",
  },
  {
    id: "QRCode.variable.qr-size",
    says: "--qr-size is the width and the height",
    about: "variable --qr-size",
    fixture: code({ style: { "--qr-size": "99px" } }),
    assert: ({ root }) => {
      expect(computed(root, "width")).toBe("99px");
    },
    status: "holds",
  },
  {
    id: "QRCode.variable.qr-color",
    says: "--qr-color is the colour of the dark modules",
    about: "variable --qr-color",
    fixture: code({ style: { "--qr-color": "rgb(1, 2, 3)" } }),
    assert: ({ at }) => {
      expect(computed(at(svg), "fill")).toBe("rgb(1, 2, 3)");
    },
    status: "holds",
  },
  {
    id: "QRCode.encode-qr.matrix",
    says: "encodeQR gives the modules of the code that a QRCode draws",
    about: "export encodeQR",
    fixture: code({ margin: 0 }),
    assert: ({ at, exports }) => {
      const encodeQR = Reflect.get(exports, "encodeQR") as EncodeQR;
      const { matrix, size } = encodeQR("tea");
      expect(viewBoxOf({ at }), "the modules in a side").toBe(square(size));
      expect(matrix, "the rows").toHaveLength(size);
      expect(matrix[0]?.slice(0, 8), "the first finder pattern").toEqual([
        ...Array.from({ length: 7 }, () => true),
        false,
      ]);
    },
    status: "holds",
  },
];

export const qrCodeSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...entries,
    ...sharedSuite({
      component: "QRCode",
      reference,
      fixture: (props) => code({ logo: "Tea", ...props }),
      statuses: { ...layoutStatuses, "static classes": "holds" },
    }),
  ],
};
