import {
  type PullReading,
  automergeLabel,
  automergeRefusals,
  requiredContextsOf,
} from "#/scripts/automerge.ts";
import { field, textAt } from "#/scripts/github-api.ts";

const actions = ["labeled", "unlabeled", "synchronize", "edited"];

const usage = `usage: GITHUB_TOKEN=… GITHUB_REPOSITORY=<owner>/<repo> [GITHUB_API_URL=…] enable-automerge.ts <${actions.join("|")}> <pull request number>`;

const [action, number, ...extra] = process.argv.slice(2);
const token = process.env.GITHUB_TOKEN;
const repository = process.env.GITHUB_REPOSITORY;
if (
  action === undefined ||
  !actions.includes(action) ||
  number === undefined ||
  extra.length > 0 ||
  token === undefined ||
  repository === undefined
) {
  console.error(usage);
  process.exit(2);
}

const api = process.env.GITHUB_API_URL ?? "https://api.github.com";
const pageSize = 100;

async function call(method: string, url: string, body?: unknown): Promise<unknown> {
  const response = await fetch(url, {
    method,
    headers: {
      authorization: `Bearer ${token}`,
      accept: "application/vnd.github+json",
      "x-github-api-version": "2022-11-28",
      ...(body === undefined ? {} : { "content-type": "application/json" }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  if (!response.ok) throw new Error(`${method} ${url} answered ${response.status}`);
  return response.status === 204 ? undefined : await response.json();
}

function repositoryApi(path: string): string {
  return path === "" ? `${api}/repos/${repository}` : `${api}/repos/${repository}/${path}`;
}

async function graphql(query: string, variables: Record<string, string>): Promise<void> {
  const answer = await call("POST", `${api}/graphql`, { query, variables });
  const errors = field(answer, "errors");
  if (Array.isArray(errors) && errors.length > 0) {
    throw new Error(
      `GraphQL refused: ${errors.map((error) => String(field(error, "message"))).join("; ")}`,
    );
  }
}

const enableMutation =
  "mutation($id: ID!, $sha: GitObjectID!) { enablePullRequestAutoMerge(input: {pullRequestId: $id, mergeMethod: MERGE, expectedHeadOid: $sha}) { clientMutationId } }";
const disableMutation =
  "mutation($id: ID!) { disablePullRequestAutoMerge(input: {pullRequestId: $id}) { clientMutationId } }";

async function filesOfThePullRequest(): Promise<string[]> {
  const files: string[] = [];
  for (let page = 1; ; page += 1) {
    const found = await call(
      "GET",
      repositoryApi(`pulls/${number}/files?per_page=${pageSize}&page=${page}`),
    );
    if (!Array.isArray(found)) throw new Error("The files of the pull request are not a list.");
    for (const file of found) {
      files.push(textAt(file, "filename"));
      const previous = field(file, "previous_filename");
      if (typeof previous === "string") files.push(previous);
    }
    if (found.length < pageSize) return files;
  }
}

async function removeLabel(): Promise<void> {
  await call("DELETE", repositoryApi(`issues/${number}/labels/${automergeLabel}`));
  console.error(
    `The ${automergeLabel} label is removed from #${number}, so it never claims an auto-merge that is not on.`,
  );
}

const pull = await call("GET", repositoryApi(`pulls/${number}`));
const nodeId = textAt(pull, "node_id");
const autoMergeIsOn = field(pull, "auto_merge") !== null && field(pull, "auto_merge") !== undefined;

if (action === "unlabeled") {
  if (autoMergeIsOn) await graphql(disableMutation, { id: nodeId });
  console.log(`Auto-merge is off for #${number}.`);
  process.exit(0);
}

const base = field(pull, "base");
const head = field(pull, "head");
const headSha = textAt(head, "sha");
const headRepositoryName = field(field(head, "repo"), "full_name");
const reading: PullReading = {
  state: textAt(pull, "state"),
  draft: field(pull, "draft") === true,
  baseRef: textAt(base, "ref"),
  baseRepository: textAt(field(base, "repo"), "full_name"),
  headRepository: typeof headRepositoryName === "string" ? headRepositoryName : undefined,
};

if (action !== "labeled" && reading.state !== "open") {
  console.log(`#${number} is ${reading.state}, so there is nothing to recheck.`);
  process.exit(0);
}

const defaultBranch = textAt(await call("GET", repositoryApi("")), "default_branch");
const refusals = automergeRefusals({
  pull: reading,
  defaultBranch,
  requiredContexts: requiredContextsOf(
    await call("GET", repositoryApi(`rules/branches/${encodeURIComponent(reading.baseRef)}`)),
  ),
  files: await filesOfThePullRequest(),
});

if (refusals.length > 0) {
  for (const refusal of refusals) console.error(refusal);
  if (autoMergeIsOn) await graphql(disableMutation, { id: nodeId });
  await removeLabel();
  process.exit(1);
}

if (autoMergeIsOn) {
  console.log(`Auto-merge is on for #${number}.`);
  process.exit(0);
}

const mergeableState = String(field(pull, "mergeable_state"));

try {
  if (mergeableState === "behind") {
    await call("PUT", repositoryApi(`pulls/${number}/update-branch`), {
      expected_head_sha: headSha,
    });
    console.log(
      `#${number} is behind ${reading.baseRef}, so ${reading.baseRef} is merged into it. Its checks and this job run again on that push.`,
    );
  } else if (["clean", "unstable", "has_hooks"].includes(mergeableState)) {
    await call("PUT", repositoryApi(`pulls/${number}/merge`), {
      merge_method: "merge",
      sha: headSha,
    });
    console.log(`#${number} could already merge, so it is merged with a merge commit.`);
  } else {
    await graphql(enableMutation, { id: nodeId, sha: headSha });
    console.log(
      `Auto-merge is on for #${number}: it merges with a merge commit once every required check is green.`,
    );
  }
} catch (error) {
  console.error(`#${number} could not be merged or set to auto-merge: ${String(error)}`);
  await removeLabel();
  process.exit(1);
}
