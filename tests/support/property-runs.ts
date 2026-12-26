export const runsVariable = "OSECHI_PROPERTY_RUNS" satisfies keyof ImportMetaEnv;

export const usualRuns = 100;

export function runsOfThisRun(): string | undefined {
  return (
    (import.meta.env as ImportMetaEnv | undefined)?.OSECHI_PROPERTY_RUNS ??
    process.env.OSECHI_PROPERTY_RUNS
  );
}

export function runsFrom(given: string | undefined): number | undefined {
  if (given === undefined || given.trim() === "") return undefined;
  const runs = Number(given);
  if (!Number.isInteger(runs) || runs < usualRuns) {
    throw new Error(
      `${runsVariable} is ${JSON.stringify(given)}. Set it to a whole number of runs from ${usualRuns} up, or leave it unset.`,
    );
  }
  return runs;
}
