import semver from "semver";
import { rootManifest } from "#/scripts/repository.ts";

type SupportedNode = { range: string; lowest: string };

export function supportedNode(): SupportedNode {
  const range = rootManifest().engines?.node;
  const valid = range === undefined ? null : semver.validRange(range);
  const lowest = valid === null || valid === "*" ? undefined : semver.minVersion(valid)?.version;
  if (range === undefined || lowest === undefined)
    throw new Error(`package.json: set "engines.node" to the Node range the project runs on`);
  return { range, lowest };
}

const running = process.versions.node;
const { range, lowest } = supportedNode();

if (!semver.satisfies(running, range, { includePrerelease: true })) {
  throw new Error(
    `Node ${running} is running, and engines.node in package.json asks for ${range}. Put a Node that ${range} accepts, such as ${lowest}, first on PATH, then run the command again.`,
  );
}
