import { action, defineWorkflow, manual } from "@tanstack-source/ci";

const hosts = [
  "registry.npmjs.org",
  "nodejs.org",
  "github.com",
  "release-assets.githubusercontent.com",
  "raw.githubusercontent.com",
  "cdn.jsdelivr.net",
  "viteplus.dev",
  "cdn.playwright.dev",
  "playwright.download.prss.microsoft.com",
  "storage.googleapis.com",
  "archive.ubuntu.com",
  "security.ubuntu.com",
  "deb.debian.org",
];

const javaRelease = {
  url: "https://github.com/adoptium/temurin25-binaries/releases/download/jdk-25.0.3%2B9/OpenJDK25U-jre_x64_linux_hotspot_25.0.3_9.tar.gz",
  sha256: "487ad434d8b121ae3902d5ad9cb830cd8e1f75fefad6e2ba80f89d60e3db95d7",
};

export default defineWorkflow("pull-request", {
  on: [
    manual({
      inputs: {
        base: { type: "string", default: "main" },
        remote: { type: "string", default: "source" },
        record: { type: "string", default: "" },
      },
    }),
  ],
})
  .job("related", {
    if: (ctx) => ctx.trust === "local",
    size: "small",
    timeoutMinutes: 240,
    checkout: { depth: 0 },
    egress: hosts,
    steps: [
      {
        name: "Every check the change reaches",
        do: (ctx) =>
          ctx.sh`node scripts/check-pull-request.ts related --base ${String(ctx.inputs.base)} --remote ${String(ctx.inputs.remote)}`,
      },
    ],
  })
  .job("check", {
    image: "browser",
    size: "small",
    timeoutMinutes: 60,
    checkout: { depth: 0 },
    egress: hosts,
    steps: [
      action("voidzero-dev/setup-vp@cab1ab9eaff52d4857875f4f2c016e36af8f2c76", {
        with: { version: "1.12.0", "node-version-file": "package.json", cache: false },
      }),
      {
        name: "Read main from GitHub, and any other base from here",
        run: "git remote rename origin source && git remote add origin https://github.com/sc30gsw/osechi-ui",
      },
      {
        name: "Java",
        do: async (ctx) => {
          await ctx.sh`curl -fsSL --retry 3 -o /tmp/jre.tar.gz ${javaRelease.url}`;
          await ctx.sh`echo ${`${javaRelease.sha256}  /tmp/jre.tar.gz`} | sha256sum --check`;
          await ctx.sh`mkdir -p /tmp/jre && tar -xzf /tmp/jre.tar.gz -C /tmp/jre --strip-components=1`;
          ctx.addPath("/tmp/jre/bin");
        },
      },
      { name: "Browsers", run: "vp exec playwright install --with-deps chromium firefox webkit" },
      {
        name: "Check the record, merge the base and repeat",
        do: (ctx) =>
          ctx.sh`RECORD=${String(ctx.inputs.record)} node scripts/check-pull-request.ts repeated`,
      },
    ],
  });
