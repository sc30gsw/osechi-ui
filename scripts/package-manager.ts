import type { ExecFileSyncOptionsWithStringEncoding } from "node:child_process";
import {
  askWith,
  installedSeam,
  installedVitePlusVersionOf,
} from "#/scripts/package-manager.internal.ts";

export {
  packageManagerConfigQuery,
  pinnedPnpmOf,
  VitePlusNotFound,
  withoutPackageManagerEnv,
} from "#/scripts/package-manager.internal.ts";

export function installedVitePlusVersion(): string | undefined {
  return installedVitePlusVersionOf(installedSeam());
}

export function askPackageManager(
  args: readonly string[],
  options: ExecFileSyncOptionsWithStringEncoding,
): string {
  return askWith(installedSeam(), args, options);
}
