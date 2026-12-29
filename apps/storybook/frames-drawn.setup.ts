import { afterAll, afterEach, beforeAll, beforeEach } from "vite-plus/test";

const seen = { frame: 0, last: 0, start: "", gaps: new Array<string>() };

const now = () => Math.round(performance.now());

const clock = () => `at=${now()} sinceFrame=${now() - seen.last}`;

function record(): void {
  if (now() - seen.last > 400) seen.gaps.push(`${seen.last}..${now()}`);
  seen.last = now();
  seen.frame = requestAnimationFrame(record);
}

beforeAll(() => {
  seen.last = now();
  record();
});

beforeEach(async () => {
  await new Promise((drawn) => requestAnimationFrame(() => requestAnimationFrame(drawn)));
  seen.start = clock();
});

afterEach(({ task }) => {
  const frames = `start ${seen.start} end ${clock()} gaps=${seen.gaps.splice(0).join(" ")}`;
  Object.assign(task.meta, { frames });
});

afterAll(() => cancelAnimationFrame(seen.frame));
