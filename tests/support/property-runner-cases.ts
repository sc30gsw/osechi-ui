import * as fc from "fast-check";
import { describe, expect, test, vi } from "vite-plus/test";
import {
  assertProperty,
  propertyRunsGoing,
  type PropertyParameters,
} from "#/tests/support/properties.ts";
import { runsFrom, runsVariable } from "#/tests/support/property-runs.ts";
import {
  seedFrom,
  seedNotice,
  seedOfThisRun,
  seedVariable,
} from "#/tests/support/property-seed.ts";

const shortTimeout = 4_000;
const longTimeout = 12_000;
const runTime = 100;
const slowRuns = 100;
const usualRuns = 100;
const quickRuns = 10;
const runsPastTheShortLimit = 50;
const runsForHalfTheShortTimeout = 20;
const waitBeforeTheRetry = 3_000;
const attemptsAfterAStall = 2;
const failure =
  /^Property failed after 1 tests\n\{ seed: -?\d+, path: "0(?::\d+)*", endOnFailure: true \}\nCounterexample: \[\d+\]\nShrunk \d+ time\(s\)/;
const interruption = /^Property interrupted after \d+ tests\n\{ seed: -?\d+ \}/;
const stillGoing =
  /^Property interrupted after \d+ tests\n\{ seed: -?\d+ \}[\s\S]*\n1 run of the property was still going when the test's time ran out/;

const replayHint =
  /\nTo replay this failure, set `seed: (-?\d+)` and `path: "(\d+(?::\d+)*)"` in the parameters of this property/;

async function messageOfFailure(run: Promise<void>): Promise<string> {
  const failure = await run.then(
    () => new Error("The property passed."),
    (thrown: unknown) => thrown,
  );
  return failure instanceof Error ? failure.message : String(failure);
}

function counterexampleIn(message: string): string | undefined {
  return /\nCounterexample: (.*)\n/.exec(message)?.[1];
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function withMoreRuns(runs: number, body: () => Promise<void>): Promise<void> {
  vi.stubEnv(runsVariable, String(runs));
  try {
    await body();
  } finally {
    vi.unstubAllEnvs();
  }
}

const leftHanging = Promise.withResolvers<void>();
const countedInTheFirstAttempt: number[] = [];

const slow = fc.property(fc.nat(), async () => {
  await delay(runTime);
});

export function definePropertyRunnerTests(): void {
  test(`the run gives every test ${seedVariable} as a string, and assertProperty reads it as the seed of each property that names none`, async (context) => {
    expect(typeof seedOfThisRun()).toBe("string");
    vi.stubEnv(seedVariable, "42");
    try {
      await expect(
        assertProperty(
          context,
          fc.property(fc.nat(), () => false),
          { numRuns: 1 },
        ),
      ).rejects.toThrow(/\{ seed: 42, /);
    } finally {
      vi.unstubAllEnvs();
    }
    expect([seedFrom(""), seedFrom(undefined), seedFrom("42"), seedFrom(" -7 ")]).toEqual([
      undefined,
      undefined,
      42,
      -7,
    ]);
    expect(() => seedFrom("4.2")).toThrow(`${seedVariable} is "4.2"`);
    expect([seedNotice(""), seedNotice(undefined)]).toEqual([undefined, undefined]);
    expect(seedNotice("42")).toContain("every generated property of this run draws from seed 42");
  });

  test(`${runsVariable} adds runs to a property that names no number of them, and none to one that names its own`, async (context) => {
    const runs = { counted: 0 };
    const counted = fc.property(fc.nat(), () => {
      runs.counted += 1;
    });
    const runsOf = async (parameters?: PropertyParameters<[number]>) => {
      runs.counted = 0;
      await assertProperty(context, counted, parameters);
      return runs.counted;
    };
    await withMoreRuns(250, async () => {
      expect([await runsOf(), await runsOf({ numRuns: quickRuns })]).toEqual([
        usualRuns + 250,
        quickRuns,
      ]);
    });
    expect([runsFrom(""), runsFrom(undefined), runsFrom("250")]).toEqual([
      undefined,
      undefined,
      250,
    ]);
    for (const wrong of ["0", "-1", "2.5", "many"]) {
      expect(() => runsFrom(wrong)).toThrow(`${runsVariable} is "${wrong}"`);
    }
  });

  test(
    `a slow property that ${runsVariable} gives more runs passes with the usual ${usualRuns}, and leaves none going`,
    { timeout: longTimeout },
    async (context) => {
      const runs = { made: 0, going: 0 };
      const slowish = fc.property(fc.nat(), async () => {
        runs.going += 1;
        await delay(runTime / 2);
        runs.going -= 1;
        runs.made += 1;
      });
      await withMoreRuns(100_000, async () => {
        await assertProperty(context, slowish);
      });
      expect(runs).toEqual({ made: usualRuns, going: 0 });
    },
  );

  test(
    `a property whose examples take most of its time passes with ${runsVariable} set, and runs them once`,
    { timeout: shortTimeout, retry: attemptsAfterAStall },
    async (context) => {
      const runs = { made: 0 };
      const examples = Array.from({ length: 30 }, (): [number] => [-1]);
      const slowExamples = fc.property(fc.nat(), async (value) => {
        runs.made += 1;
        if (value === -1) await delay(runTime);
      });
      await withMoreRuns(100_000, async () => {
        await assertProperty(context, slowExamples, { examples });
      });
      expect(runs.made).toBe(usualRuns);
    },
  );

  test(
    `a slow property that fails in the runs ${runsVariable} adds still shrinks to its smallest counterexample`,
    { timeout: longTimeout },
    async (context) => {
      const runs = { made: 0, failed: 0 };
      const failsLate = fc.property(fc.nat({ max: 1_000 }), async (value) => {
        runs.made += 1;
        if (runs.made <= usualRuns || value <= 10) return;
        runs.failed += 1;
        await delay(runs.failed === 1 ? longTimeout / 2 : runTime);
        throw new Error("The value is above 10.");
      });
      await withMoreRuns(100_000, async () => {
        const message = await messageOfFailure(assertProperty(context, failsLate));
        expect(counterexampleIn(message), message).toBe("[11]");
      });
    },
  );

  test(
    `a slow property that skips every run fails with ${runsVariable} set, as it does without`,
    { timeout: longTimeout },
    async (context) => {
      const skips = fc.property(fc.nat(), async () => {
        await delay(runTime / 20);
        fc.pre(false);
      });
      await withMoreRuns(100_000, async () => {
        await expect(assertProperty(context, skips)).rejects.toThrow(
          /too many pre-condition|after 0 tests/,
        );
      });
    },
  );

  test(
    `a run that never ends among those ${runsVariable} adds fails with its seed before the test's timeout, however long the usual ones took`,
    { timeout: shortTimeout, retry: attemptsAfterAStall },
    async (context) => {
      const hang = Promise.withResolvers<void>();
      const runs = { made: 0 };
      const hangsLate = fc.property(fc.nat(), async () => {
        runs.made += 1;
        if (runs.made === 1) await delay(shortTimeout * 0.2);
        if (runs.made > usualRuns) await hang.promise;
      });
      await withMoreRuns(1_000, async () => {
        await expect(assertProperty(context, hangsLate)).rejects.toThrow(stillGoing);
      });
      hang.resolve();
      await hang.promise;
    },
  );

  test(`a failure among the runs ${runsVariable} adds to a property with examples replays from the seed and path it names`, async (context) => {
    const runs = { made: 0 };
    const examples: [number][] = [[0], [1], [2]];
    const failsLate = fc.property(fc.nat({ max: 1_000_000 }), (value) => {
      runs.made += 1;
      return runs.made <= usualRuns || value % 50 !== 7;
    });
    await withMoreRuns(10_000, async () => {
      const first = await messageOfFailure(assertProperty(context, failsLate, { examples }));
      const [, seed, path] = replayHint.exec(first) ?? [];
      expect(path, first).toBeDefined();
      const again = await messageOfFailure(
        assertProperty(context, failsLate, { examples, seed: Number(seed), path }),
      );
      expect(counterexampleIn(again), again).toBe(counterexampleIn(first));
    });
  });

  test("a property that fails says how to replay it, and the seed and path it names give the same counterexample", async (context) => {
    const aboveTen = fc.property(fc.nat({ max: 1_000 }), (value) => value <= 10);
    const first = await messageOfFailure(assertProperty(context, aboveTen));
    const [, seed, path] = replayHint.exec(first) ?? [];
    expect(seed, first).toBeDefined();
    expect(path, first).toBeDefined();

    const again = await messageOfFailure(
      assertProperty(context, aboveTen, { seed: Number(seed), path }),
    );
    expect(counterexampleIn(again)).toBe(counterexampleIn(first));
    expect(counterexampleIn(first)).toBe("[11]");
  });

  test("a commands property that fails names each replayPath, and seed and path alone do not replay it", async (context) => {
    const commands = [
      fc.constant({
        check: () => true,
        run: (model: { n: number }, real: { n: number }) => {
          model.n += 1;
          real.n += 1;
        },
        toString: () => "incBoth",
      }),
      fc.constant({
        check: () => true,
        run: (model: { n: number }, real: { n: number }) => {
          model.n += 2;
          real.n += 1;
        },
        toString: () => "diverge",
      }),
    ];
    const diverge = (replayPath?: string) =>
      fc.property(
        fc.commands(commands, {
          maxCommands: 8,
          ...(replayPath === undefined ? {} : { replayPath }),
        }),
        (sequence) => {
          const model = { n: 0 };
          const real = { n: 0 };
          fc.modelRun(() => ({ model, real }), sequence);
          expect(real.n, "the model and the real state").toBe(model.n);
        },
      );

    const first = await messageOfFailure(assertProperty(context, diverge(), { seed: 1 }));
    const [, seed, path] = replayHint.exec(first) ?? [];
    const replayPath = /`replayPath: "([^"]+)"`/.exec(first)?.[1];
    expect(seed, first).toBeDefined();
    expect(path, first).toBeDefined();
    expect(replayPath, first).toBeDefined();
    expect(first).toContain(`/*replayPath="${replayPath}"*/`);

    await expect(
      assertProperty(context, diverge(), { seed: Number(seed), path }),
    ).resolves.toBeUndefined();

    const replayed = await messageOfFailure(
      assertProperty(context, diverge(replayPath), { seed: Number(seed), path }),
    );
    expect(counterexampleIn(replayed)).toBe(counterexampleIn(first));
  });

  test.concurrent(
    "a property that fails and is still shrinking when its time runs out reports its seed, its path and its counterexample before the test's timeout",
    { timeout: shortTimeout, retry: attemptsAfterAStall },
    async (context) => {
      await expect(
        assertProperty(
          context,
          fc.property(fc.maxSafeNat(), async (value) => {
            await delay(runTime);
            expect(value).toBe(0);
          }),
          { examples: [[Number.MAX_SAFE_INTEGER]] },
        ),
      ).rejects.toThrow(failure);
    },
  );

  test.concurrent(
    "a property that passes but runs out of time fails, with its seed, before the test's timeout",
    { timeout: shortTimeout, retry: attemptsAfterAStall },
    async (context) => {
      await expect(assertProperty(context, slow, { numRuns: slowRuns })).rejects.toThrow(
        interruption,
      );
    },
  );

  test.concurrent(
    "a run still going when the time runs out ends before the property fails, so it cannot reach the next test",
    { timeout: shortTimeout, retry: attemptsAfterAStall },
    async (context) => {
      const runs = { going: 0 };
      const counted = fc.property(fc.nat(), async () => {
        runs.going += 1;
        await delay(runTime);
        runs.going -= 1;
      });

      await expect(assertProperty(context, counted, { numRuns: slowRuns })).rejects.toThrow(
        interruption,
      );
      expect(runs.going, "runs still going once the property failed").toBe(0);
    },
  );

  test.concurrent(
    "a run still going when the time runs out ends with the hooks around it, the one that runs after it included, before the property fails",
    { timeout: shortTimeout, retry: attemptsAfterAStall },
    async (context) => {
      const hooks = { going: 0 };
      const around = fc.property(fc.nat(), async () => {
        await delay(runTime);
      });
      const hooked: fc.Property<[number]> = {
        generate: (mrng, runId) => around.generate(mrng, runId),
        shrink: (value) => around.shrink(value),
        run: async (value, executionContext) => {
          hooks.going += 1;
          const outcome = await around.run(value, executionContext);
          await delay(runTime);
          hooks.going -= 1;
          return outcome;
        },
      };

      await expect(assertProperty(context, hooked, { numRuns: slowRuns })).rejects.toThrow(
        interruption,
      );
      expect(hooks.going, "runs whose hooks were still going once the property failed").toBe(0);
    },
  );

  test.concurrent(
    "a run that never ends fails the property with its seed and the count of runs still going, before the test's timeout",
    { timeout: shortTimeout, retry: attemptsAfterAStall },
    async (context) => {
      const hang = Promise.withResolvers<void>();
      const hanging = fc.property(fc.nat(), async () => {
        await hang.promise;
      });

      await expect(assertProperty(context, hanging)).rejects.toThrow(stillGoing);
      hang.resolve();
      await hang.promise;
    },
  );

  test.concurrent(
    "an attempt counts the run it leaves going, and a retry counts only its own runs, so that run is not counted again",
    { timeout: shortTimeout, retry: { count: 1 } },
    async (context) => {
      const attemptsBefore = context.task.result?.attempts?.length ?? 0;
      if (attemptsBefore === 0) {
        const hanging = fc.property(fc.nat(), async () => {
          await leftHanging.promise;
        });
        await expect(assertProperty(context, hanging)).rejects.toThrow(stillGoing);
        countedInTheFirstAttempt.push(propertyRunsGoing(context.task));
        throw new Error("The first attempt leaves a run going and fails, so the test is retried.");
      }
      expect(countedInTheFirstAttempt, "runs the first attempt counted").toEqual([1]);
      expect(propertyRunsGoing(context.task), "runs this attempt started").toBe(0);
      leftHanging.resolve();
    },
  );

  test.concurrent(
    "a second property in the same test gets only the time the test has left",
    { timeout: shortTimeout, retry: attemptsAfterAStall },
    async (context) => {
      await assertProperty(context, slow, { numRuns: quickRuns });
      await expect(assertProperty(context, slow, { numRuns: slowRuns })).rejects.toThrow(
        interruption,
      );
    },
  );

  test.concurrent(
    "a retry gets the whole time limit again, counted from the end of the wait before it, and so does a repetition, which waits for nothing",
    { timeout: shortTimeout, retry: { count: 1, delay: waitBeforeTheRetry }, repeats: 1 },
    async (context) => {
      const attemptsBefore = context.task.result?.attempts?.length;
      if (attemptsBefore === 0) throw new Error("The first attempt fails, so the test is retried.");
      if (attemptsBefore !== 1 && attemptsBefore !== 2) {
        throw new Error("The repetition failed, so it was retried too.");
      }
      await assertProperty(context, slow, { numRuns: runsForHalfTheShortTimeout });
      if (attemptsBefore === 1) return;
      await expect(assertProperty(context, slow, { numRuns: slowRuns })).rejects.toThrow(
        interruption,
      );
    },
  );

  describe.concurrent("two tests that run at once keep their own time limits", () => {
    test(
      "the one with the shorter timeout is cut at its own limit",
      { timeout: shortTimeout, retry: attemptsAfterAStall },
      async (context) => {
        await expect(assertProperty(context, slow, { numRuns: slowRuns })).rejects.toThrow(
          interruption,
        );
      },
    );

    test(
      "the one with the longer timeout runs past the shorter one's limit and passes",
      { timeout: longTimeout },
      async (context) => {
        await assertProperty(context, slow, { numRuns: runsPastTheShortLimit });
      },
    );
  });

  test.concurrent(
    "a test without a timeout gives its property no time limit",
    { timeout: 0 },
    async (context) => {
      await assertProperty(context, slow, { numRuns: quickRuns });
    },
  );

  test(
    "parameters that would report or interrupt a run by themselves are dropped, however the object reaches the runner",
    { timeout: shortTimeout },
    async (context) => {
      const carried: PropertyParameters<[number]> = Object.assign(
        { numRuns: quickRuns },
        { noDefaultPlugins: true },
      );
      await expect(
        assertProperty(
          context,
          fc.property(fc.nat(), () => false),
          carried,
        ),
      ).rejects.toThrow(/^Property failed after 1 tests/);
    },
  );
}
