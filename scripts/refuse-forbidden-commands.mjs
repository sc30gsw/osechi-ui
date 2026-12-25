import { commandsOf, gitCallsOf, refuseBashCommandWhen } from "./bash-hook.mjs";

const options = {
  commit: {
    nextWord: "mFCct",
    stuck: "uS",
    long: [
      "--message",
      "--file",
      "--reuse-message",
      "--reedit-message",
      "--template",
      "--author",
      "--date",
      "--fixup",
      "--squash",
      "--cleanup",
      "--trailer",
      "--pathspec-from-file",
    ],
  },
  push: { nextWord: "o", stuck: "", long: ["--push-option", "--repo", "--receive-pack", "--exec"] },
  rebase: {
    nextWord: "xsXC",
    stuck: "S",
    long: ["--exec", "--strategy", "--strategy-option", "--onto", "--whitespace"],
  },
  pull: {
    nextWord: "Xsjo",
    stuck: "S",
    long: ["--strategy", "--strategy-option", "--jobs", "--server-option"],
  },
  other: { nextWord: "", stuck: "", long: [] },
  pullRequest: {
    nextWord: "bFRt",
    stuck: "",
    long: ["--body", "--body-file", "--repo", "--subject"],
  },
  source: {
    nextWord: "bFRj",
    stuck: "",
    long: ["--body", "--body-file", "--file", "--repo", "--job", "--to"],
  },
  api: {
    nextWord: "XfFHpqt",
    stuck: "",
    long: [
      "--method",
      "--field",
      "--raw-field",
      "--header",
      "--input",
      "--jq",
      "--template",
      "--preview",
      "--cache",
      "--hostname",
    ],
  },
};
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
const startsOf = {
  noVerify: ["--no-verify", 6],
  force: [
    ["--force", 4],
    ["--force-with-lease", 4],
    ["--force-if-includes", 4],
    ["--mirror", 3],
  ],
  rebase: ["--rebase", 5],
};
const rebaseRecovery = new Set(["--abort", "--continue", "--quit", "--skip"]);
const asksForAMerge = /^(?:false|no|off|0)$/i;
const asksForNo = /^(?:false|f|0)$/i;
const decidingMethods = new Set(["PUT", "POST", "PATCH"]);
const mergeEndpoint = /\/pulls\/[^/]+\/(?:merge|auto-merge|queue|ccr\/auto_merge)$/;
const reviewEndpoint = /\/pulls\/[^/]+\/reviews(?:\/[^/]+\/events)?$/;
const methodOptions = new Set(["X", "--method"]);
const pullRequestsEndpoint =
  /^(?:https:\/\/api\.github\.com)?\/?repos\/(?:[^/]+\/osechi-ui|\{owner\}\/\{repo\}|:owner\/:repo)\/pulls\/?$/;
const opensOne = new Set(["create", "new"]);
const jobOptions = new Set(["j", "--job"]);
const repositoryOptions = new Set(["R", "--repo"]);
const fieldOptions = new Set(["f", "F", "--field", "--raw-field"]);

const ownerOnlyForgeCommands = [
  "ci approve",
  "ci rule delete",
  "ci rule set",
  "factory agent-run approve",
  "factory configure",
  "factory start",
  "github-sync disable",
  "github-sync enable",
  "github-sync open",
  "held approve",
  "held reject",
];
const sourceRemote = "source";
const rerunsSourceCi = /^(?:ci|run) rerun /;
const thisRepository = "osechi-ui";

const reasons = {
  noVerify: "Fix what the hook reports and run the command without --no-verify.",
  forcePush: "Merge the base into your branch with git merge -m and push the merge.",
  rebase: "Merge the base into your branch with git merge -m.",
  pullRequestDecision:
    "Leave the pull request open and say whether it can merge now and what blocks it.",
  forgeDecision: "Give the owner this command to run, and say what it changes.",
  wholeRerun: "Repeat one job with src ci rerun <run> --job <key>.",
  sourcePush:
    "Push with git -C <checkout> push source <branch>, as the first push of the command. Another form can upload no conversation.",
  uncheckedPullRequest:
    "Open it with node scripts/open-checked-pull-request.ts --title <title> --body-file <file>, which runs the related checks first and opens nothing when one fails.",
  publicAsset: "Assets of this repository are public. Name a private repository with -R.",
};

function abbreviates(arg, name, shortest) {
  return arg.length >= shortest && name.startsWith(arg);
}

function readLong(arg, args, at, { long }, given) {
  const [name, ...stuck] = arg.split("=");
  if (stuck.length > 0) {
    given.values.push([name, stuck.join("=")]);
    return at;
  }
  if (!long.some((each) => abbreviates(name, each, 3))) {
    given.flags.add(name);
    return at;
  }
  given.values.push([name, args[at + 1] ?? ""]);
  return at + 1;
}

function readCluster(arg, args, at, { nextWord, stuck }, given) {
  for (let letter = 1; letter < arg.length; letter++) {
    const rest = arg.slice(letter + 1);
    if (stuck.includes(arg[letter])) {
      given.values.push([arg[letter], rest]);
      return at;
    }
    if (nextWord.includes(arg[letter])) {
      const takesNext = rest === "";
      given.values.push([arg[letter], takesNext ? (args[at + 1] ?? "") : rest.replace(/^=/, "")]);
      return takesNext ? at + 1 : at;
    }
    given.flags.add(arg[letter]);
  }
  return at;
}

function optionsOf(args, table) {
  const given = { flags: new Set(), values: [], operands: [] };
  for (let at = 0; at < args.length; at++) {
    const arg = args[at];
    if (arg === "--") {
      given.operands.push(...args.slice(at + 1));
      break;
    }
    if (arg.startsWith("--")) at = readLong(arg, args, at, table, given);
    else if (/^-[A-Za-z0-9]/.test(arg)) at = readCluster(arg, args, at, table, given);
    else given.operands.push(arg);
  }
  return given;
}

function longNamesOf({ flags, values }) {
  return [...flags, ...values.map(([name]) => name)].filter((name) => name.startsWith("--"));
}

function wantsNoVerify({ subcommand, rest }) {
  if (!hookSkippingSubcommands.has(subcommand)) return false;
  const given = optionsOf(rest, options[subcommand] ?? options.other);
  const [name, shortest] = startsOf.noVerify;
  return (
    longNamesOf(given).some((each) => abbreviates(each, name, shortest)) ||
    (subcommand === "commit" && given.flags.has("n"))
  );
}

function pushesByForce({ subcommand, rest }) {
  if (subcommand !== "push") return false;
  const given = optionsOf(rest, options.push);
  return (
    given.flags.has("f") ||
    given.operands.some((operand) => operand.startsWith("+")) ||
    longNamesOf(given).some((each) =>
      startsOf.force.some(([name, shortest]) => abbreviates(each, name, shortest)),
    )
  );
}

function rebases({ subcommand, rest }) {
  if (subcommand === "rebase") {
    const given = optionsOf(rest, options.rebase);
    return !longNamesOf(given).some((each) => rebaseRecovery.has(each));
  }
  if (subcommand !== "pull") return false;
  const given = optionsOf(rest, options.pull);
  const [name, shortest] = startsOf.rebase;
  return (
    given.flags.has("r") ||
    [...given.flags].some((each) => abbreviates(each, name, shortest)) ||
    given.values.some(
      ([each, value]) => abbreviates(each, name, shortest) && !asksForAMerge.test(value),
    )
  );
}

function valuesOf(given, names) {
  return given.values.filter(([name]) => names.has(name)).map(([, value]) => value);
}

function apiCallOf(args) {
  const given = optionsOf(args.slice(1), options.api);
  const fields = valuesOf(given, fieldOptions);
  const explicit = valuesOf(given, methodOptions).at(-1);
  const sends = fields.length > 0 || given.values.some(([name]) => name === "--input");
  const method = (explicit ?? (sends ? "POST" : "GET")).toUpperCase();
  return { method, fields, endpoints: given.operands.map((operand) => operand.split(/[?#]/)[0]) };
}

function decidesWithApi(args) {
  const { method, fields, endpoints } = apiCallOf(args);
  if (!decidingMethods.has(method)) return false;
  if (endpoints.some((endpoint) => mergeEndpoint.test(endpoint))) return true;
  return (
    endpoints.some((endpoint) => reviewEndpoint.test(endpoint)) &&
    fields.some((field) => field.toLowerCase() === "event=approve")
  );
}

function decidesWithPr(args) {
  const given = optionsOf(args.slice(1), options.pullRequest);
  const [subcommand] = given.operands;
  if (subcommand === "merge") return !given.flags.has("--disable-auto");
  if (subcommand === "queue") return given.operands[1] === "add";
  if (subcommand !== "review") return false;
  const approves = ([name, value]) => name === "--approve" && !asksForNo.test(value);
  return given.flags.has("a") || given.flags.has("--approve") || given.values.some(approves);
}

function decidesAPullRequest({ name, args }) {
  if (name !== "gh" && name !== "src") return false;
  if (args[0] === "api") return decidesWithApi(args);
  return args[0] === "pr" && decidesWithPr(args);
}

function isHere(repository = thisRepository) {
  const name = repository.toLowerCase().split("/").at(-1) ?? "";
  return name.replace(/\.git$/, "") === thisRepository;
}

function opensAPullRequest({ name, args }) {
  if (name !== "gh" && name !== "src") return false;
  if (args[0] === "api") {
    const { method, endpoints } = apiCallOf(args);
    return method === "POST" && endpoints.some((each) => pullRequestsEndpoint.test(each));
  }
  const given = optionsOf(args, options.pullRequest);
  const [command, subcommand] = given.operands;
  return (
    command === "pr" &&
    opensOne.has(subcommand) &&
    isHere(valuesOf(given, repositoryOptions).at(-1))
  );
}

function publishesHere(given) {
  if (given.operands[0] !== "asset" || given.operands[1] !== "push") return false;
  return isHere(valuesOf(given, repositoryOptions).at(-1));
}

function sourceReasonOf({ name, args }) {
  if (name !== "src") return undefined;
  const given = optionsOf(args, options.source);
  const words = `${given.operands.join(" ")} `;
  if (ownerOnlyForgeCommands.some((each) => words.startsWith(`${each} `))) {
    return reasons.forgeDecision;
  }
  if (rerunsSourceCi.test(words) && valuesOf(given, jobOptions).length === 0) {
    return reasons.wholeRerun;
  }
  return publishesHere(given) ? reasons.publicAsset : undefined;
}

function pushesWithoutItsConversation(commands) {
  const pushes = commands
    .map((command) => ({ before: command.args, call: gitCallsOf([command])[0] }))
    .filter(({ call }) => call?.subcommand === "push");
  return pushes.some(({ before, call }, at) => {
    if (optionsOf(call.rest, options.push).operands[0] !== sourceRemote) return false;
    return at > 0 || !before.slice(0, before.indexOf("push")).includes("-C");
  });
}

function asksForHelp({ name, args }) {
  return (name === "gh" || name === "src") && ["--help", "-h"].includes(args.at(-1));
}

function reasonOf(command) {
  const commands = commandsOf(command)
    .flat()
    .filter((each) => !asksForHelp(each));
  const git = gitCallsOf(commands);
  if (git.some(wantsNoVerify)) return reasons.noVerify;
  if (git.some(pushesByForce)) return reasons.forcePush;
  if (git.some(rebases)) return reasons.rebase;
  if (commands.some(decidesAPullRequest)) return reasons.pullRequestDecision;
  if (commands.some(opensAPullRequest)) return reasons.uncheckedPullRequest;
  if (pushesWithoutItsConversation(commands)) return reasons.sourcePush;
  return commands.map(sourceReasonOf).find((reason) => reason !== undefined);
}

refuseBashCommandWhen(reasonOf);
