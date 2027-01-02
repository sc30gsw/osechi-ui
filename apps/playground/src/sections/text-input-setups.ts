export const textInputSectionId = "text-input-section";

export const teamName = {
  label: "Team name",
  isRefused: (name: string) => name.length < 3,
  reason: (name: string) => `"${name}" is too short. Use 3 letters or more.`,
} as const;
