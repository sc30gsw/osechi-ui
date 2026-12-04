import semver from "semver";
import { rootManifest } from "#/scripts/repository.ts";

const running = process.versions.node;
const range = rootManifest().engines?.node ?? "*";

if (!semver.satisfies(running, range)) {
  throw new Error(
    `Node ${running} is running, and engines.node in package.json asks for ${range}. Put Node ${semver.minVersion(range)?.major ?? range} first on PATH, then run the command again.`,
  );
}
