export const appShellSections = ["navbar", "aside", "header", "footer"] as const;

export type AppShellSectionName = (typeof appShellSections)[number];
