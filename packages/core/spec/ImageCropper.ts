import { expect, vi } from "vite-plus/test";
import {
  computed,
  drawnUntil,
  exportedFunction,
  loadedOrFailed,
  testColours,
  unbuilt,
} from "#/spec/fixtures.ts";
import type {
  Children,
  ComponentName,
  ContractId,
  Fixture,
  FunctionEntry,
  FunctionSpec,
  Props,
  Reference,
  Rendered,
} from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";
import {
  type MemberEntry,
  memberSuite,
  onMember,
  outsideItsRoot,
  rootPromises,
} from "#/spec/system-props.ts";

const reference = {
  props: [
    "controller",
    "src",
    "crossOrigin",
    "aspectRatio",
    "resizable",
    "cropShape",
    "zoom",
    "defaultZoom",
    "minZoom",
    "maxZoom",
    "zoomStep",
    "rotation",
    "defaultRotation",
    "flip",
    "defaultFlip",
    "onZoomChange",
    "onRotationChange",
    "onFlipChange",
    "onCropChange",
    "withGrid",
    "withControls",
    "disabled",
  ],
  parts: [
    "root",
    "viewport",
    "image",
    "overlay",
    "resizeHandle",
    "grid",
    "gridLine",
    "controls",
    "zoomSlider",
  ],
  variables: [],
  exports: [
    "ImageCropperViewport",
    "ImageCropperImage",
    "ImageCropperControls",
    "createImageCropper",
  ],
  polymorphic: false,
} as const satisfies Reference;

type CropperEntry = FunctionEntry<typeof reference>;

const { salmon } = testColours;

const picture = (width: number, height: number) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="${width}" height="${height}" fill="#268bd2"/></svg>`,
  )}`;

const photo = picture(320, 160);

const cropper = (props: Props = {}, children?: Children): Fixture =>
  unbuilt("ImageCropper", { src: photo, w: 200, ...props }, children);

const everyPart: Props = { withGrid: true, withControls: true, resizable: true };

const viewport = { part: "viewport" } as const;
const image = { part: "image" } as const;
const overlay = { part: "overlay" } as const;
const slider = { part: "zoomSlider" } as const;

const thumbOf = ({ at }: Pick<Rendered, "at">) => {
  const thumb = at(slider).querySelector('[role="slider"]');
  if (thumb === null) throw new Error("the zoom slider has no thumb");
  return thumb;
};

const measured = async ({ at }: Pick<Rendered, "at">) => {
  await loadedOrFailed(at(image));
  await drawnUntil(
    () => at(overlay).getBoundingClientRect().width > 0,
    "the window of the cropper has no width",
  );
};

const windowSize = ({ at }: Rendered) => {
  const { width, height } = at(overlay).getBoundingClientRect();
  return [Math.round(width), Math.round(height)];
};

const shownAs = ({ at }: Pick<Rendered, "at">) => {
  const { a, b, c, d } = new DOMMatrix(computed(at(image), "transform"));
  return [a, b, c, d].map((value) => Math.round(value * 1000) / 1000 + 0);
};

const pressedOn = (element: Element, key: string, init: KeyboardEventInit = {}) =>
  element.dispatchEvent(
    new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init }),
  );

const pressed = (rendered: Pick<Rendered, "at">, key: string, init: KeyboardEventInit = {}) =>
  pressedOn(rendered.at(viewport), key, init);

const buttonNamed = (root: HTMLElement, name: string): HTMLButtonElement => {
  const button = root.querySelector<HTMLButtonElement>(`button[aria-label="${name}"]`);
  if (button === null) throw new Error(`The root holds no button named ${name}.`);
  return button;
};

const entries: readonly CropperEntry[] = [
  {
    id: "ImageCropper.src.fits",
    says: "src is the address of the image, which fits in a viewport as wide as the root, with an empty alt and no drag of its own",
    about: "prop src",
    fixture: cropper(),
    assert: async (rendered) => {
      await measured(rendered);
      const shown = rendered.at(image);
      expect(shown.getAttribute("src"), "src").toBe(photo);
      expect(shown.getAttribute("alt"), "alt").toBe("");
      expect(shown.getAttribute("draggable"), "draggable").toBe("false");
      const { width, height } = shown.getBoundingClientRect();
      expect([width, height], "its size").toEqual([200, 100]);
    },
    status: "holds",
  },
  {
    id: "ImageCropper.src.none",
    says: "with no src the viewport is there and no window is drawn over it",
    about: "prop src",
    fixture: cropper({ src: undefined }),
    assert: ({ at }) => {
      expect(at(viewport).getBoundingClientRect().width, "the viewport").toBe(200);
      expect(computed(at(overlay), "display"), "the window").toBe("none");
    },
    status: "holds",
  },
  {
    id: "ImageCropper.cross-origin.image",
    says: "crossOrigin is the crossorigin of the image, and none is written without it",
    about: "prop crossOrigin",
    fixture: cropper({ crossOrigin: "anonymous" }),
    assert: ({ at, update }) => {
      expect(at(image).getAttribute("crossorigin"), "given").toBe("anonymous");
      update({ crossOrigin: undefined });
      expect(at(image).hasAttribute("crossorigin"), "unset").toBe(false);
    },
    status: "holds",
  },
  {
    id: "ImageCropper.aspect-ratio.window",
    says: "aspectRatio shapes the viewport, and the window is the largest of that shape that the image fills",
    about: "prop aspectRatio",
    fixture: cropper({ aspectRatio: 1 }),
    assert: async (rendered) => {
      await measured(rendered);
      expect(windowSize(rendered), "at 1").toEqual([100, 100]);
      rendered.update({ aspectRatio: 2 });
      await vi.waitFor(() => expect(windowSize(rendered), "at 2").toEqual([200, 100]));
      expect(rendered.at(viewport).getBoundingClientRect().height, "the viewport").toBe(100);
    },
    status: "holds",
  },
  {
    id: "ImageCropper.resizable.handles",
    says: "resizable draws a handle of 24 pixels in each corner of the window, hidden from assistive technology, and writes data-resizable on the window and the resize keys on the viewport",
    about: "prop resizable",
    fixture: cropper({ resizable: true }),
    assert: async ({ at, all, parts, update }) => {
      const handles = all({ part: "resizeHandle" });
      await measured({ at });
      const { width, height } = handles[0].getBoundingClientRect();
      expect([width, height], "the size of one").toEqual([24, 24]);
      expect(
        handles.map((handle) => handle.dataset.corner),
        "their corners",
      ).toEqual(["top-left", "top-right", "bottom-left", "bottom-right"]);
      expect(
        handles.map((handle) => handle.getAttribute("aria-hidden")),
        "aria-hidden",
      ).toEqual(["true", "true", "true", "true"]);
      expect(at(overlay).hasAttribute("data-resizable"), "data-resizable").toBe(true);
      expect(at(viewport).getAttribute("aria-keyshortcuts"), "the keys").toBe("[ ]");
      update({ resizable: false });
      expect(parts(), "the parts without it").not.toContain("resizeHandle");
      expect(at(overlay).hasAttribute("data-resizable"), "without it").toBe(false);
      expect(at(viewport).hasAttribute("aria-keyshortcuts"), "the keys without it").toBe(false);
    },
    status: "holds",
  },
  {
    id: "ImageCropper.resizable.keys",
    says: "] and [ make a resizable window 10 pixels wider and narrower, 50 with Shift, and the arrow keys move it",
    about: "part resizeHandle",
    fixture: cropper({ resizable: true, aspectRatio: 1 }),
    assert: async (rendered) => {
      await measured(rendered);
      pressed(rendered, "{", { shiftKey: true });
      await vi.waitFor(() => expect(windowSize(rendered), "narrower").toEqual([50, 50]));
      pressed(rendered, "]");
      await vi.waitFor(() => expect(windowSize(rendered), "wider").toEqual([60, 60]));
      const from = rendered.at(overlay).getBoundingClientRect().left;
      pressed(rendered, "ArrowRight");
      await vi.waitFor(() =>
        expect(rendered.at(overlay).getBoundingClientRect().left - from, "moved").toBeCloseTo(
          10,
          1,
        ),
      );
    },
    status: "holds",
  },
  {
    id: "ImageCropper.crop-shape.circle",
    says: 'cropShape="circle" writes data-shape, and makes the window round and square whatever aspectRatio is',
    about: "prop cropShape",
    fixture: cropper({ aspectRatio: 2 }),
    assert: async (rendered) => {
      await measured(rendered);
      expect(rendered.at(overlay).dataset.shape, "unset").toBe("rectangle");
      rendered.update({ cropShape: "circle" });
      await vi.waitFor(() => expect(windowSize(rendered), "its size").toEqual([100, 100]));
      expect(rendered.at(overlay).dataset.shape, "data-shape").toBe("circle");
      expect(computed(rendered.at(overlay), "border-top-left-radius"), "its corners").toBe("50%");
    },
    status: "holds",
  },
  {
    id: "ImageCropper.zoom.held",
    says: "zoom is the scale of the image, and a zoom the app does not give back changes nothing",
    about: "prop zoom",
    fixture: cropper({ zoom: 2, withControls: true }),
    assert: async (rendered) => {
      await measured(rendered);
      expect(shownAs(rendered), "at 2").toEqual([2, 0, 0, 2]);
      pressed(rendered, "+");
      expect(shownAs(rendered), "refused").toEqual([2, 0, 0, 2]);
      rendered.update({ zoom: 3 });
      expect(shownAs(rendered), "at 3").toEqual([3, 0, 0, 3]);
    },
    status: "holds",
  },
  {
    id: "ImageCropper.default-zoom.first",
    says: "defaultZoom is the first zoom and the one Reset goes back to",
    about: "prop defaultZoom",
    fixture: cropper({ defaultZoom: 2, withControls: true }),
    assert: async (rendered) => {
      await measured(rendered);
      expect(shownAs(rendered), "first").toEqual([2, 0, 0, 2]);
      pressed(rendered, "+");
      await vi.waitFor(() => expect(shownAs(rendered), "zoomed").toEqual([2.1, 0, 0, 2.1]));
      buttonNamed(rendered.root, "Reset").click();
      await vi.waitFor(() => expect(shownAs(rendered), "reset").toEqual([2, 0, 0, 2]));
    },
    status: "holds",
  },
  {
    id: "ImageCropper.min-zoom.limit",
    says: "minZoom is the least zoom the slider and the keys reach, 1 unless given",
    about: "prop minZoom",
    fixture: cropper({ withControls: true }),
    assert: async (rendered) => {
      await measured(rendered);
      expect(thumbOf(rendered).ariaValueMin, "unset").toBe("1");
      pressed(rendered, "-");
      expect(shownAs(rendered), "at the limit").toEqual([1, 0, 0, 1]);
      rendered.update({ minZoom: 0.5 });
      expect(thumbOf(rendered).ariaValueMin, "given").toBe("0.5");
      pressed(rendered, "-");
      await vi.waitFor(() => expect(shownAs(rendered), "below 1").toEqual([0.9, 0, 0, 0.9]));
    },
    status: "holds",
  },
  {
    id: "ImageCropper.max-zoom.limit",
    says: "maxZoom is the greatest zoom the slider and the keys reach, 5 unless given",
    about: "prop maxZoom",
    fixture: cropper({ withControls: true, defaultZoom: 2 }),
    assert: async (rendered) => {
      await measured(rendered);
      expect(thumbOf(rendered).ariaValueMax, "unset").toBe("5");
      rendered.update({ maxZoom: 2.05 });
      pressed(rendered, "+");
      await vi.waitFor(() => expect(shownAs(rendered), "held").toEqual([2.05, 0, 0, 2.05]));
    },
    status: "holds",
  },
  {
    id: "ImageCropper.zoom-step.keys",
    says: "zoomStep is the step of the slider and of one press of + or -, 0.1 unless given",
    about: "prop zoomStep",
    fixture: cropper({ withControls: true, zoomStep: 0.5 }),
    assert: async (rendered) => {
      await measured(rendered);
      pressed(rendered, "+");
      await vi.waitFor(() => expect(shownAs(rendered), "one press").toEqual([1.5, 0, 0, 1.5]));
      pressedOn(thumbOf(rendered), "ArrowRight");
      await vi.waitFor(() => expect(shownAs(rendered), "the slider's").toEqual([2, 0, 0, 2]));
    },
    status: "holds",
  },
  {
    id: "ImageCropper.rotation.held",
    says: "rotation turns the image by that many degrees, and Rotate asks the app for a quarter turn back",
    about: "prop rotation",
    fixture: cropper({ rotation: 90, withControls: true }),
    assert: async (rendered) => {
      await measured(rendered);
      expect(shownAs(rendered), "at 90").toEqual([0, 1, -1, 0]);
      buttonNamed(rendered.root, "Rotate").click();
      expect(shownAs(rendered), "refused").toEqual([0, 1, -1, 0]);
      rendered.update({ rotation: 180 });
      expect(shownAs(rendered), "at 180").toEqual([-1, 0, 0, -1]);
    },
    status: "holds",
  },
  {
    id: "ImageCropper.default-rotation.first",
    says: "defaultRotation is the first rotation, and Rotate turns the image from there",
    about: "prop defaultRotation",
    fixture: cropper({ defaultRotation: 90, withControls: true }),
    assert: async (rendered) => {
      await measured(rendered);
      expect(shownAs(rendered), "first").toEqual([0, 1, -1, 0]);
      buttonNamed(rendered.root, "Rotate").click();
      await vi.waitFor(() => expect(shownAs(rendered), "turned").toEqual([1, 0, 0, 1]));
    },
    status: "holds",
  },
  {
    id: "ImageCropper.flip.held",
    says: "flip mirrors the image in the ways it names",
    about: "prop flip",
    fixture: cropper({ flip: { horizontal: true } }),
    assert: async (rendered) => {
      await measured(rendered);
      expect(shownAs(rendered), "horizontal").toEqual([-1, 0, 0, 1]);
      rendered.update({ flip: { vertical: true } });
      expect(shownAs(rendered), "vertical").toEqual([1, 0, 0, -1]);
    },
    status: "holds",
  },
  {
    id: "ImageCropper.default-flip.first",
    says: "defaultFlip is the first flip, and a press of a flip button turns its own way over",
    about: "prop defaultFlip",
    fixture: cropper({ defaultFlip: { horizontal: true }, withControls: true }),
    assert: async (rendered) => {
      await measured(rendered);
      expect(shownAs(rendered), "first").toEqual([-1, 0, 0, 1]);
      buttonNamed(rendered.root, "Flip vertical").click();
      await vi.waitFor(() => expect(shownAs(rendered), "both").toEqual([-1, 0, 0, -1]));
      buttonNamed(rendered.root, "Flip horizontal").click();
      await vi.waitFor(() => expect(shownAs(rendered), "vertical").toEqual([1, 0, 0, -1]));
    },
    status: "holds",
  },
  {
    id: "ImageCropper.on-zoom-change.asked",
    says: "onZoomChange is called with each zoom asked for, held within the limits",
    about: "prop onZoomChange",
    fixture: cropper({ zoom: 2, maxZoom: 2.05 }),
    assert: async (rendered) => {
      const onZoomChange = vi.fn();
      rendered.update({ onZoomChange });
      await measured(rendered);
      pressed(rendered, "-");
      await Promise.resolve();
      pressed(rendered, "+");
      expect(onZoomChange.mock.calls, "the calls").toEqual([[1.9], [2.05]]);
    },
    status: "holds",
  },
  {
    id: "ImageCropper.on-rotation-change.asked",
    says: "onRotationChange is called with the rotation in degrees that a press asks for",
    about: "prop onRotationChange",
    fixture: cropper({ withControls: true }),
    assert: ({ root, update }) => {
      const onRotationChange = vi.fn();
      update({ onRotationChange });
      buttonNamed(root, "Rotate").click();
      expect(onRotationChange.mock.calls, "the calls").toEqual([[-90]]);
    },
    status: "holds",
  },
  {
    id: "ImageCropper.on-flip-change.asked",
    says: "onFlipChange is called with both ways of the flip that a press asks for",
    about: "prop onFlipChange",
    fixture: cropper({ withControls: true }),
    assert: ({ root, update }) => {
      const onFlipChange = vi.fn();
      update({ onFlipChange });
      buttonNamed(root, "Flip horizontal").click();
      expect(onFlipChange.mock.calls, "the calls").toEqual([
        [{ horizontal: true, vertical: false }],
      ]);
    },
    status: "holds",
  },
  {
    id: "ImageCropper.on-crop-change.rectangle",
    says: "onCropChange is called with the cropped rectangle in pixels of the image file and in percent, as the image is measured and at each change",
    about: "prop onCropChange",
    fixture: cropper({ aspectRatio: 1, src: undefined }),
    assert: async (rendered) => {
      const onCropChange = vi.fn();
      rendered.update({ onCropChange });
      rendered.update({ src: photo });
      await loadedOrFailed(rendered.at(image));
      await vi.waitFor(() =>
        expect(onCropChange.mock.calls, "measured").toEqual([
          [
            {
              pixels: { x: 80, y: 0, width: 160, height: 160, rotation: 0 },
              percent: { x: 25, y: 0, width: 50, height: 100, rotation: 0 },
            },
          ],
        ]),
      );
      pressed(rendered, "ArrowRight", { shiftKey: true });
      await vi.waitFor(() =>
        expect(onCropChange.mock.lastCall?.[0].pixels, "moved").toMatchObject({ x: 0, y: 0 }),
      );
    },
    status: "holds",
  },
  {
    id: "ImageCropper.with-grid.lines",
    says: "withGrid draws two lines each way over the window, hidden from assistive technology",
    about: "prop withGrid",
    fixture: cropper({ withGrid: true }),
    assert: ({ at, all, parts, update }) => {
      expect(at({ part: "grid" }).getAttribute("aria-hidden"), "aria-hidden").toBe("true");
      expect(
        all({ part: "gridLine" }).map(({ dataset }) => [dataset.orientation, dataset.position]),
        "the lines",
      ).toEqual([
        ["vertical", "1"],
        ["vertical", "2"],
        ["horizontal", "1"],
        ["horizontal", "2"],
      ]);
      update({ withGrid: false });
      expect(parts(), "the parts without it").not.toContain("grid");
    },
    status: "holds",
  },
  {
    id: "ImageCropper.grid.thirds",
    says: "the lines of the grid stand at a third and two thirds of the window",
    about: "part gridLine",
    fixture: cropper({ withGrid: true, aspectRatio: 1 }),
    assert: async (rendered) => {
      await measured(rendered);
      const box = rendered.at(overlay).getBoundingClientRect();
      const at = rendered.all({ part: "gridLine" }).map((line) => {
        const { left, top } = line.getBoundingClientRect();
        const isVertical = line.dataset.orientation === "vertical";
        return Math.round(isVertical ? left - box.left : top - box.top);
      });
      expect(at, "from the edge, of 100").toEqual([33, 67, 33, 67]);
    },
    status: "holds",
  },
  {
    id: "ImageCropper.with-controls.buttons",
    says: "withControls shows, under the viewport, buttons named Rotate, Flip horizontal, Flip vertical and Reset, and a slider named Zoom that reads the zoom",
    about: "prop withControls",
    fixture: cropper({ withControls: true, zoom: 1.5 }),
    assert: ({ root, at, parts, update }) => {
      const controls = at({ part: "controls" });
      expect(
        [...controls.querySelectorAll('button, [role="slider"]')].map((child) => child.ariaLabel),
        "their names",
      ).toEqual(["Rotate", "Flip horizontal", "Flip vertical", "Zoom", "Reset"]);
      expect(controls.previousElementSibling, "what is above").toBe(at(viewport));
      expect(thumbOf({ at }).ariaValueText, "the zoom read").toBe("1.5×");
      update({ withControls: false });
      expect(parts(), "the parts without it").not.toContain("controls");
      expect(root.querySelector("button"), "a button without it").toBeNull();
    },
    status: "holds",
  },
  {
    id: "ImageCropper.disabled.still",
    says: "disabled takes the viewport out of the tab order, disables the controls and the slider, draws no handle, takes no key and lets a finger scroll the page over it",
    about: "prop disabled",
    fixture: cropper({ disabled: true, ...everyPart }),
    assert: async (rendered) => {
      const { root, at, parts, update } = rendered;
      await measured(rendered);
      expect(root.hasAttribute("data-disabled"), "data-disabled").toBe(true);
      expect(at(viewport).hasAttribute("tabindex"), "tabindex").toBe(false);
      expect(at(viewport).getAttribute("aria-disabled"), "aria-disabled").toBe("true");
      expect(root.querySelectorAll("button:not(:disabled)").length).toBe(0);
      expect(thumbOf(rendered).ariaDisabled, "the slider").toBe("true");
      expect(thumbOf(rendered).getAttribute("tabindex"), "its tab stop").toBe("-1");
      expect(parts(), "the parts").not.toContain("resizeHandle");
      expect(computed(at(viewport), "touch-action"), "touch-action").toBe("auto");
      pressed(rendered, "+");
      expect(shownAs(rendered), "after a key").toEqual([1, 0, 0, 1]);
      update({ disabled: false });
      expect(at(viewport).getAttribute("tabindex"), "enabled").toBe("0");
      expect(computed(at(viewport), "touch-action"), "touch-action, enabled").toBe("none");
      expect(at(viewport).hasAttribute("aria-disabled"), "aria-disabled, enabled").toBe(false);
      expect(buttonNamed(root, "Rotate").disabled, "a button, enabled").toBe(false);
    },
    status: "holds",
  },
  {
    id: "ImageCropper.viewport.group",
    says: "the viewport is a tab stop, a group named Image cropper, and an aria-label given to ImageCropper.Viewport names it",
    about: "part viewport",
    fixture: cropper({}, [
      unbuilt("ImageCropper.Viewport", { "aria-label": "Your photo" }, [
        unbuilt("ImageCropper.Image", {}),
      ]),
    ]),
    assert: ({ at, update }) => {
      const read = () =>
        ["role", "tabindex", "aria-label"].map((name) => at(viewport).getAttribute(name));
      expect(read(), "named").toEqual(["group", "0", "Your photo"]);
      update({ "aria-label": undefined }, 1);
      expect(read(), "unnamed").toEqual(["group", "0", "Image cropper"]);
    },
    status: "holds",
  },
  {
    id: "ImageCropper.children.layout",
    says: "children lay the parts out in the order they are written, in place of the usual one",
    about: "export ImageCropperViewport",
    fixture: cropper({ withControls: true }, [
      unbuilt("ImageCropper.Controls", {}),
      unbuilt("ImageCropper.Viewport", {}, [unbuilt("ImageCropper.Image", {})]),
    ]),
    assert: async (rendered) => {
      await measured(rendered);
      expect([...rendered.root.children], "in order").toEqual([
        rendered.at({ part: "controls" }),
        rendered.at(viewport),
      ]);
    },
    status: "holds",
  },
  {
    id: "ImageCropper.image.own",
    says: "a src and an alt given to ImageCropper.Image win over the ImageCropper's src and the empty alt",
    about: "export ImageCropperImage",
    fixture: cropper({ aspectRatio: 1 }, [
      unbuilt("ImageCropper.Viewport", {}, [
        unbuilt("ImageCropper.Image", { src: picture(100, 100), alt: "A tea house" }),
      ]),
    ]),
    assert: async (rendered) => {
      await measured(rendered);
      expect(rendered.at(image).getAttribute("alt"), "alt").toBe("A tea house");
      expect(windowSize(rendered), "a square image fills it").toEqual([200, 200]);
    },
    status: "holds",
  },
  {
    id: "ImageCropper.controls.own",
    says: "children given to ImageCropper.Controls stand in place of its buttons and its slider",
    about: "export ImageCropperControls",
    fixture: cropper({}, [
      unbuilt("ImageCropper.Viewport", {}, [unbuilt("ImageCropper.Image", {})]),
      unbuilt("ImageCropper.Controls", {}, "Pinch to zoom"),
    ]),
    assert: ({ at, parts }) => {
      const controls = at({ part: "controls" });
      expect(controls.textContent, "the text").toBe("Pinch to zoom");
      expect(controls.querySelector("button"), "a button").toBeNull();
      expect(parts(), "the parts").not.toContain("zoomSlider");
    },
    status: "holds",
  },
  {
    id: "ImageCropper.controller.drives",
    says: "controller takes what createImageCropper returned, whose options then win over the props of the same names",
    about: "prop controller",
    fixture: unbuilt("Box", {}, "Content"),
    assert: ({ beside, container, exports, inside }) => {
      const create = exportedFunction(exports, "createImageCropper");
      const controller = inside(() => create({ defaultZoom: 3, cropShape: "circle" }));
      beside(cropper({ controller, zoom: 2, cropShape: "rectangle" }));
      const shown = container.ownerDocument.querySelector("img");
      if (shown === null) throw new Error("The page shows no image.");
      const { a } = new DOMMatrix(computed(shown, "transform"));
      expect(a, "its zoom").toBe(3);
      expect(shown.nextElementSibling?.getAttribute("data-shape"), "its shape").toBe("circle");
    },
    status: "holds",
  },
  {
    id: "ImageCropper.create.reads",
    says: "createImageCropper gives the zoom, the rotation and the flip it starts with, and what was asked for as soon as it is asked, held within the limits",
    about: "export createImageCropper",
    fixture: unbuilt("Box", {}, "Content"),
    assert: ({ exports, inside }) => {
      const create = exportedFunction(exports, "createImageCropper");
      const cropped = Object(inside(() => create({ defaultRotation: 90, maxZoom: 2 })));
      const read = (name: string, ...given: unknown[]) => Reflect.get(cropped, name)(...given);
      expect([read("getZoom"), read("getRotation"), read("getFlip")], "first").toEqual([
        1,
        90,
        { horizontal: false, vertical: false },
      ]);
      read("zoomBy", 4);
      read("rotateBy", 90);
      read("flipVertical");
      expect([read("getZoom"), read("getRotation"), read("getFlip")], "asked").toEqual([
        2,
        180,
        { horizontal: false, vertical: true },
      ]);
      expect(read("getCropData"), "the crop with no image").toBeNull();
    },
    status: "holds",
  },
  {
    id: "ImageCropper.overlay.colour",
    says: "--image-cropper-overlay-color on the root paints what is outside the window",
    about: "part overlay",
    fixture: cropper({ style: { "--image-cropper-overlay-color": salmon } }),
    assert: ({ at }) => {
      expect(computed(at(overlay), "box-shadow"), "the shade").toContain(salmon);
    },
    status: "holds",
  },
  {
    id: "ImageCropper.aria.violations",
    says: "every part together has no accessibility violation",
    about: "every part",
    fixture: cropper(everyPart),
    assert: async (rendered) => {
      await measured(rendered);
      expect(await rendered.axe(), "axe").toEqual([]);
    },
    status: "holds",
  },
];

const { renderRoot: _renderRoot, vars: _vars, ...stateless } = layoutStatuses;

const statuses = {
  ...stateless,
  "static classes": "holds",
  "static varsResolver": undefined,
} as const;

const aMember = {
  props: [],
  parts: ["root"],
  variables: [],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

const members = ["ImageCropperViewport", "ImageCropperImage", "ImageCropperControls"] as const;

type Member = (typeof members)[number];

const parted = (name: Member, given: Props): Fixture => {
  const propsOf = (member: Member) => (member === name ? given : {});
  return cropper({ withGrid: true, resizable: true }, [
    unbuilt("ImageCropperViewport", propsOf("ImageCropperViewport"), [
      unbuilt("ImageCropperImage", propsOf("ImageCropperImage")),
    ]),
    unbuilt("ImageCropperControls", propsOf("ImageCropperControls")),
  ]);
};

const memberParts: Readonly<Record<Member, readonly string[]>> = {
  ImageCropperViewport: ["root", "overlay", "grid", "gridLine", "resizeHandle"],
  ImageCropperImage: ["root"],
  ImageCropperControls: ["root", "zoomSlider"],
};

function memberEntries(name: Member): MemberEntry[] {
  const part = name.slice("ImageCropper".length).toLowerCase();
  const suite = memberSuite({
    component: name satisfies ComponentName,
    id: (area) => `ImageCropper.${part}-${area}` as ContractId,
    reference: { ...aMember, parts: memberParts[name] },
    fixture: (props) => parted(name, props),
    statuses,
  });
  return [
    ...suite.map((entry) => onMember(name, members, entry)),
    outsideItsRoot(
      name,
      `ImageCropper.${name.slice("ImageCropper".length)}`,
      "ImageCropper",
      `ImageCropper.${part}-context.outside` as ContractId,
    ),
  ];
}

export const imageCropperSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...entries,
    ...sharedSuite({
      component: "ImageCropper",
      reference,
      fixture: (props) => cropper({ ...everyPart, ...props }),
      statuses,
    }),
    ...rootPromises<typeof reference>("ImageCropper", (props) =>
      unbuilt("ImageCropper", { src: photo, ...props }),
    ),
    ...members.flatMap(memberEntries),
  ],
};
