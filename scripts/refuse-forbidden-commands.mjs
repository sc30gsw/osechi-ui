import { basename } from "node:path";
import { commandsOf, gitCommandsOf, refuseBashCommandWhen } from "./bash-hook.mjs";

const forcePushFlags = new Set(["-f", "--force", "--force-with-lease", "--force-if-includes"]);
const shortFlags = /^-[A-Za-z]+$/;
const mergeEndpoint = /\/pulls\/[^/]+\/(?:merge|ccr\/auto_merge)$/;
const reviewEndpoint = /\/pulls\/[^/]+\/reviews(?:\/[^/]+\/events)?$/;
const readMethods = new Set(["GET", "HEAD"]);

const reasons = {
  noVerify:
    "--no-verify skips the commit-msg and pre-push checks, and CI does not run the commit-message check again. Fix what the hook reports and run the command without it.",
  forcePush:
    "a forced push rewrites a branch other agents and the pull request already hold. Merge the base into your branch with git merge -m and push the merge.",
  rebase:
    "main takes merge commits only, and a rebase rewrites commits that may be pushed. Merge the base into your branch with git merge -m.",
  playwrightInstall:
    "the browsers are provided, and playwright install downloads ones the pinned Playwright cannot find. Use the provided browsers, and run playwright install-deps once per container if their libraries are missing.",
  pullRequestDecision:
    "the owner merges and approves pull requests. Leave it open and say whether it can merge now and what blocks it.",
};

function wantsNoVerify({ subcommand, args }) {
  return (
    args.includes("--no-verify") ||
    (subcommand === "commit" && args.some((arg) => shortFlags.test(arg) && arg.includes("n")))
  );
}

function pushesByForce({ subcommand, args }) {
  if (subcommand !== "push") return false;
  return args.some(
    (arg) =>
      forcePushFlags.has(arg) ||
      arg.startsWith("--force-with-lease=") ||
      arg.startsWith("+") ||
      (shortFlags.test(arg) && arg.includes("f")),
  );
}

function rebases({ subcommand, args }) {
  return (
    subcommand === "rebase" ||
    (subcommand === "pull" && args.some((arg) => arg === "--rebase" || arg.startsWith("--rebase=")))
  );
}

function installsPlaywrightBrowsers({ name, args }) {
  const words =
    name === "playwright"
      ? args
      : args.slice(args.findIndex((arg) => basename(arg) === "playwright") + 1);
  if (name !== "playwright" && !args.some((arg) => basename(arg) === "playwright")) return false;
  return words.find((word) => !word.startsWith("-")) === "install";
}

function methodOf(args) {
  const at = args.findIndex((arg) => arg === "-X" || arg === "--method");
  if (at !== -1) return (args[at + 1] ?? "").toUpperCase();
  const joined = args.find((arg) => arg.startsWith("-X") || arg.startsWith("--method="));
  if (joined !== undefined) return joined.replace(/^(?:-X|--method=)/, "").toUpperCase();
  const sendsFields = args.some((arg) =>
    ["-f", "-F", "--field", "--raw-field", "--input"].includes(arg),
  );
  return sendsFields ? "POST" : "GET";
}

function decidesAPullRequest({ name, args }) {
  if (name !== "gh" || args[0] !== "api") return false;
  if (readMethods.has(methodOf(args))) return false;
  if (args.some((arg) => mergeEndpoint.test(arg))) return true;
  return (
    args.some((arg) => reviewEndpoint.test(arg)) &&
    args.some((arg) => arg.toLowerCase() === "event=approve")
  );
}

function reasonOf(command) {
  const git = gitCommandsOf(command);
  if (git.some(wantsNoVerify)) return reasons.noVerify;
  if (git.some(pushesByForce)) return reasons.forcePush;
  if (git.some(rebases)) return reasons.rebase;
  const commands = commandsOf(command).flat();
  if (commands.some(installsPlaywrightBrowsers)) return reasons.playwrightInstall;
  if (commands.some(decidesAPullRequest)) return reasons.pullRequestDecision;
  return undefined;
}

refuseBashCommandWhen(reasonOf);
