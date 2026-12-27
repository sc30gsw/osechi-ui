import { defineVariables } from "#/src/variables.ts";

export const drawerRootVariables = defineVariables("DrawerRoot", {
  "drawer-size": { kind: "length", scale: "drawer-size", responsive: false },
  "drawer-offset": { kind: "length", responsive: false },
  "drawer-radius": { kind: "length", scale: "radius", responsive: false },
  "mb-padding": { kind: "length", scale: "spacing", responsive: false },
  "mb-shadow": { kind: "raw", scale: "shadow", responsive: false },
  "mb-z-index": { kind: "raw", responsive: false },
});
