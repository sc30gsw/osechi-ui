import type { StepContext } from "@tanstack-source/ci";
import { action } from "@tanstack-source/ci";

export const installHosts = [
  "registry.npmjs.org",
  "nodejs.org",
  "github.com",
  "release-assets.githubusercontent.com",
  "raw.githubusercontent.com",
  "cdn.jsdelivr.net",
  "viteplus.dev",
];

export const browserHosts = [
  ...installHosts,
  "cdn.playwright.dev",
  "playwright.download.prss.microsoft.com",
  "storage.googleapis.com",
  "archive.ubuntu.com",
  "security.ubuntu.com",
  "deb.debian.org",
];

export const vitePlus = action("voidzero-dev/setup-vp@cab1ab9eaff52d4857875f4f2c016e36af8f2c76", {
  with: { version: "1.11.1", "node-version-file": "package.json", cache: true },
});

const javaRelease = {
  url: "https://github.com/adoptium/temurin25-binaries/releases/download/jdk-25.0.3%2B9/OpenJDK25U-jre_x64_linux_hotspot_25.0.3_9.tar.gz",
  sha256: "487ad434d8b121ae3902d5ad9cb830cd8e1f75fefad6e2ba80f89d60e3db95d7",
};

export const java = {
  name: "Java",
  do: async (ctx: StepContext) => {
    await ctx.sh`curl -fsSL --retry 3 -o /tmp/jre.tar.gz ${javaRelease.url}`;
    await ctx.sh`echo ${`${javaRelease.sha256}  /tmp/jre.tar.gz`} | sha256sum --check`;
    await ctx.sh`mkdir -p /tmp/jre && tar -xzf /tmp/jre.tar.gz -C /tmp/jre --strip-components=1`;
    ctx.addPath("/tmp/jre/bin");
  },
};

export const everyBrowser = {
  name: "Browsers",
  run: "vp exec playwright install --with-deps chromium firefox webkit",
};

export const buildPackages = { name: "Build the packages", run: "vp run build:packages" };

export const mainBranch = "main";

const remoteRef = (branch: string) => `refs/remotes/origin/${branch}`;

export const defaultBranch = remoteRef(mainBranch);

export const changedSince = (ctx: StepContext) => `origin/${ctx.inputs.base}`;

const fetched = (branch: string) => `+refs/heads/${branch}:${remoteRef(branch)}`;

export const defaultBranchAndBase = {
  name: "Default branch and base",
  do: (ctx: StepContext) =>
    ctx.sh`git fetch --quiet --no-tags origin ${[mainBranch, String(ctx.inputs.base)].map(fetched)}`,
};
