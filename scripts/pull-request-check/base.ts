import { git } from "#/scripts/git.ts";

export type Base = { readonly name: string; readonly remote: string; readonly ref: string };

export const mainRef = "refs/remotes/origin/main";

export function baseNamed(name: string, remote: string): Base {
  const from = name === "main" ? "origin" : remote;
  return { name, remote: from, ref: `refs/remotes/${from}/${name}` };
}

export function fetchBase(cwd: string, base: Base): void {
  for (const { name, remote, ref } of new Map(
    [baseNamed("main", base.remote), base].map((each) => [each.ref, each]),
  ).values())
    git(["fetch", "--quiet", "--no-tags", remote, `+refs/heads/${name}:${ref}`], { cwd });
}
