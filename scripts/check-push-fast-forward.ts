import { readFileSync } from "node:fs";
import { gitRun } from "#/scripts/git.ts";

const unset = /^0+$/;

type Push = { localSha: string; remoteRef: string; remoteSha: string };

function rewrites({ localSha, remoteSha }: Push): boolean {
  if (unset.test(localSha) || unset.test(remoteSha)) return false;
  return gitRun(["merge-base", "--is-ancestor", remoteSha, localSha]).status !== 0;
}

const pushLine = /^.* (\S+) (\S+) (\S+)$/;

function pushOf(line: string): Push | undefined {
  const [, localSha, remoteRef, remoteSha] = pushLine.exec(line) ?? [];
  return localSha && remoteRef && remoteSha ? { localSha, remoteRef, remoteSha } : undefined;
}

const lines = readFileSync(0, "utf8")
  .split("\n")
  .filter((line) => line.trim() !== "");
const pushes = lines.map((line) => pushOf(line) ?? line);
const unreadable = pushes.filter((push) => typeof push === "string");
if (unreadable.length > 0) {
  console.error(`Refused: this hook cannot read what git sent it: ${unreadable.join(" | ")}`);
  process.exit(1);
}
const rewritten = pushes.filter((push) => typeof push !== "string").filter(rewrites);

if (rewritten.length > 0) {
  const names = rewritten.map(({ remoteRef }) => remoteRef).join(", ");
  console.error(
    `Refused: this push rewrites ${names}. Merge the remote branch or the base into yours with git merge -m, and push the merge.`,
  );
  process.exit(1);
}
