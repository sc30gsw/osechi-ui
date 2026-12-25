import { levelGroupSpec } from "#/spec/level-group-members.ts";
import { decadePage } from "#/spec/level-pages.ts";

export const decadeLevelGroupSpec = levelGroupSpec({
  ...decadePage,
  component: "DecadeLevelGroup",
  pages: {
    labels: ["2020 – 2029", "2030 – 2039", "2040 – 2049"],
    dates: ["2022-04-11", "2032-04-11", "2042-04-11"],
  },
  keys: {
    inside: {
      from: "2024-01-01",
      steps: [
        ["ArrowRight", "2025-01-01"],
        ["ArrowDown", "2028-01-01"],
        ["ArrowLeft", "2027-01-01"],
        ["ArrowUp", "2024-01-01"],
      ],
    },
    mirrored: {
      from: "2024-01-01",
      steps: [
        ["ArrowRight", "2023-01-01"],
        ["ArrowLeft", "2024-01-01"],
        ["ArrowLeft", "2025-01-01"],
      ],
    },
    columns: {
      from: "2029-01-01",
      steps: [
        ["ArrowRight", "2030-01-01", 1],
        ["ArrowRight", "2031-01-01", 1],
        ["ArrowUp", "2027-01-01", 0],
        ["ArrowDown", "2031-01-01", 1],
      ],
    },
    turns: {
      from: "2020-01-01",
      steps: [
        ["ArrowLeft", "2019-01-01"],
        ["ArrowRight", "2020-01-01"],
        ["ArrowUp", "2019-01-01"],
        ["ArrowDown", "2020-01-01"],
      ],
    },
    edge: { from: "2020-01-01", keys: ["ArrowLeft", "ArrowUp"] },
    past: {
      disabled: ["2025-01-01", "2026-01-01"],
      from: "2024-01-01",
      steps: [
        ["ArrowRight", "2027-01-01"],
        ["ArrowLeft", "2024-01-01"],
      ],
    },
  },
});
