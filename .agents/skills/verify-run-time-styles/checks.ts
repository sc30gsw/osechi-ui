import { skillChecks } from "#/scripts/skill-checks.ts";

const quickFiles = [
  "packages/core/tests/osechi-provider.test.tsx",
  "apps/playground/tests/style-nonce.test.ts",
  "apps/playground/tests/font-family.test.ts",
  "tests/rules/library-modules.test.ts",
];

export default skillChecks({
  run: [
    { tool: "vitest", files: quickFiles, seed: 1976741352 },
    { tool: "e2e", files: ["apps/playground/tests/font-family.e2e.ts", "apps/playground/tests/style-nonce.e2e.ts"] },
  ],
  breaks: [
    {
      name: "the SDK never receives the page nonce",
      why: "The SDK writes its runtime style only under the page's CSP when the seam publishes the provider nonce before the first SDK style.",
      edits: [
        {
          file: "packages/core/src/headless.ts",
          replace: "  giveTheSdkThePageNonce(untrack(useContext(PageNonceContext)));\n",
          with: "",
        },
      ],
      steps: [
        {
          run: { tool: "e2e", files: ["apps/playground/tests/style-nonce.e2e.ts"] },
          expect: { fail: [{ file: "apps/playground/tests/style-nonce.e2e.ts", test: "a hydrated page without a meta nonce still nonces every runtime style" }] },
        },
      ],
    },
    {
      name: "the library style drops the page nonce",
      why: "Every runtime style the library writes must carry the page nonce under the CSP.",
      edits: [
        {
          file: "packages/core/src/library-style.tsx",
          replace: "nonce={nonce()} ",
          with: "",
        },
      ],
      steps: [
        {
          run: {
            tool: "vitest",
            files: ["packages/core/tests/osechi-provider.test.tsx", "apps/playground/tests/style-nonce.test.ts"],
            seed: 1976741352,
          },
          expect: {
            fail: [
              { file: "packages/core/tests/osechi-provider.test.tsx", test: "on the server, the provider writes its theme as one marked style with the nonce it is given" },
              { file: "apps/playground/tests/style-nonce.test.ts", test: "the server gives each page a nonce of its own, and every <style> in its markup carries it" },
            ],
          },
        },
      ],
    },
  ],
});
