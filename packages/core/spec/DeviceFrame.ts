import { expect } from "vite-plus/test";
import { computed, painted, unbuilt, unbuiltButton } from "#/spec/fixtures.ts";
import type { AnyNode, FunctionSpec, Props, Reference, Rendered } from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

const reference = {
  props: ["device", "orientation", "address", "camera", "colorScheme"],
  parts: ["root", "frame", "bar", "tool", "field", "address", "screen", "camera"],
  variables: ["--df-ratio"],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

const box = (props: Props = {}) => unbuilt("Box", props);

const framed = (props: Props = {}, ...children: AnyNode[]) =>
  unbuilt("DeviceFrame", { w: 320, ...props }, children);

const withText = (props: Props = {}) => unbuilt("DeviceFrame", props, "Content");

const inTheBrowser = (props: Props = {}) =>
  withText({ device: "browser", address: "example.com", ...props });

const sizeOf = (element: Element) => {
  const { width, height } = element.getBoundingClientRect();
  return [Math.round(width), Math.round(height)];
};

const frameSize = ({ at }: Rendered) => sizeOf(at({ part: "frame" }));

const drawn = ({ all }: Rendered, part: "bar" | "camera") => all({ part }).length;

const cornerOf = ({ at }: Rendered) =>
  Number.parseFloat(computed(at({ part: "frame" }), "border-top-left-radius"));

export const deviceFrameSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "DeviceFrame",
      reference,
      fixture: inTheBrowser,
      otherPartsWith: { device: "phone" },
      statuses: { ...layoutStatuses, "static classes": "holds" },
    }),
    ...rootPromises<typeof reference>("DeviceFrame", withText),
    {
      id: "DeviceFrame.device.shape",
      says: "the frame and its buttons are as wide as the root, and the frame keeps the shape of its device, a phone unless given",
      about: "prop device",
      fixture: framed(),
      assert: (rendered) => {
        expect(frameSize(rendered), "no device").toEqual([315, 664]);
        rendered.update({ device: "android" });
        expect(frameSize(rendered), "android").toEqual([315, 664]);
        rendered.update({ device: "tablet" });
        expect(frameSize(rendered), "tablet").toEqual([315, 419]);
        rendered.update({ device: "browser" });
        expect(frameSize(rendered), "browser").toEqual([320, 200]);
      },
      status: "holds",
    },
    {
      id: "DeviceFrame.device.bar",
      says: "only a browser has a bar above its screen",
      about: "part bar",
      fixture: framed(),
      assert: (rendered) => {
        expect(drawn(rendered, "bar"), "phone").toBe(0);
        rendered.update({ device: "tablet" });
        expect(drawn(rendered, "bar"), "tablet").toBe(0);
        rendered.update({ device: "browser" });
        const bar = rendered.at({ part: "bar" }).getBoundingClientRect();
        const screen = rendered.at({ part: "screen" }).getBoundingClientRect();
        expect(screen.top, "the screen starts where the bar ends").toBeCloseTo(bar.bottom, 1);
      },
      status: "holds",
    },
    {
      id: "DeviceFrame.orientation.turns",
      says: "landscape turns a phone and a tablet on their side and leaves a browser as it is",
      about: "prop orientation",
      fixture: framed({ orientation: "landscape" }),
      assert: (rendered) => {
        expect(frameSize(rendered), "phone").toEqual([320, 152]);
        rendered.update({ device: "tablet" });
        expect(frameSize(rendered), "tablet").toEqual([320, 240]);
        rendered.update({ device: "browser" });
        expect(frameSize(rendered), "browser").toEqual([320, 200]);
      },
      status: "holds",
    },
    {
      id: "DeviceFrame.ratio.from-the-variable",
      says: "--df-ratio given through vars is the width of the frame over its height, over the device's",
      about: "variable --df-ratio",
      fixture: framed({ vars: () => ({ root: { "--df-ratio": "2" } }) }),
      assert: (rendered) => {
        expect(frameSize(rendered), "the frame").toEqual([317, 159]);
        const corner = cornerOf(rendered);
        rendered.update({ vars: () => ({ root: { "--df-ratio": "4 / 2" } }) });
        expect(frameSize(rendered), "written as a ratio").toEqual([317, 159]);
        expect(cornerOf(rendered), "its corners").toBeCloseTo(corner, 1);
      },
      status: "holds",
    },
    {
      id: "DeviceFrame.frame.scales",
      says: "the corners of the frame grow with its width, and a phone turned on its side keeps them",
      about: "part frame",
      fixture: framed({ w: 190 }),
      assert: (rendered) => {
        const narrow = cornerOf(rendered);
        rendered.update({ w: 380 });
        expect(cornerOf(rendered), "twice as wide").toBeCloseTo(narrow * 2, 0);
        rendered.update({ w: 401, orientation: "landscape" });
        expect(cornerOf(rendered), "as high as the first was wide").toBeCloseTo(narrow, 0);
      },
      status: "holds",
    },
    {
      id: "DeviceFrame.device.android",
      says: "an Android phone has tighter corners and a thinner edge around its screen than a phone, and the same cameras",
      about: "prop device",
      fixture: framed(),
      assert: (rendered) => {
        const edge = () =>
          rendered.at({ part: "screen" }).getBoundingClientRect().left -
          rendered.at({ part: "frame" }).getBoundingClientRect().left;
        const phone = { corner: cornerOf(rendered), edge: edge() };
        rendered.update({ device: "android" });
        expect(cornerOf(rendered), "its corners").toBeLessThan(phone.corner);
        expect(edge(), "its edge").toBeLessThan(phone.edge);
        const camera = () => sizeOf(rendered.at({ part: "camera" }));
        expect(camera(), "no camera given").toEqual([16, 16]);
        rendered.update({ camera: "pill" });
        expect(camera(), "pill").toEqual([93, 27]);
        rendered.update({ camera: "none" });
        expect(drawn(rendered, "camera"), "none").toBe(0);
      },
      status: "holds",
    },
    {
      id: "DeviceFrame.camera.kinds",
      says: "a phone has a round camera, pill makes it wide and none takes it away",
      about: "prop camera",
      fixture: framed(),
      assert: (rendered) => {
        const camera = () => sizeOf(rendered.at({ part: "camera" }));
        expect(camera(), "no camera given").toEqual([16, 16]);
        rendered.update({ camera: "pill" });
        expect(camera(), "pill").toEqual([93, 27]);
        rendered.update({ camera: "none" });
        expect(drawn(rendered, "camera"), "none").toBe(0);
      },
      status: "holds",
    },
    {
      id: "DeviceFrame.camera.phone-only",
      says: "a tablet and a browser have no camera, whatever camera says",
      about: "prop camera",
      fixture: framed({ camera: "pill", device: "tablet" }),
      assert: (rendered) => {
        expect(drawn(rendered, "camera"), "tablet").toBe(0);
        rendered.update({ device: "browser" });
        expect(drawn(rendered, "camera"), "browser").toBe(0);
      },
      status: "holds",
    },
    {
      id: "DeviceFrame.camera.place",
      says: "the camera is in the middle of the top edge, and of the start edge in landscape, on the other side in right to left",
      about: "part camera",
      fixture: framed(),
      assert: (rendered) => {
        const gaps = () => {
          const frame = rendered.at({ part: "frame" }).getBoundingClientRect();
          const camera = rendered.at({ part: "camera" }).getBoundingClientRect();
          return {
            left: camera.left - frame.left,
            right: frame.right - camera.right,
            top: camera.top - frame.top,
            bottom: frame.bottom - camera.bottom,
          };
        };
        const upright = gaps();
        expect(upright.left, "upright").toBeCloseTo(upright.right, 0);
        expect(upright.top, "upright, near the top").toBeLessThan(40);
        rendered.update({ orientation: "landscape" });
        const turned = gaps();
        expect(Math.abs(turned.top - turned.bottom), "landscape, within a pixel").toBeLessThan(1);
        expect(turned.left, "landscape, near the start").toBeLessThan(40);
        rendered.update({ dir: "rtl" });
        expect(gaps().right, "right to left").toBeCloseTo(turned.left, 0);
      },
      status: "holds",
    },
    {
      id: "DeviceFrame.camera.takes-no-press",
      says: "a press on the camera reaches the content under it",
      about: "part camera",
      fixture: framed({}, box({ h: "100%" })),
      assert: ({ at }) => {
        const { left, top, width, height } = at({ part: "camera" }).getBoundingClientRect();
        const pressed = document.elementFromPoint(left + width / 2, top + height / 2);
        expect(pressed, "the element under the middle").toBe(
          at({ part: "screen" }).firstElementChild,
        );
      },
      status: "holds",
    },
    {
      id: "DeviceFrame.tool.room",
      says: "a narrow browser draws fewer tools, so the address keeps room, and its text stays 10 pixels high or more",
      about: "part tool",
      fixture: framed({ device: "browser", address: "example.com", w: 800 }),
      assert: (rendered) => {
        const shown = () =>
          rendered.all({ part: "tool" }).filter((tool) => computed(tool, "display") !== "none");
        const textHeight = () =>
          Number.parseFloat(computed(rendered.at({ part: "address" }), "font-size"));
        expect(shown().length, "wide").toBe(9);
        rendered.update({ w: 240 });
        expect(shown().length, "narrow").toBe(5);
        expect(textHeight(), "the text").toBe(10);
        rendered.update({ address: "a-longer-name.example.com/with/a/path" });
        const [address = 0] = sizeOf(rendered.at({ part: "address" }));
        expect(address, "the address").toBeGreaterThan(240 / 4);
      },
      status: "holds",
    },
    {
      id: "DeviceFrame.tool.turns",
      says: "the two arrows and the sidebar point the other way in right to left",
      about: "part tool",
      fixture: framed({ device: "browser", w: 800 }),
      assert: (rendered) => {
        const turned = () =>
          rendered.all({ part: "tool" }).filter((tool) => computed(tool, "transform") !== "none");
        expect(turned().length, "left to right").toBe(0);
        rendered.update({ dir: "rtl" });
        expect(turned().length, "right to left").toBe(3);
      },
      status: "holds",
    },
    {
      id: "DeviceFrame.tool.inside",
      says: "the tools of a browser as small as a thumbnail stay inside it, and its address keeps room",
      about: "part tool",
      fixture: framed({ device: "browser", address: "example.com", w: 120 }),
      assert: ({ at, all }) => {
        const end = at({ part: "frame" }).getBoundingClientRect().right;
        for (const tool of all({ part: "tool" })) {
          expect(tool.getBoundingClientRect().right, "a tool").toBeLessThan(end);
        }
        const [field = 0] = sizeOf(at({ part: "field" }));
        expect(field, "the field").toBeGreaterThan(40);
      },
      status: "holds",
    },
    {
      id: "DeviceFrame.bar.thumbnail",
      says: "the bar of a browser shrinks with a thumbnail, so most of the window stays for the content",
      about: "part bar",
      fixture: framed({ device: "browser", address: "example.com" }),
      assert: ({ at, update }) => {
        for (const w of [48, 60, 120]) {
          update({ w });
          const { top, bottom, height } = at({ part: "frame" }).getBoundingClientRect();
          const bar = at({ part: "bar" }).getBoundingClientRect().bottom;
          expect(bar - top, `the bar at ${w}`).toBeLessThan(height / 2);
          const screen = at({ part: "screen" }).getBoundingClientRect().bottom;
          expect(screen, `the screen at ${w}`).toBeLessThanOrEqual(bottom);
        }
      },
      status: "holds",
    },
    {
      id: "DeviceFrame.frame.stretched",
      says: "the frame keeps the shape of its device in a root that is a flex or a grid box with an `h`",
      about: "part frame",
      fixture: framed({ orientation: "landscape", h: 400 }),
      assert: (rendered) => {
        for (const display of ["flex", "grid"]) {
          rendered.update({ display });
          expect(frameSize(rendered), display).toEqual([320, 152]);
        }
      },
      status: "holds",
    },
    {
      id: "DeviceFrame.root.no-overflow",
      says: "no device makes the element around it scroll, upright or on its side, in either direction of text",
      about: "part root",
      fixture: framed({ w: "100%" }),
      assert: (rendered) => {
        const around = rendered.root.parentElement;
        if (around === null) throw new Error("the frame is in an element");
        around.style.overflow = "auto";
        const moved = () => {
          around.scrollTo(-9, 9);
          const left = around.scrollLeft;
          around.scrollTo(9, 9);
          return [left, around.scrollLeft, around.scrollTop];
        };
        for (const width of [111, 153, 301, 109.48, 574]) {
          around.style.width = `${width}px`;
          for (const device of ["phone", "android", "tablet", "browser"]) {
            for (const orientation of ["portrait", "landscape"]) {
              for (const dir of ["ltr", "rtl"]) {
                rendered.update({ device, orientation, dir });
                expect(moved(), `${device}, ${orientation}, ${dir}, ${width}`).toEqual([0, 0, 0]);
              }
            }
          }
        }
      },
      status: "holds",
    },
    {
      id: "DeviceFrame.camera.forced-colors",
      says: "under forced colours the camera keeps an outline, in an engine that forces colours",
      about: "part camera",
      fixture: framed(),
      media: { forcedColors: true },
      assert: ({ root, at }) => {
        const camera = at({ part: "camera" });
        expect(computed(camera, "border-top-width"), "width").toBe("1px");
        if (!CSS.supports("forced-color-adjust", "none")) return;
        expect(computed(camera, "border-top-color"), "colour").toBe(
          painted(root, "CanvasText", "light", "color"),
        );
      },
      status: "holds",
    },
    {
      id: "DeviceFrame.address.beside-the-lock",
      says: "the address stays beside its lock in an app whose stylesheet makes every svg a block",
      about: "part field",
      fixture: framed({ device: "browser", address: "example.com" }),
      assert: ({ root, at }) => {
        const heightOfField = () => sizeOf(at({ part: "field" }))[1];
        const before = heightOfField();
        const sheet = document.createElement("style");
        sheet.textContent = "svg { display: block; vertical-align: middle }";
        root.append(sheet);
        expect(heightOfField(), "its height").toBe(before);
        sheet.remove();
      },
      status: "holds",
    },
    {
      id: "DeviceFrame.address.text",
      says: "address is the text of the bar, and a bar with none is as high",
      about: "prop address",
      fixture: framed({ device: "browser", address: "example.com" }),
      assert: (rendered) => {
        const bar = () => sizeOf(rendered.at({ part: "bar" }));
        expect(rendered.at({ part: "address" }).textContent, "text").toBe("example.com");
        const withAddress = bar();
        rendered.update({ address: undefined });
        expect(rendered.at({ part: "address" }).textContent, "no address").toBe("");
        expect(bar(), "the bar with no address").toEqual(withAddress);
      },
      status: "holds",
    },
    {
      id: "DeviceFrame.color-scheme.own",
      says: "colorScheme gives the frame and its content a scheme of their own, and the page's without one",
      about: "prop colorScheme",
      fixture: framed(),
      assert: (rendered) => {
        const colors = () => [
          computed(rendered.at({ part: "frame" }), "background-color"),
          computed(rendered.at({ part: "screen" }), "background-color"),
        ];
        const own = colors();
        rendered.update({ colorScheme: "light" });
        const light = colors();
        rendered.update({ colorScheme: "dark" });
        const dark = colors();
        expect(dark[0], "frame").not.toBe(light[0]);
        expect(dark[1], "screen").not.toBe(light[1]);
        expect([light, dark], "the page's is one of the two").toContainEqual(own);
        expect(computed(rendered.at({ part: "screen" }), "color-scheme"), "controls in it").toBe(
          "dark",
        );
      },
      status: "holds",
    },
    {
      id: "DeviceFrame.children.media",
      says: "an img or a video covers the screen, and keeps its own style",
      about: "part screen",
      fixture: framed(
        {},
        box({ component: "img" }),
        box({ component: "video", style: { "object-fit": "contain" } }),
      ),
      assert: ({ at }) => {
        const screen = at({ part: "screen" });
        const [image, video] = [...screen.children] as HTMLElement[];
        if (image === undefined || video === undefined) throw new Error("two children render");
        expect(sizeOf(image), "the image").toEqual([screen.clientWidth, screen.clientHeight]);
        expect(computed(image, "object-fit"), "the image").toBe("cover");
        expect(computed(video, "object-fit"), "the video").toBe("contain");
      },
      status: "holds",
    },
    {
      id: "DeviceFrame.children.image-fit",
      says: "an Image keeps the fit it is given, and covers the screen without one",
      about: "part screen",
      fixture: framed({}, unbuilt("Image", { fit: "contain" }), unbuilt("Image", {})),
      assert: ({ at }) => {
        expect(
          [...at({ part: "screen" }).children].map((child) => computed(child, "object-fit")),
          "with fit, without",
        ).toEqual(["contain", "cover"]);
      },
      status: "holds",
    },
    {
      id: "DeviceFrame.children.hidden-media",
      says: "a hidden img or video of the app's own stays hidden and takes no room",
      about: "part screen",
      fixture: framed(),
      assert: ({ at }) => {
        const screen = at({ part: "screen" });
        for (const tag of ["img", "video"]) {
          const media = document.createElement(tag);
          screen.append(media);
          expect(sizeOf(media), `${tag}, shown`).toEqual([screen.clientWidth, screen.clientHeight]);
          media.hidden = true;
          expect(sizeOf(media), `${tag}, hidden`).toEqual([0, 0]);
          media.remove();
        }
      },
      status: "holds",
    },
    {
      id: "DeviceFrame.children.under-the-camera",
      says: "content with a z-index stays under the camera",
      about: "part camera",
      fixture: framed({}, box({ h: "100%", style: { position: "relative", "z-index": "5" } })),
      assert: ({ at }) => {
        const camera = at({ part: "camera" });
        camera.style.pointerEvents = "auto";
        const { left, top, width, height } = camera.getBoundingClientRect();
        expect(
          document.elementFromPoint(left + width / 2, top + height / 2),
          "the element on top",
        ).toBe(camera);
      },
      status: "holds",
    },
    {
      id: "DeviceFrame.children.placed",
      says: "content placed by position: absolute or fixed is as wide as the screen, starts at its top and scrolls with it",
      about: "part screen",
      fixture: framed(
        {},
        box({ h: 10, style: { position: "absolute", inset: "0 0 auto" } }),
        box({ h: 10, style: { position: "fixed", inset: "0 0 auto" } }),
        box({ h: 2000 }),
      ),
      assert: ({ at }) => {
        const screen = at({ part: "screen" });
        const placed = () =>
          [...screen.children].slice(0, 2).map((child) => {
            const { top, width } = child.getBoundingClientRect();
            return [Math.round(top - screen.getBoundingClientRect().top), Math.round(width)];
          });
        expect(placed(), "at first").toEqual([
          [0, screen.clientWidth],
          [0, screen.clientWidth],
        ]);
        screen.scrollTop = 100;
        expect(placed(), "scrolled").toEqual([
          [-100, screen.clientWidth],
          [-100, screen.clientWidth],
        ]);
      },
      status: "holds",
    },
    {
      id: "DeviceFrame.children.scrolls",
      says: "content higher than the screen scrolls in it and leaves the frame its shape",
      about: "part screen",
      fixture: framed({ device: "browser" }, box({ h: 900 })),
      assert: (rendered) => {
        const screen = rendered.at({ part: "screen" });
        expect(frameSize(rendered), "the frame").toEqual([320, 200]);
        screen.scrollTop = 100;
        expect(screen.scrollTop, "scrolled").toBe(100);
      },
      status: "holds",
    },
    {
      id: "DeviceFrame.focus.ring",
      says: "a screen that has the keyboard's focus rings the frame, where no content covers it, and a control in the screen does not",
      about: "part frame",
      fixture: framed({ attributes: { screen: { tabindex: 0 } } }, unbuiltButton({})),
      assert: ({ at }) => {
        const ring = (part: "frame" | "screen") => computed(at({ part }), "outline-style");
        expect(ring("frame"), "before").toBe("none");
        at({ part: "screen" }).focus({ focusVisible: true });
        expect([ring("frame"), ring("screen")], "on the screen").toEqual(["solid", "none"]);
        expect(computed(at({ part: "frame" }), "outline-offset"), "outside the frame").toBe("2px");
        at({ of: "Button", part: "root" }).focus({ focusVisible: true });
        expect(ring("frame"), "on a control in it").toBe("none");
      },
      status: "holds",
    },
    {
      id: "DeviceFrame.unstyled.drops-look",
      says: "unstyled drops the shape and the look, and keeps the parts",
      about: "every part",
      fixture: framed({ unstyled: true }, box({ component: "img" })),
      assert: ({ at }) => {
        expect(computed(at({ part: "frame" }), "aspect-ratio"), "aspect-ratio").toBe("auto");
        const image = at({ part: "screen" }).firstElementChild as HTMLElement;
        expect(computed(image, "object-fit"), "object-fit").toBe("fill");
      },
      status: "holds",
    },
    {
      id: "DeviceFrame.accessibility.hidden-outline",
      says: "only the content is announced, and axe finds nothing",
      about: "every part",
      fixture: framed(
        { device: "browser", address: "example.com" },
        box({ component: "img", alt: "The app's first page" }),
      ),
      assert: async ({ at, axe, update }) => {
        expect(at({ part: "bar" }).getAttribute("aria-hidden"), "bar").toBe("true");
        expect(await axe(), "browser").toEqual([]);
        update({ device: "phone" });
        expect(at({ part: "camera" }).getAttribute("aria-hidden"), "camera").toBe("true");
        expect(await axe(), "phone").toEqual([]);
      },
      status: "holds",
    },
  ],
};
