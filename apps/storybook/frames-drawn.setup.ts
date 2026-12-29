import { afterAll, beforeAll } from "vite-plus/test";

const asked = { frame: 0 };

function drawAlways(): void {
  asked.frame = requestAnimationFrame(drawAlways);
}

beforeAll(drawAlways);
afterAll(() => cancelAnimationFrame(asked.frame));
