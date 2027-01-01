import { expect, test } from "vite-plus/test";
import { page } from "vite-plus/test/browser";
import { mounted } from "#/tests/direction-pages.tsx";
import { library } from "#/tests/font-family.ts";

const { DeviceFrame } = library;

type DeviceFrameProps = Parameters<typeof DeviceFrame>[0];

await Promise.all(
  ["../dist/styles.css", "../../animated/dist/styles.css"].map((path) => {
    const stylesheet = document.createElement("link");
    stylesheet.rel = "stylesheet";
    stylesheet.href = new URL(path, import.meta.url).href;
    return new Promise((loaded, failed) => {
      stylesheet.addEventListener("load", loaded);
      stylesheet.addEventListener("error", failed);
      document.head.append(stylesheet);
    });
  }),
);

await page.viewport(900, 900);

const margin = 10;

type Place = readonly [across: number, down: number];

async function drawing(props: DeviceFrameProps, dir: "ltr" | "rtl" = "ltr") {
  using view = mounted(
    () => (
      <div
        style={{
          background: "rgb(0 255 0)",
          padding: `${margin}px`,
          width: `${props.orientation === "landscape" && props.device !== "tablet" ? 600 : 360}px`,
        }}
      >
        <DeviceFrame {...props} styles={{ frame: { "box-shadow": "none" } }} />
      </div>
    ),
    dir,
  );
  const element = view.host.firstElementChild as HTMLElement;
  const base64 = await page.screenshot({ element, base64: true, save: false });
  const image = new Image();
  image.src = `data:image/png;base64,${base64}`;
  await image.decode();
  const context = new OffscreenCanvas(image.width, image.height).getContext("2d");
  if (context === null) throw new Error("The browser gives no canvas to read the picture with.");
  context.drawImage(image, 0, 0);
  const { width: wide, height: high } = element.getBoundingClientRect();
  return ([across, down]: Place) => {
    const x = across < 0 ? wide - margin + across : margin + across;
    const y = down < 0 ? high - margin + down : margin + down;
    return [...context.getImageData(Math.round(x), Math.round(y), 1, 1).data].slice(0, 3);
  };
}

const thePage = [0, 255, 0];

const phone = {} satisfies DeviceFrameProps;
const turnedPhone = { orientation: "landscape" } satisfies DeviceFrameProps;
const android = { device: "android" } satisfies DeviceFrameProps;
const turnedAndroid = { device: "android", orientation: "landscape" } satisfies DeviceFrameProps;
const tablet = { device: "tablet" } satisfies DeviceFrameProps;
const turnedTablet = { device: "tablet", orientation: "landscape" } satisfies DeviceFrameProps;

test.for<[string, DeviceFrameProps, "ltr" | "rtl", readonly Place[], readonly Place[]]>([
  [
    "a phone",
    phone,
    "ltr",
    [
      [1, 219],
      [-2, 260],
    ],
    [
      [1, 374],
      [-2, 374],
    ],
  ],
  [
    "a phone in right to left",
    phone,
    "rtl",
    [
      [-2, 219],
      [1, 260],
    ],
    [
      [1, 374],
      [-2, 374],
    ],
  ],
  [
    "a turned phone",
    turnedPhone,
    "ltr",
    [
      [176, -2],
      [209, 1],
    ],
    [
      [300, -2],
      [300, 1],
    ],
  ],
  [
    "a turned phone in right to left",
    turnedPhone,
    "rtl",
    [
      [424, -2],
      [391, 1],
    ],
    [
      [300, -2],
      [300, 1],
    ],
  ],
  [
    "an Android phone",
    android,
    "ltr",
    [
      [-2, 190],
      [-2, 295],
    ],
    [
      [-2, 259],
      [1, 190],
      [1, 295],
    ],
  ],
  [
    "an Android phone in right to left",
    android,
    "rtl",
    [
      [1, 190],
      [1, 295],
    ],
    [
      [1, 259],
      [-2, 190],
      [-2, 295],
    ],
  ],
  [
    "a turned Android phone",
    turnedAndroid,
    "ltr",
    [
      [157, 1],
      [231, 1],
    ],
    [
      [208, 1],
      [157, -2],
      [231, -2],
    ],
  ],
  [
    "a tablet",
    tablet,
    "ltr",
    [[-2, 52]],
    [
      [1, 52],
      [-2, 235],
    ],
  ],
  [
    "a turned tablet",
    turnedTablet,
    "ltr",
    [[40, 0]],
    [
      [40, -1],
      [180, 0],
    ],
  ],
])("%s has its buttons at its edge and nowhere else", async ([, props, dir, buttons, bare]) => {
  const colourAt = await drawing(props, dir);
  for (const place of buttons) {
    expect(colourAt(place), `a button at ${place.join()}`).not.toEqual(thePage);
  }
  for (const place of bare) expect(colourAt(place), `bare at ${place.join()}`).toEqual(thePage);
});

test.for(["ltr", "rtl"] as const)(
  "the lens of a turned tablet is at the start edge, in %s",
  async (dir) => {
    const colourAt = await drawing(turnedTablet, dir);
    const left = colourAt([6, 137]);
    const right = colourAt([-6, 137]);
    const [lens, glass] = dir === "ltr" ? [left, right] : [right, left];
    expect(glass, "the other edge").toEqual([5, 5, 6]);
    expect(lens[2], "the blue of the lens").toBeGreaterThan(30);
  },
);
