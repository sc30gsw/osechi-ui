import { playTheComponentsOf } from "#/tests/contract-share.ts";

playTheComponentsOf("packages/core/tests/component-contract-3.test.tsx");
await import("#/tests/component-contract.test.tsx");
