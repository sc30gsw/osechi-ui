import { defineVariables } from "#/src/variables.ts";

export const avatarVariables = defineVariables("Avatar", {
  "avatar-placeholder-fz": { kind: "length", scale: "font-size", responsive: false },
  "avatar-radius": { kind: "length", scale: "radius", responsive: false },
  "avatar-size": { kind: "length", responsive: false },
});
