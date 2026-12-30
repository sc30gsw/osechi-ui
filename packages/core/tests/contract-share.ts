export const contractFiles = [
  "packages/core/tests/component-contract.test.tsx",
  "packages/core/tests/component-contract-2.test.tsx",
  "packages/core/tests/component-contract-3.test.tsx",
  "packages/core/tests/component-contract-4.test.tsx",
] as const;

export const contractBody = contractFiles[0];

export const mostComponentsInAContractFile = 60;

type ContractFile = (typeof contractFiles)[number];

let played: ContractFile = contractBody;

function shareOf(component: string): number {
  return (
    Array.from(component, (letter) => letter.charCodeAt(0)).reduce(
      (sum, code) => (sum * 33 + code) % 9973,
      0,
    ) % contractFiles.length
  );
}

export function contractFileOf(component: string): ContractFile {
  return contractFiles[shareOf(component)] ?? contractBody;
}

export function playTheComponentsOf(file: ContractFile): void {
  played = file;
}

export function playedFile(): ContractFile {
  return played;
}

export function isInThisContractFile(component: string): boolean {
  return contractFileOf(component) === played;
}
