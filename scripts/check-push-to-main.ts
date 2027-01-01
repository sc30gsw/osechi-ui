import { readFileSync } from "node:fs";

const toMain = /^\S.* refs\/heads\/main \S+$/m;

if (process.env.CLAUDECODE !== undefined && toMain.test(readFileSync(0, "utf8"))) {
  console.error(
    "Refused: only the owner changes main of this repository. Push your branch and open a pull request. If the push was meant for another repository, name it with git -C <full path>.",
  );
  process.exitCode = 1;
}
