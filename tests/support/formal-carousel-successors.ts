import {
  answerToKey,
  type CarouselMove,
  type CarouselStep,
  landingOf,
} from "#/packages/carousel/src/internal-carousel-states.ts";
import type { Successor } from "#/scripts/formal/differential.ts";
import { booleanIn, numberIn, stringIn, type Vars } from "#/scripts/formal/tla-value.ts";

const where = "Carousel";
const keys = ["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp", "Home", "End"] as const;
const slides = [0, 1, 2] as const;
const counts = [0, 1, 2, 3] as const;

type Rest = { focus: string; at: number };

export function carouselSuccessors(vars: Vars): Successor[] {
  const settings = {
    loop: booleanIn(vars.loop, where),
    vertical: booleanIn(vars.vertical, where),
    keys: booleanIn(vars.keys, where),
  };
  const count = numberIn(vars.count, where);
  const index = numberIn(vars.index, where);
  const rest: Rest = { focus: stringIn(vars.focus, where), at: numberIn(vars.at, where) };
  const place = { index, count, loop: settings.loop };

  const step = (
    label: string,
    to: { index?: number; count?: number; rest?: Rest; announced?: CarouselStep },
  ): Successor => ({
    label,
    to: {
      ...settings,
      count: to.count ?? count,
      index: to.index ?? index,
      ...(to.rest ?? rest),
      announced: to.announced ?? "none",
      changed: count > 0 && to.index !== undefined && to.index !== index,
    },
  });
  const moved = (move: CarouselMove) => landingOf(move, place);
  const pressed = (key: string) => {
    const answer = answerToKey(key, {
      orientation: settings.vertical ? "vertical" : "horizontal",
      count,
      indicator: rest.focus === "indicator" ? rest.at : undefined,
      withKeyboardEvents: settings.keys,
    });
    if (answer === undefined) return step(`key_${key}`, {});
    const landing = moved(answer.move);
    const follows = rest.focus === "slide" && landing !== index;
    return step(`key_${key}`, {
      index: landing,
      announced: answer.announces,
      rest: answer.focusesIndicator || follows ? { focus: rest.focus, at: landing } : rest,
    });
  };
  const given = (next: number) => {
    const gone = (rest.focus === "slide" || rest.focus === "indicator") && rest.at >= next;
    return step(`give_${next}`, {
      count: next,
      index: next > 0 ? Math.min(index, next - 1) : index,
      rest: gone ? { focus: "elsewhere", at: 0 } : rest,
    });
  };
  const control: Rest = { focus: "control", at: 0 };

  return [
    step("pressNext", { index: moved("next"), announced: "next", rest: control }),
    step("pressPrevious", { index: moved("previous"), announced: "previous", rest: control }),
    step("callNext", { index: moved("next") }),
    step("callPrevious", { index: moved("previous") }),
    ...slides
      .filter((slide) => slide < count)
      .map((slide) => step(`pressIndicator_${slide}`, { index: moved({ to: slide }) })),
    ...(count === 0
      ? []
      : [
          step("focusSlide", { rest: { focus: "slide", at: index } }),
          step("focusIndicator", { rest: { focus: "indicator", at: index } }),
        ]),
    ...(rest.focus === "elsewhere" ? [] : keys.map(pressed)),
    ...counts.filter((next) => next !== count).map(given),
  ];
}
