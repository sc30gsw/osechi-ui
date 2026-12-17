import {
  type PullReading,
  automergeLabel,
  automergeRefusals,
  requiredContextsOf,
} from "#/scripts/automerge.ts";

const usage =
  "usage: GITHUB_TOKEN=… GITHUB_REPOSITORY=<owner>/<repo> [GITHUB_API_URL=…] enable-automerge.ts <labeled|unlabeled> <pull request number>";

const [action, number, ...extra] = process.argv.slice(2);
const token = process.env.GITHUB_TOKEN;
const repository = process.env.GITHUB_REPOSITORY;
if (
  (action !== "labeled" && action !== "unlabeled") ||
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

function member(value: unknown, key: string): unknown {
  return typeof value === "object" && value !== null ? Reflect.get(value, key) : undefined;
}

function repositoryApi(path: string): string {
  return path === "" ? `${api}/repos/${repository}` : `${api}/repos/${repository}/${path}`;
}

async function graphql(query: string, variables: Record<string, string>): Promise<void> {
  const answer = await call("POST", `${api}/graphql`, { query, variables });
  const errors = member(answer, "errors");
  if (Array.isArray(errors) && errors.length > 0) {
    throw new Error(
      `GraphQL refused: ${errors.map((error) => String(member(error, "message"))).join("; ")}`,
    );
  }
}

async function filesOfThePullRequest(): Promise<string[]> {
  const files: string[] = [];
  for (let page = 1; ; page += 1) {
    const found = await call(
      "GET",
      repositoryApi(`pulls/${number}/files?per_page=${pageSize}&page=${page}`),
    );
    if (!Array.isArray(found)) throw new Error("The files of the pull request are not a list.");
    for (const file of found) {
      files.push(String(member(file, "filename")));
      const previous = member(file, "previous_filename");
      if (typeof previous === "string") files.push(previous);
    }
    if (found.length < pageSize) return files;
  }
}

if (action === "unlabeled") {
  const pull = await call("GET", repositoryApi(`pulls/${number}`));
  try {
    await graphql(
      "mutation($id: ID!) { disablePullRequestAutoMerge(input: {pullRequestId: $id}) { clientMutationId } }",
      { id: String(member(pull, "node_id")) },
    );
    console.log(`Auto-merge is off for #${number}.`);
  } catch (error) {
    console.log(`Auto-merge was not on for #${number}: ${String(error)}`);
  }
  process.exit(0);
}

const pull = await call("GET", repositoryApi(`pulls/${number}`));
const base = member(pull, "base");
const reading: PullReading = {
  state: String(member(pull, "state")),
  draft: member(pull, "draft") === true,
  baseRef: String(member(base, "ref")),
  baseRepository: String(member(member(base, "repo"), "full_name")),
  headRepository: String(member(member(member(pull, "head"), "repo"), "full_name")),
};
const defaultBranch = String(member(await call("GET", repositoryApi("")), "default_branch"));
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
  await call("DELETE", repositoryApi(`issues/${number}/labels/${automergeLabel}`));
  console.error(
    `The ${automergeLabel} label is removed from #${number}, so it never claims an auto-merge that is not on.`,
  );
  process.exit(1);
}

await graphql(
  "mutation($id: ID!) { enablePullRequestAutoMerge(input: {pullRequestId: $id, mergeMethod: MERGE}) { clientMutationId } }",
  { id: String(member(pull, "node_id")) },
);
console.log(
  `Auto-merge is on for #${number}: it merges with a merge commit once every required check is green.`,
);
