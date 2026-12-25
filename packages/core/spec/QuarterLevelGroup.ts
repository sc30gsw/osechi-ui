import { levelGroupSpec } from "#/spec/level-group-members.ts";
import { quarterPage } from "#/spec/level-pages.ts";

export const quarterLevelGroupSpec = levelGroupSpec({
  ...quarterPage,
  component: "QuarterLevelGroup",
  pages: {
    labels: ["2022", "2023", "2024"],
    dates: ["2022-04-11", "2023-04-11", "2024-04-11"],
  },
  keys: {
    inside: {
      from: "2022-04-01",
      steps: [
        ["ArrowRight", "2022-07-01"],
        ["ArrowLeft", "2022-04-01"],
        ["ArrowDown", "2022-04-01"],
        ["ArrowUp", "2022-04-01"],
      ],
    },
    mirrored: {
      from: "2022-04-01",
      steps: [
        ["ArrowRight", "2022-01-01"],
        ["ArrowLeft", "2022-04-01"],
        ["ArrowLeft", "2022-07-01"],
      ],
    },
    columns: {
      from: "2022-10-01",
      steps: [
        ["ArrowRight", "2023-01-01", 1],
        ["ArrowUp", "2022-01-01", 0],
        ["ArrowDown", "2023-01-01", 1],
        ["ArrowLeft", "2022-10-01", 0],
      ],
    },
    turns: {
      from: "2022-01-01",
      steps: [
        ["ArrowLeft", "2021-10-01"],
        ["ArrowRight", "2022-01-01"],
        ["ArrowUp", "2021-01-01"],
        ["ArrowDown", "2022-01-01"],
      ],
    },
    edge: { from: "2022-01-01", keys: ["ArrowLeft", "ArrowUp"] },
    past: {
      disabled: ["2022-04-01", "2022-07-01"],
      from: "2022-01-01",
      steps: [
        ["ArrowRight", "2022-10-01"],
        ["ArrowLeft", "2022-01-01"],
      ],
    },
  },
});
