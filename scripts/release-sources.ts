import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, matchesGlob } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { git, pathsIn } from "#/scripts/git.ts";
import {
  prereleasePinsOnlyNamedBy,
  type HeldBack,
  heldBackFile,
  heldBackFrom,
  type NodeRelease,
  type PinInputs,
  pinsOf,
  type RegistryDocument,
  type ReleasePolicy,
} from "#/scripts/newest-releases.ts";
import { type PnpmSettings, readPnpmSettings } from "#/scripts/pnpm-settings.ts";
import { workspaceFile } from "#/scripts/workspace-file.ts";
import {
  type Manifest,
  manifestIn,
  manifestPaths,
  repositoryRoot,
  unique,
} from "#/scripts/repository.ts";

const registry = "https://registry.npmjs.org";
const nodeIndex = "https://nodejs.org/dist/index.json";

export function releasePolicy(settings: PnpmSettings): ReleasePolicy {
  if (settings.minimumReleaseAge === undefined) {
    throw new Error(`${workspaceFile}: set minimumReleaseAge.`);
  }
  return { minimumReleaseAgeMinutes: settings.minimumReleaseAge };
}

export const storybookAppManifest = "apps/storybook/package.json";

export function untilStableMembers(
  catalog: Record<string, string>,
  root: string = repositoryRoot,
): string[] {
  return prereleasePinsOnlyNamedBy(
    manifestIn(root, storybookAppManifest),
    manifestPaths(root)
      .filter((path) => path !== storybookAppManifest)
      .map((path) => manifestIn(root, path)),
    catalog,
  );
}

export function heldBackEntries(root: string = repositoryRoot): HeldBack[] {
  return heldBackFrom(JSON.parse(readFileSync(join(root, heldBackFile), "utf8")));
}

const pinInputFiles = ["**/package.json", workspaceFile, heldBackFile];

function pinInputsFrom(root: string, manifest: Manifest, settings: PnpmSettings): PinInputs {
  return {
    pins: pinsOf(manifest, settings.catalog),
    heldBack: heldBackEntries(root),
    untilStablePackages: untilStableMembers(settings.catalog, root),
    policy: releasePolicy(settings),
  };
}

export function pinInputsIn(root: string): PinInputs {
  return pinInputsFrom(root, manifestIn(root, "package.json"), readPnpmSettings(root));
}

function readSettingsOfExtractedTree(root: string): PnpmSettings {
  const path = join(root, "package.json");
  const extracted = JSON.parse(readFileSync(path, "utf8")) as Record<string, unknown>;
  writeFileSync(
    path,
    `${JSON.stringify({
      ...extracted,
      packageManager: manifestIn(repositoryRoot, "package.json").packageManager,
    })}\n`,
  );
  return readPnpmSettings(root);
}

export function pinInputsAt(commit: string): PinInputs {
  const root = mkdtempSync(join(tmpdir(), "pin-inputs-"));
  try {
    const files = pathsIn(git(["ls-tree", "-r", "-z", "--name-only", commit])).filter((path) =>
      pinInputFiles.some((pattern) => matchesGlob(path, pattern)),
    );
    for (const path of files) {
      mkdirSync(dirname(join(root, path)), { recursive: true });
      writeFileSync(join(root, path), git(["show", `${commit}:${path}`]));
    }
    return pinInputsFrom(root, manifestIn(root, "package.json"), readSettingsOfExtractedTree(root));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

const fetchTimeoutMs = 30_000;
const retryDelayMs = 2_000;

class SourceFailure extends Error {}

function whyItFailed(error: unknown, timeoutMs: number): string {
  if (error instanceof SourceFailure) return error.message;
  if (error instanceof DOMException && error.name === "TimeoutError") {
    return `no answer within ${timeoutMs} ms`;
  }
  const message = error instanceof Error ? error.message : String(error);
  const cause = error instanceof Error && error.cause instanceof Error ? error.cause.message : "";
  return cause === "" ? message : `${message} (${cause})`;
}

async function tried(url: string, timeoutMs: number): Promise<unknown> {
  const response = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
  if (!response.ok) throw new SourceFailure(`answered ${response.status}`);
  const body = await response.text();
  try {
    return JSON.parse(body);
  } catch {
    throw new SourceFailure(`answered ${response.status} with a body that is not JSON`);
  }
}

export async function fetchedJson(
  url: string,
  timeoutMs = fetchTimeoutMs,
  retryAfterMs = retryDelayMs,
): Promise<unknown> {
  let first: unknown;
  try {
    return await tried(url, timeoutMs);
  } catch (error) {
    first = error;
  }
  await delay(retryAfterMs);
  try {
    return await tried(url, timeoutMs);
  } catch (second) {
    const [onFirst, onRetry] = [first, second].map((error) => whyItFailed(error, timeoutMs));
    const said =
      onFirst === onRetry
        ? `${onFirst}, on the first try and on the retry`
        : `${onFirst} on the first try, and ${onRetry} on the retry`;
    throw new Error(`${url}: ${said}.`, { cause: new AggregateError([first, second]) });
  }
}

export async function registryDocuments(
  names: readonly string[],
): Promise<Record<string, RegistryDocument>> {
  return Object.fromEntries(
    await Promise.all(
      unique(names).map(async (name) => [
        name,
        (await fetchedJson(`${registry}/${name.replace("/", "%2f")}`)) as RegistryDocument,
      ]),
    ),
  );
}

async function nodeReleases(): Promise<NodeRelease[]> {
  return (await fetchedJson(nodeIndex)) as NodeRelease[];
}

export async function releaseSources(names: readonly string[]): Promise<{
  documents: Record<string, RegistryDocument>;
  nodeReleases: NodeRelease[];
}> {
  const [documents, releases] = await Promise.all([registryDocuments(names), nodeReleases()]);
  return { documents, nodeReleases: releases };
}
