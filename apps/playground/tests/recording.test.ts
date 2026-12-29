import type { Browser } from "@e2e-dev/web";
import { expect, onTestFinished, test, vi } from "vite-plus/test";
import { caption } from "#/tests/support/captions.ts";
import { recordsVideo } from "#/tests/support/recording.ts";

vi.mock(import("#/tests/support/japanese-captions.ts"), async (original) => ({
  ...(await original()),
  refuseUnreadable: () => undefined,
}));

test.for([
  [["run"], false],
  [["run", "--video", "off"], false],
  [["run", "badge.e2e.ts", "--video", "on", "--workers", "2"], true],
  [["run", "--video=on"], true],
  [["run", "--video", "retain-on-failure"], true],
  [["run", "badge.e2e.ts", "--video"], true],
  [["run", "badge.e2e.ts", "--video", "--output", "proof"], true],
  [["run", "--video", "on-first-retry"], false],
  [["run", "--video", "on-all-retries"], false],
] as const)("the arguments %j record the first attempt of a test: %j", ([args, wanted]) => {
  expect(recordsVideo(args)).toBe(wanted);
});

test.for([
  ["1", [1600]],
  ["", []],
] as const)(
  "with the recording variable at %j a caption waits %j ms before the test goes on",
  async ([recording, wanted]) => {
    vi.stubEnv("OSECHI_E2E_RECORDS_VIDEO", recording);
    onTestFinished(() => {
      vi.unstubAllEnvs();
    });
    const evaluate = vi.fn(async (_page: unknown, _given: unknown) => null);

    await caption({ evaluate } as unknown as Browser, "Badge", "Large: before (off).");

    const waits = evaluate.mock.calls.flatMap(([, given]) =>
      typeof given === "number" ? [given] : [],
    );
    expect(waits).toEqual(wanted);
  },
);
