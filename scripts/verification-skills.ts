import { existsSync } from "node:fs";
import { basename, join } from "node:path";

export const verificationSkillPrefix = "verify-";
export const formalSkillPrefix = `${verificationSkillPrefix}formal-`;
export const featureMapIndex = "features/README.md";

export type VerificationSkillKind = "app" | "check" | "formal";

export function verificationSkillKind(directory: string): VerificationSkillKind | undefined {
  const name = basename(directory);
  if (name.startsWith(formalSkillPrefix)) return "formal";
  if (!name.startsWith(verificationSkillPrefix)) return undefined;
  return existsSync(join(directory, featureMapIndex)) ? "app" : "check";
}
