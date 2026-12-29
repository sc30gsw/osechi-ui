import type { Browser } from "@e2e-dev/web";
import { caseStillLabel } from "../../../../scripts/case-stills.ts";

export type Box = {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
};
type Part = { count(): Promise<number>; boundingBox(): Promise<Box | null> };
export type CaseStill = { readonly image: string; readonly parts: readonly Part[] };

export type Page = { readonly width: number; readonly height: number; readonly caption: Box };
export type Framed = { readonly number: number; readonly frame: Box; readonly badge: Box };
export type StillLayout = { readonly framed: readonly Framed[]; readonly shown: Box };

const badgeSize = 18;
const gap = 6;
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

function frameAround({ x, y, width, height }: Box, page: Page): Box {
  return between(
    Math.max(0, x - gap),
    Math.max(0, y - gap),
    Math.min(page.width, x + width + gap),
    Math.min(page.height, y + height + gap),
  );
}

function badgeBeside(frame: Box, taken: readonly Box[], page: Page): Box {
  const right = frame.x + frame.width;
  const bottom = frame.y + frame.height;
  const places = [
    [frame.x, frame.y - badgeSize],
    [frame.x, bottom],
    [right, frame.y],
    [frame.x - badgeSize, frame.y],
  ].map(([x, y]) => ({ x, y, width: badgeSize, height: badgeSize }));
  const inside = places.filter(
    ({ x, y }) => x >= 0 && y >= 0 && x + badgeSize <= page.width && y + badgeSize <= page.height,
  );
  const free = inside.find((place) => !taken.some((box) => overlap(place, box)));
  return free ?? inside[0] ?? { x: frame.x, y: frame.y, width: badgeSize, height: badgeSize };
}

export function stillLayout(parts: readonly (Box | null)[], page: Page): StillLayout {
  const frames = parts.flatMap((part, index) =>
    part === null ? [] : [{ number: index + 1, frame: frameAround(part, page) }],
  );
  const taken = [page.caption, ...frames.map(({ frame }) => frame)];
  const framed = frames.map(({ number, frame }) => {
    const badge = badgeBeside(frame, taken, page);
    taken.push(badge);
    return { number, frame, badge };
  });
  const right = Math.max(...taken.map(({ x, width }) => x + width)) + room;
  const bottom = Math.max(...taken.map(({ y, height }) => y + height)) + room;
  const top = Math.min(page.caption.y, ...frames.map(({ frame }) => frame.y - room));
  return {
    framed,
    shown: between(0, Math.max(0, top), Math.min(page.width, right), Math.min(page.height, bottom)),
  };
}

const framesId = "recording-frames";
const shownId = "recording-shown";

function readPage(captionId: string): Page {
  const caption = document.getElementById(captionId);
  if (caption === null) throw new Error("Call focusOn before a caption that takes a still.");
  const text = document.createRange();
  text.selectNodeContents(caption);
  const { y, height } = caption.getBoundingClientRect();
  const { right } = text.getBoundingClientRect();
  return { width: innerWidth, height: innerHeight, caption: { x: 0, y, width: right, height } };
}

function drawFrames([{ framed, shown }, captionId, layerId, shownElementId]: readonly [
  StillLayout,
  string,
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
  for (const { number, frame, badge } of framed) {
    place(frame, "border:3px solid #dc2626;border-radius:4px");
    place(
      badge,
      `background:#dc2626;color:#fff;font:700 13px/${badge.height}px system-ui,sans-serif;text-align:center;border-radius:4px`,
    ).textContent = String(number);
  }
  place(shown, "").id = shownElementId;
  document.getElementById(captionId)?.append(layer);
  return null;
}

export async function takeStill(browser: Browser, captionId: string, { image, parts }: CaseStill) {
  const boxes = await Promise.all(
    parts.map(async (part) => ((await part.count()) === 0 ? null : part.boundingBox())),
  );
  const layout = stillLayout(boxes, await browser.evaluate(readPage, captionId));
  await browser.evaluate(drawFrames, [layout, captionId, framesId, shownId] as const);
  await browser.locator(`#${shownId}`).screenshot(caseStillLabel(image));
}

export async function clearFrames(browser: Browser) {
  await browser.evaluate((layerId) => {
    document.getElementById(layerId)?.remove();
    return null;
  }, framesId);
}
