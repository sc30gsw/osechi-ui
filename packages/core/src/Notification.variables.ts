import { defineVariables } from "#/src/variables.ts";

export const notificationVariables = defineVariables("Notification", {
  "notification-radius": { kind: "length", scale: "radius", responsive: false },
});
