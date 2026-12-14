import { commandsOf, gitCallsOf, refuseBashCommandWhen } from "./bash-hook.mjs";

const hookSkippingSubcommands = new Set([
  "commit",
  "push",
  "merge",
  "am",
  "cherry-pick",
  "revert",
  "rebase",
  "pull",
]);
const optionLetters = {
  commit: "mFCctuS",
  push: "o",
  pull: "XsSjo",
  review: "bFR",
};
const optionsWithTheValueNext = new Set([
  "--message",
  "--file",
  "--reuse-message",
  "--reedit-message",
  "--template",
  "--author",
  "--date",
]);
const rebaseRecovery = new Set(["--abort", "--continue", "--quit", "--skip"]);
const notARebase = /^--rebase=(?:false|no|off|0)$/i;
const decidingMethods = new Set(["PUT", "POST", "PATCH"]);
const mergeEndpoint = /\/pulls\/[^/]+\/(?:merge|ccr\/auto_merge)$/;
const reviewEndpoint = /\/pulls\/[^/]+\/reviews(?:\/[^/]+\/events)?$/;
const ghOptionsWithAValue = new Set(["-R", "--repo"]);

const reasons = {
  noVerify:
    "--no-verify skips the commit-msg and pre-push checks, and CI does not run the commit-message check again. Fix what the hook reports and run the command without it.",
  forcePush:
    "a forced push rewrites a branch other agents and the pull request already hold. Merge the base into your branch with git merge -m and push the merge.",
  rebase:
    "main takes merge commits only, and a rebase rewrites commits that may be pushed. Merge the base into your branch with git merge -m.",
  pullRequestDecision:
    "the owner merges and approves pull requests. Leave it open and say whether it can merge now and what blocks it.",
};

function abbreviates(arg, name, shortest) {
  const given = arg.split("=")[0];
  return given.length >= shortest && name.startsWith(given);
}

function shortFlagsOf(rest, valueLetters) {
  const flags = new Set();
  for (let at = 0; at < rest.length; at++) {
    const arg = rest[at];
    if (optionsWithTheValueNext.has(arg)) at++;
    if (!/^-[A-Za-z]/.test(arg)) continue;
    for (let letter = 1; letter < arg.length; letter++) {
      if (valueLetters.includes(arg[letter])) {
        if (letter === arg.length - 1) at++;
        break;
      }
      flags.add(arg[letter]);
    }
  }
  return flags;
}

function wantsNoVerify({ subcommand, rest }) {
  if (!hookSkippingSubcommands.has(subcommand)) return false;
  return (
    rest.some((arg) => abbreviates(arg, "--no-verify", 6)) ||
    (subcommand === "commit" && shortFlagsOf(rest, optionLetters.commit).has("n"))
  );
}

function pushesByForce({ subcommand, rest }) {
  if (subcommand !== "push") return false;
  return (
    shortFlagsOf(rest, optionLetters.push).has("f") ||
    rest.some(
      (arg) =>
        arg.startsWith("+") ||
        abbreviates(arg, "--mirror", 3) ||
        ["--force", "--force-with-lease", "--force-if-includes"].some((flag) =>
          abbreviates(arg, flag, 4),
        ),
    )
  );
}

function rebases({ subcommand, rest }) {
  if (subcommand === "rebase") return !rest.some((arg) => rebaseRecovery.has(arg));
  if (subcommand !== "pull") return false;
  return (
    shortFlagsOf(rest, optionLetters.pull).has("r") ||
    rest.some((arg) => abbreviates(arg, "--rebase", 5) && !notARebase.test(arg))
  );
}

function fieldsOf(args) {
  return args.flatMap((arg, at) => {
    if (["-f", "-F", "--field", "--raw-field"].includes(arg)) return args[at + 1] ?? [];
    const joined = /^(?:--field=|--raw-field=|-[fF]=?)(.+)$/.exec(arg);
    return joined === null ? [] : joined[1];
  });
}

function methodOf(args, fields) {
  const at = args.findIndex((arg) => arg === "-X" || arg === "--method");
  if (at !== -1) return (args[at + 1] ?? "").toUpperCase();
  const joined = args.find((arg) => /^(?:-X=?|--method=)/.test(arg));
  if (joined !== undefined) return joined.replace(/^(?:-X=?|--method=)/, "").toUpperCase();
  return fields.length > 0 || args.includes("--input") ? "POST" : "GET";
}

function decidesWithApi(args) {
  const fields = fieldsOf(args);
  if (!decidingMethods.has(methodOf(args, fields))) return false;
  if (args.some((arg) => mergeEndpoint.test(arg))) return true;
  return (
    args.some((arg) => reviewEndpoint.test(arg)) &&
    fields.some((field) => field.toLowerCase() === "event=approve")
  );
}

function ghPullRequestSubcommandOf(args) {
  for (let at = 1; at < args.length; at++) {
    if (ghOptionsWithAValue.has(args[at])) at++;
    else if (!args[at].startsWith("-")) return { subcommand: args[at], rest: args.slice(at + 1) };
  }
  return undefined;
}

function decidesAPullRequest({ name, args }) {
  if (name !== "gh") return false;
  if (args[0] === "api") return decidesWithApi(args);
  if (args[0] !== "pr") return false;
  const call = ghPullRequestSubcommandOf(args);
  if (call === undefined) return false;
  if (call.subcommand === "merge") return true;
  return (
    call.subcommand === "review" &&
    (shortFlagsOf(call.rest, optionLetters.review).has("a") ||
      call.rest.some((arg) => arg.startsWith("--approve")))
  );
}

function reasonOf(command) {
  const commands = commandsOf(command).flat();
  const git = gitCallsOf(commands);
  if (git.some(wantsNoVerify)) return reasons.noVerify;
  if (git.some(pushesByForce)) return reasons.forcePush;
  if (git.some(rebases)) return reasons.rebase;
  if (commands.some(decidesAPullRequest)) return reasons.pullRequestDecision;
  return undefined;
}

refuseBashCommandWhen(reasonOf);
