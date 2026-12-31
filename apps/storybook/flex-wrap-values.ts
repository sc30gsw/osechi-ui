export const balancedInChromiumAlone = {
  values: ["wrap", "balance"],
  because: {
    kind: "engine",
    engines: ["firefox", "webkit"],
    reason: "flex-wrap has no balance, so the root takes wrap",
  },
} as const;
