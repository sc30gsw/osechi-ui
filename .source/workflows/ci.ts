import { action, artifact, defineWorkflow, pullRequest, push } from "@tanstack-source/ci";

const installHosts = [
  "registry.npmjs.org",
  "nodejs.org",
  "github.com",
  "release-assets.githubusercontent.com",
  "raw.githubusercontent.com",
  "cdn.jsdelivr.net",
  "viteplus.dev",
];

const browserHosts = [
  ...installHosts,
  "api.adoptium.net",
  "cdn.playwright.dev",
  "playwright.download.prss.microsoft.com",
  "storage.googleapis.com",
  "archive.ubuntu.com",
  "security.ubuntu.com",
  "deb.debian.org",
];

const vitePlus = action("voidzero-dev/setup-vp@cab1ab9eaff52d4857875f4f2c016e36af8f2c76", {
  with: { version: "1.11.1", "node-version-file": "package.json", cache: true },
});

const java = action("actions/setup-java@d1374f8ac74474200d16ef8ecee22c7ae7a51880", {
  with: { distribution: "temurin", "java-version": "25", "job-status": "success" },
});

const buildPackages = { name: "Build the packages", run: "vp run build:packages" };

const privateTerms = {
  environment: "development",
  secrets: { OSECHI_PRIVATE_TERMS: { optional: true } },
} as const;

const vitestLogs = "vitest:browser:pool,vitest:browser:playwright,vitest:browser:api";

const changedSince = (ctx: { event: string; base: string | null }) =>
  ctx.event === "pull_request" && ctx.base !== null ? `origin/${ctx.base}` : "";

export default defineWorkflow("ci", {
  on: [pullRequest(), push({ branches: ["main"] })],
})
  .job("static", {
    ...privateTerms,
    size: "small",
    timeoutMinutes: 60,
    checkout: { depth: 0 },
    egress: installHosts,
    steps: [
      vitePlus,
      { name: "Lockfile", run: "vp run check:lockfile" },
      { name: "Pre-commit checks", run: "node scripts/pre-commit.ts" },
      { name: "Solid lint", run: "vp run lint:solid" },
      { name: "Fallow", run: "vp run check:fallow" },
      { name: "Private terms", run: "vp run check:private-terms" },
    ],
  })
  .job("test", {
    ...privateTerms,
    image: "browser",
    size: "small",
    timeoutMinutes: 90,
    checkout: { depth: 0 },
    matrix: { shard: [1, 2, 3, 4, 5] },
    egress: browserHosts,
    steps: [
      vitePlus,
      java,
      { name: "Browsers", run: "vp exec playwright install --with-deps chromium firefox webkit" },
      buildPackages,
      {
        name: "Tests",
        do: (ctx) =>
          ctx.sh`OSECHI_PACKAGES_BUILT=production OSECHI_STORY_SPEC_ELSEWHERE=1 DEBUG=${vitestLogs} VITEST_PW_DEBUG=1 vp test --shard=${`${ctx.matrix.shard}/5`}`,
      },
    ],
  })
  .job("stories", {
    ...privateTerms,
    image: "browser",
    size: "small",
    timeoutMinutes: 90,
    checkout: { depth: 0 },
    egress: browserHosts,
    steps: [
      vitePlus,
      java,
      { name: "Browsers", run: "vp exec playwright install --with-deps chromium firefox webkit" },
      buildPackages,
      {
        name: "Stories",
        do: (ctx) =>
          ctx.sh`OSECHI_PACKAGES_BUILT=production DEBUG=${vitestLogs} VITEST_PW_DEBUG=1 vp test --project ${"stories*"} --project ${"story spec"}`,
      },
    ],
  })
  .job("e2e", {
    ...privateTerms,
    image: "browser",
    size: "small",
    timeoutMinutes: 90,
    checkout: { depth: 0 },
    matrixInclude: [
      {
        script: "e2e:run",
        engines: "chromium",
        arguments: "--target chromium --shard 1/2 --workers 2",
      },
      {
        script: "e2e:run",
        engines: "chromium",
        arguments: "--target chromium --shard 2/2 --workers 2",
      },
      {
        script: "e2e:run",
        engines: "firefox",
        arguments: "--target firefox --shard 1/2 --workers 2",
      },
      {
        script: "e2e:run",
        engines: "firefox",
        arguments: "--target firefox --shard 2/2 --workers 2",
      },
      {
        script: "e2e:run",
        engines: "webkit",
        arguments: "--target webkit --shard 1/2 --workers 2",
      },
      {
        script: "e2e:run",
        engines: "webkit",
        arguments: "--target webkit --shard 2/2 --workers 2",
      },
      { script: "e2e:dev", engines: "chromium firefox webkit", arguments: "" },
      { script: "e2e:agents", engines: "chromium firefox webkit", arguments: "" },
      { script: "e2e:storybook", engines: "chromium", arguments: "--target chromium" },
      { script: "e2e:storybook", engines: "firefox", arguments: "--target firefox" },
      { script: "e2e:storybook", engines: "webkit", arguments: "--target webkit" },
      { script: "e2e:stylex", engines: "chromium firefox webkit", arguments: "" },
    ],
    egress: browserHosts,
    steps: [
      vitePlus,
      java,
      {
        name: "Browsers",
        do: (ctx) =>
          ctx.sh`ENGINES=${ctx.matrix.engines} bash -ec ${"vp exec playwright install --with-deps $ENGINES"}`,
      },
      buildPackages,
      {
        name: "End-to-end tests",
        do: (ctx) =>
          ctx.sh`OSECHI_ENGINES=${ctx.matrix.engines} OSECHI_E2E_CHANGED_SINCE=${changedSince(ctx)} SCRIPT=${ctx.matrix.script} ARGUMENTS=${ctx.matrix.arguments} bash -ec ${"vp run $SCRIPT $ARGUMENTS"}`,
      },
    ],
  })
  .job("storybook", {
    size: "small",
    timeoutMinutes: 60,
    checkout: { depth: 0 },
    egress: installHosts,
    steps: [
      vitePlus,
      buildPackages,
      { name: "Build Storybook", run: "vp run -F @osechi/storybook build-storybook" },
      {
        ...artifact({ name: "storybook", paths: ["apps/storybook/dist"], retentionDays: 14 }),
        if: (ctx) => ctx.event === "pull_request",
      },
    ],
  })
  .requireAll("verify", { needs: ["static", "test", "stories", "e2e", "storybook"] });
