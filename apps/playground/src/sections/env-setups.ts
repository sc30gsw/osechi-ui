export const envSection = "Environment";

export const envId = "environment";

export const envHeading = { link: "Environment", href: "#environment" } as const;

export const envCases = [
  { env: "default", label: "default environment" },
  { env: "test", label: "test environment" },
] as const;

export function toggleName(label: string): string {
  return `Toggle the Collapse of the ${label}`;
}

export function portalledText(label: string): string {
  return `Portalled in the ${label}`;
}

export function collapseText(label: string): string {
  return `Collapsed in the ${label}`;
}

export function caseName(label: string): string {
  return `The ${label}`;
}
