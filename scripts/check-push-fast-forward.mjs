import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

const unset = /^0+$/;

function git(...args) {
  return spawnSync("git", args, { encoding: "utf8" });
}

function hasObject(sha) {
  return git("cat-file", "-e", `${sha}^{commit}`).status === 0;
}

function rewrites({ localSha, remoteSha }) {
  if (unset.test(localSha) || unset.test(remoteSha) || !hasObject(remoteSha)) return false;
  return git("merge-base", "--is-ancestor", remoteSha, localSha).status !== 0;
}

const pushLine = /^.* (?<localSha>\S+) (?<remoteRef>\S+) (?<remoteSha>\S+)$/;
const pushes = readFileSync(0, "utf8")
  .split("\n")
  .filter((line) => line.trim() !== "")
  .map((line) => pushLine.exec(line)?.groups ?? line);
const unreadable = pushes.filter((push) => typeof push === "string");
if (unreadable.length > 0) {
  console.error(`Refused: this hook cannot read what git sent it: ${unreadable.join(" | ")}`);
  process.exit(1);
}
const rewritten = pushes.filter(rewrites);

if (rewritten.length > 0) {
  const names = rewritten.map(({ remoteRef }) => remoteRef).join(", ");
  console.error(
    `Refused: this push rewrites ${names}, so its history no longer contains what the remote holds. Merge the remote branch or the base into yours with git merge -m, and push the merge.`,
  );
  process.exit(1);
}
