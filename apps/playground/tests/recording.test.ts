import type { Browser } from "@e2e-dev/web";
import { expect, onTestFinished, test, vi } from "vite-plus/test";
import { caption } from "#/tests/support/captions.ts";
import { recordsVideo } from "#/tests/support/recording.ts";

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
  ["1", 1600],
  ["", 0],
] as const)(
  "with the recording variable at %j a caption stays %d ms before the test goes on",
  async ([recording, wanted]) => {
    vi.stubEnv("OSECHI_E2E_RECORDS_VIDEO", recording);
    onTestFinished(() => {
      vi.unstubAllEnvs();
    });
    const evaluate = vi.fn(async () => null);

    await caption({ evaluate } as unknown as Browser, "Badge", "Large: before (off).");

    expect(evaluate).toHaveBeenCalledExactlyOnceWith(
      expect.any(Function),
      expect.arrayContaining([wanted]),
    );
  },
);
