import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { disagreementsOf } from "#/scripts/formal/differential.ts";
import type { StateGraph } from "#/scripts/formal/state-graph.ts";
import { checkedGraph, runTlc } from "#/scripts/formal/tlc.ts";
import { formalModels } from "#/scripts/formal-verification.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";
import { carouselSuccessors } from "#/tests/support/formal-carousel-successors.ts";

const model = formalModels.carousel;

let checked: Promise<StateGraph> | undefined;
const graph = () => (checked ??= checkedGraph(model));

test(
  "TLC passes Carousel and reaches 992 states: up to three slides, with and without a loop, in both orientations, with the arrow keys on or off",
  { tags: ["rule:restated-model-carousel-tied"] },
  async () => {
    expect((await graph()).states.size).toBe(992);
  },
);

test(
  "the carousel model takes, from each state it reaches, the slide shown, the focus and the calls that the kernel in packages/carousel/src/internal-carousel-states.ts gives for a press, a key and a call",
  { tags: ["rule:restated-model-carousel-tied"] },
  async () => {
    expect(disagreementsOf(await graph(), model, carouselSuccessors)).toEqual([]);
  },
);

test(
  "TLC refuses the carousel model when a press at the last slide goes round without a loop",
  { tags: ["rule:restated-model-carousel-tied"] },
  async () => {
    const stays = "ELSE IF loop THEN Around(index, by) ELSE index";
    const source = readFileSync(join(repositoryRoot, model), "utf8");
    expect(source).toContain(stays);
    const broken = await runTlc(model, {
      source: source.replace(stays, "ELSE Around(index, by)"),
    });

    expect(broken.rule).toBeDefined();
  },
);

test(
  "TLC passes Autoplay and reaches 1,404 states: three slides, autoplay on and off, with and without reduced motion and each of its three stops",
  { tags: ["rule:restated-model-autoplay-tied"] },
  async () => {
    expect((await checkedGraph(formalModels.carouselAutoplay)).states.size).toBe(1404);
  },
);

test(
  "TLC refuses the autoplay model when a press of Next stops the slides",
  { tags: ["rule:restated-model-autoplay-tied"] },
  async () => {
    const moves = "/\\ index' = Forward\n  /\\ UNCHANGED <<settings, on, playing, resumesAt";
    const source = readFileSync(join(repositoryRoot, formalModels.carouselAutoplay), "utf8");
    expect(source).toContain(moves);
    const broken = await runTlc(formalModels.carouselAutoplay, {
      source: source.replace(
        moves,
        "/\\ index' = Forward\n  /\\ playing' = FALSE\n  /\\ UNCHANGED <<settings, on, resumesAt",
      ),
    });

    expect(broken.rule).toBeDefined();
  },
);
