import { levelGroupSpec } from "#/spec/level-group-members.ts";
import { yearPage } from "#/spec/level-pages.ts";

export const yearLevelGroupSpec = levelGroupSpec({
  ...yearPage,
  component: "YearLevelGroup",
  pages: {
    labels: ["2022", "2023", "2024"],
    dates: ["2022-04-11", "2023-04-11", "2024-04-11"],
  },
  keys: {
    inside: {
      from: "2022-05-01",
      steps: [
        ["ArrowRight", "2022-06-01"],
        ["ArrowDown", "2022-09-01"],
        ["ArrowLeft", "2022-08-01"],
        ["ArrowUp", "2022-05-01"],
      ],
    },
    mirrored: {
      from: "2022-05-01",
      steps: [
        ["ArrowRight", "2022-04-01"],
        ["ArrowLeft", "2022-05-01"],
        ["ArrowLeft", "2022-06-01"],
      ],
    },
    columns: {
      from: "2022-12-01",
      steps: [
        ["ArrowRight", "2023-01-01", 1],
        ["ArrowUp", "2022-10-01", 0],
        ["ArrowDown", "2023-01-01", 1],
        ["ArrowLeft", "2022-12-01", 0],
      ],
    },
    turns: {
      from: "2022-01-01",
      steps: [
        ["ArrowLeft", "2021-12-01"],
        ["ArrowRight", "2022-01-01"],
        ["ArrowUp", "2021-10-01"],
        ["ArrowDown", "2022-01-01"],
      ],
    },
    edge: { from: "2022-01-01", keys: ["ArrowLeft", "ArrowUp"] },
    past: {
      disabled: ["2022-06-01", "2022-07-01"],
      from: "2022-05-01",
      steps: [
        ["ArrowRight", "2022-08-01"],
        ["ArrowLeft", "2022-05-01"],
      ],
    },
  },
});
