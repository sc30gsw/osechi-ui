import { parseArgs } from "node:util";

const recordingVariable = "OSECHI_E2E_RECORDS_VIDEO";
const modesThatRecordTheFirstAttempt: readonly unknown[] = [true, "on", "retain-on-failure"];

export function recordsVideo(args: readonly string[]): boolean {
  const { values } = parseArgs({
    args: [...args],
    options: { video: { type: "string" } },
    strict: false,
  });
  return modesThatRecordTheFirstAttempt.includes(values.video);
}

export function tellWorkersOfRecording(): void {
  process.env[recordingVariable] ??= recordsVideo(process.argv.slice(2)) ? "1" : "";
}

export function isRecording(): boolean {
  return process.env[recordingVariable] === "1";
}
