import { join } from "node:path";
import { reviewLines } from "#/scripts/pull-request-text.ts";
import { repositoryRoot } from "#/tests/support/workspace.ts";

export const fixCheck = join(repositoryRoot, "scripts/check-fixes-carry-tests.ts");
export const session = "https://claude.ai/code/session_01AbCdEf";
export const title = "ci: check the text of every pull request";
export const reviewed = "0123abc";
export const minimal = ["Specification", "Scope", "Verification"] as const;

function reviewsAt(commit: string): string {
  return `${reviewLines["comment-sicko"]}${commit}.\n${reviewLines.Thermos}${commit}, after 2 rounds.\n`;
}

export function bodyWith(sections: readonly string[], ending = "", commit = reviewed): string {
  const text = (section: string) =>
    section === "Verification" ? `Text.\n\n${reviewsAt(commit)}` : "Text.\n";
  return `${sections.map((section) => `## ${section}\n\n${text(section)}`).join("\n")}\n${ending}`;
}

export function inVerification(body: string, text: string): string {
  return body.replace("## Verification\n\n", `## Verification\n\n${text}\n`);
}
