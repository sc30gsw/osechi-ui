import { defineVariables } from "#/src/variables.ts";

export const drawerContentVariables = defineVariables("DrawerContent", {
  "drawer-content-radius": { kind: "length", scale: "radius", responsive: false },
  "drawer-content-shadow": { kind: "raw", scale: "shadow", responsive: false },
});
