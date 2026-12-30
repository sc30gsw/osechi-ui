import { writeFileSync } from "node:fs";
import type { Browser } from "@e2e-dev/web";
import type { App } from "e2e";
import { caseStillLabel, shownPartPath } from "../../../../scripts/case-stills.ts";

export type Box = {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
};
type Part = { count(): Promise<number>; boundingBox(): Promise<Box | null> };
export type CaseStill = { readonly image: string; readonly parts: readonly Part[] };

type Page = {
  readonly width: number;
  readonly height: number;
  readonly caption: Box;
  readonly content: readonly Box[];
};
type Point = { readonly x: number; readonly y: number };
type Mark = { readonly badge: Box; readonly arrow?: { readonly from: Point; readonly to: Point } };
type Framed = Mark & { readonly number: number; readonly frame: Box };
type StillLayout = { readonly framed: readonly Framed[]; readonly shown: Box };

const badgeSize = 18;
const gap = 6;
const arrowLength = 32;
const room = 48;

function between(left: number, top: number, right: number, bottom: number): Box {
  return { x: left, y: top, width: right - left, height: bottom - top };
}

function overlap(one: Box, other: Box): boolean {
  return (
    one.x < other.x + other.width &&
    other.x < one.x + one.width &&
    one.y < other.y + other.height &&
    other.y < one.y + one.height
  );
}

function holds(outer: Box, inner: Box): boolean {
  return (
    outer.x <= inner.x &&
    outer.y <= inner.y &&
    outer.x + outer.width >= inner.x + inner.width &&
    outer.y + outer.height >= inner.y + inner.height
  );
}

function inside(part: Box, whole: Box): Box {
  return between(
    Math.max(whole.x, part.x),
    Math.max(whole.y, part.y),
    Math.min(whole.x + whole.width, part.x + part.width),
    Math.min(whole.y + whole.height, part.y + part.height),
  );
}

function frameAround({ x, y, width, height }: Box, page: Page): Box {
  return between(
    Math.max(0, x - gap),
    Math.max(0, y - gap),
    Math.min(page.width, x + width + gap),
    Math.min(page.height, y + height + gap),
  );
}

function squareAt({ x, y }: Point): Box {
  return { x: x - badgeSize / 2, y: y - badgeSize / 2, width: badgeSize, height: badgeSize };
}

function arrowsTo(frame: Box): Required<Mark>[] {
  const middle = { x: frame.x + frame.width / 2, y: frame.y + frame.height / 2 };
  const [right, bottom] = [frame.x + frame.width, frame.y + frame.height];
  const tips = [
    { x: right, y: middle.y, dx: 1, dy: 0 },
    { x: middle.x, y: bottom, dx: 0, dy: 1 },
    { x: middle.x, y: frame.y, dx: 0, dy: -1 },
    { x: frame.x, y: middle.y, dx: -1, dy: 0 },
  ];
  return tips.map(({ x, y, dx, dy }) => {
    const from = { x: x + dx * arrowLength, y: y + dy * arrowLength };
    const centre = { x: from.x + (dx * badgeSize) / 2, y: from.y + (dy * badgeSize) / 2 };
    return { badge: squareAt(centre), arrow: { from, to: { x, y } } };
  });
}

function badgesBeside({ x, y, width, height }: Box): Mark[] {
  const half = badgeSize / 2;
  return [
    { x: x + half, y: y - half },
    { x: x + half, y: y + height + half },
    { x: x + width + half, y: y + half },
    { x: x - half, y: y + half },
  ].map((centre) => ({ badge: squareAt(centre) }));
}

function covered({ badge, arrow }: Mark): Box {
  if (arrow === undefined) return badge;
  const { to } = arrow;
  return between(
    Math.min(badge.x, to.x),
    Math.min(badge.y, to.y),
    Math.max(badge.x + badge.width, to.x),
    Math.max(badge.y + badge.height, to.y),
  );
}

function markFor(frame: Box, taken: readonly Box[], page: Page): Mark {
  const beside = taken.filter((box) => !holds(box, frame));
  const inside = [...arrowsTo(frame), ...badgesBeside(frame)].filter((mark) => {
    const { x, y, width, height } = covered(mark);
    return x >= 0 && y >= 0 && x + width <= page.width && y + height <= page.height;
  });
  const clearOf = (marks: readonly Mark[], boxes: readonly Box[]) =>
    marks.find((mark) => !boxes.some((box) => overlap(covered(mark), box)));
  const numbers = inside.filter(({ arrow }) => arrow === undefined);
  return (
    clearOf(inside, [...beside, ...page.content]) ??
    clearOf(numbers, beside) ??
    numbers[0] ?? { badge: { x: frame.x, y: frame.y, width: badgeSize, height: badgeSize } }
  );
}

export function stillLayout(parts: readonly (Box | null)[], page: Page): StillLayout {
  const whole = { x: 0, y: 0, width: page.width, height: page.height };
  const banner = { ...page.caption, x: 0, width: page.width };
  const outside = parts.findIndex(
    (part) => part !== null && (!overlap(part, whole) || holds(banner, inside(part, whole))),
  );
  if (outside !== -1) {
    throw new Error(
      `Part ${outside + 1} of the still is outside the window or behind the caption, so its frame would not show. Scroll it into view before the caption. When being outside is the state to show, give a part that is in the window, such as the list it left.`,
    );
  }
  const frames = parts.flatMap((part, index) =>
    part === null ? [] : [{ number: index + 1, frame: frameAround(part, page) }],
  );
  const taken = [page.caption, ...frames.map(({ frame }) => frame)];
  const framed = frames.map(({ number, frame }) => {
    const mark = markFor(frame, taken, page);
    taken.push(covered(mark));
    return { number, frame, ...mark };
  });
  const right = Math.max(...taken.map(({ x, width }) => x + width)) + room;
  const bottom = Math.max(...taken.map(({ y, height }) => y + height)) + room;
  const top = Math.min(
    page.caption.y,
    ...framed.map((mark) => Math.min(mark.frame.y - room, covered(mark).y - gap)),
  );
  return {
    framed,
    shown: between(0, Math.max(0, top), Math.min(page.width, right), Math.min(page.height, bottom)),
  };
}

const framesId = "recording-frames";

function readPage(captionId: string): Page {
  const caption = document.getElementById(captionId);
  if (caption === null) throw new Error("Call focusOn before a caption that takes a still.");
  const text = document.createRange();
  text.selectNodeContents(caption);
  const { y, height } = caption.getBoundingClientRect();
  const { right } = text.getBoundingClientRect();
  const content: Box[] = [];
  const addShown = (rects: Iterable<DOMRect>) => {
    for (const { x, y, width, height } of rects) {
      if (width > 0 && height > 0 && y < innerHeight && y + height > 0) {
        content.push({ x, y, width, height });
      }
    }
  };
  const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = texts.nextNode(); node; node = texts.nextNode()) {
    if (node.textContent?.trim() === "") continue;
    text.selectNodeContents(node);
    addShown(text.getClientRects());
  }
  for (const drawn of document.querySelectorAll(
    "button,canvas,img,input,select,svg,textarea,video",
  )) {
    addShown(drawn.getClientRects());
  }
  return {
    width: innerWidth,
    height: innerHeight,
    caption: { x: 0, y, width: right, height },
    content,
  };
}

function drawFrames([framed, captionId, layerId]: readonly [
  readonly Framed[],
  string,
  string,
]): null {
  const layer = document.createElement("div");
  layer.id = layerId;
  const place = ({ x, y, width, height }: Box, look: string) => {
    const node = document.createElement("div");
    node.style.cssText = `position:fixed;box-sizing:border-box;left:${x}px;top:${y}px;width:${width}px;height:${height}px;${look}`;
    layer.append(node);
    return node;
  };
  for (const { number, frame, badge, arrow } of framed) {
    place(frame, "border:3px solid #dc2626;border-radius:4px");
    place(
      badge,
      `background:#dc2626;color:#fff;font:700 13px/${badge.height}px system-ui,sans-serif;text-align:center;border-radius:4px`,
    ).textContent = String(number);
    if (arrow === undefined) continue;
    const { from, to } = arrow;
    const turn = Math.atan2(to.y - from.y, to.x - from.x);
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    place(
      { x: from.x, y: from.y - 7, width: length, height: 14 },
      `background:#dc2626;transform-origin:0 50%;transform:rotate(${turn}rad);clip-path:polygon(0 5px,calc(100% - 12px) 5px,calc(100% - 12px) 0,100% 50%,calc(100% - 12px) 100%,calc(100% - 12px) 9px,0 9px)`,
    );
  }
  document.getElementById(captionId)?.append(layer);
  return null;
}

const apps = new WeakMap<Browser, App>();

/** Names the app that `takeStill` takes the picture with. */
export function takeStillsOf(app: App, browser: Browser) {
  apps.set(browser, app);
}

function appOf(browser: Browser): App {
  const app = apps.get(browser);
  if (app === undefined) {
    throw new Error(
      "No app is known for this browser. Take the still in a test that extends `test` of tests/support/e2e-playground.ts.",
    );
  }
  return app;
}

export async function takeStill(browser: Browser, captionId: string, { image, parts }: CaseStill) {
  const boxes = await Promise.all(
    parts.map(async (part) => ((await part.count()) === 0 ? null : part.boundingBox())),
  );
  const layout = stillLayout(boxes, await browser.evaluate(readPage, captionId));
  await browser.evaluate(drawFrames, [layout.framed, captionId, framesId] as const);
  const file = await appOf(browser).screenshot(caseStillLabel(image));
  writeFileSync(shownPartPath(file), JSON.stringify(layout.shown));
}

export async function clearFrames(browser: Browser) {
  await browser.evaluate((layerId) => {
    document.getElementById(layerId)?.remove();
    return null;
  }, framesId);
}
