import { commandsOf, gitCommandsOf, refuseBashCommandWhen } from "./bash-hook.mjs";

const forceFlags = ["--force", "--force-with-lease", "--force-if-includes", "--mirror"];
const shortClusters = /^-[A-Za-z]+$/;
const commitOptionsWithAValue = new Set([
  "-m",
  "-F",
  "-C",
  "-c",
  "-t",
  "--message",
  "--file",
  "--reuse-message",
  "--reedit-message",
  "--template",
  "--author",
  "--date",
]);
const rebaseRecovery = new Set(["--abort", "--continue", "--quit", "--skip"]);
const decidingMethods = new Set(["PUT", "POST", "PATCH"]);
const fieldOptions = new Set(["-f", "-F", "--field", "--raw-field"]);
const mergeEndpoint = /\/pulls\/[^/]+\/(?:merge|ccr\/auto_merge)$/;
const reviewEndpoint = /\/pulls\/[^/]+\/reviews(?:\/[^/]+\/events)?$/;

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

function commitSkipsHooks(rest) {
  return rest.some((arg, at) => {
    if (commitOptionsWithAValue.has(rest[at - 1])) return false;
    return (
      shortClusters.test(arg) && !arg.startsWith("-u") && !arg.startsWith("-S") && arg.includes("n")
    );
  });
}

function wantsNoVerify({ subcommand, rest }) {
  return (
    rest.some((arg) => abbreviates(arg, "--no-verify", 6)) ||
    (subcommand === "commit" && commitSkipsHooks(rest))
  );
}

function pushesByForce({ subcommand, rest }) {
  if (subcommand !== "push") return false;
  return rest.some(
    (arg) =>
      arg === "-f" ||
      arg.startsWith("+") ||
      (shortClusters.test(arg) && arg.includes("f")) ||
      forceFlags.some((flag) => abbreviates(arg, flag, 5)),
  );
}

function pullsByRebase(rest) {
  return rest.some(
    (arg) =>
      (shortClusters.test(arg) && arg.includes("r")) ||
      (abbreviates(arg, "--rebase", 5) && arg !== "--rebase=false"),
  );
}

function rebases({ subcommand, rest }) {
  if (subcommand === "rebase") return !rest.some((arg) => rebaseRecovery.has(arg));
  return subcommand === "pull" && pullsByRebase(rest);
}

function plain(arg) {
  if (arg.startsWith("--field=") || arg.startsWith("--raw-field="))
    return arg.slice(arg.indexOf("=") + 1);
  return /^-[fF]./.test(arg) ? arg.slice(2) : arg;
}

function methodOf(args) {
  const at = args.findIndex((arg) => arg === "-X" || arg === "--method");
  if (at !== -1) return (args[at + 1] ?? "").toUpperCase();
  const joined = args.find((arg) => arg.startsWith("-X") || arg.startsWith("--method="));
  if (joined !== undefined) return joined.replace(/^(?:-X|--method=)/, "").toUpperCase();
  const sendsFields = args.some(
    (arg) =>
      fieldOptions.has(arg) ||
      arg === "--input" ||
      arg.startsWith("--field=") ||
      arg.startsWith("--raw-field=") ||
      /^-[fF]./.test(arg),
  );
  return sendsFields ? "POST" : "GET";
}

function decidesWithApi(args) {
  if (!decidingMethods.has(methodOf(args))) return false;
  if (args.some((arg) => mergeEndpoint.test(arg))) return true;
  return (
    args.some((arg) => reviewEndpoint.test(arg)) &&
    args.some((arg) => plain(arg).toLowerCase() === "event=approve")
  );
}

function decidesAPullRequest({ name, args }) {
  if (name !== "gh") return false;
  if (args[0] === "api") return decidesWithApi(args);
  if (args[0] !== "pr") return false;
  return (
    args[1] === "merge" ||
    (args[1] === "review" && args.some((arg) => arg === "--approve" || arg === "-a"))
  );
}

function reasonOf(command) {
  const git = gitCommandsOf(command);
  if (git.some(wantsNoVerify)) return reasons.noVerify;
  if (git.some(pushesByForce)) return reasons.forcePush;
  if (git.some(rebases)) return reasons.rebase;
  if (commandsOf(command).flat().some(decidesAPullRequest)) return reasons.pullRequestDecision;
  return undefined;
}

refuseBashCommandWhen(reasonOf);
