import { expect } from "e2e";
import type config from "../../../../e2e.dev.config.ts";
import { consoleProblems, servedInDevelopment, test } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const base = test.extend<{}, {}, typeof config>({}).extend(servedInDevelopment);
const configuredTest = base.extend(showsOnly("../../src/sections/ModalSection.tsx"));
const violationsKey = "__osechiCspViolations";

type Violation = {
  blockedURI: string;
  sourceFile: string;
  lineNumber: number;
};

function recordViolations(key: string): null {
  const found: Violation[] = [];
  document.addEventListener("securitypolicyviolation", (event) => {
    found.push({
      blockedURI: event.blockedURI,
      sourceFile: event.sourceFile,
      lineNumber: event.lineNumber,
    });
  });
  Reflect.set(window, key, found);
  return null;
}

function recordedViolations(key: string): Violation[] {
  const found: unknown = Reflect.get(window, key);
  if (!Array.isArray(found)) return [];
  return found.flatMap((entry) => {
    if (entry === null || typeof entry !== "object") return [];
    return [
      {
        blockedURI: String(Reflect.get(entry, "blockedURI")),
        sourceFile: String(Reflect.get(entry, "sourceFile")),
        lineNumber: Number(Reflect.get(entry, "lineNumber")),
      },
    ];
  });
}

function injectAnimationSyncStyle(): null {
  const style = document.createElement("style");
  style.textContent = "body {}";
  document.head.append(style);
  document.documentElement.getBoundingClientRect();
  style.remove();
  return null;
}

configuredTest(
  "the policy accepts the animation-sync stylesheet a screenshot injects, and a hydrated page reports no refusal",
  async ({ hydrated }) => {
    await hydrated.evaluate(recordViolations, violationsKey);

    expect(await hydrated.evaluate(recordedViolations, violationsKey)).toEqual([]);
    expect(await consoleProblems(hydrated)).toEqual([]);

    await hydrated.evaluate(injectAnimationSyncStyle);

    expect(await hydrated.evaluate(recordedViolations, violationsKey)).toEqual([]);
    expect(await consoleProblems(hydrated)).toEqual([]);
  },
);
