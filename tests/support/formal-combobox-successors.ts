import {
  firstIndex,
  indexOnceUpdated,
  keyActionOf,
  lastIndex,
  listedIndex,
  nextIndex,
  noOption,
  previousIndex,
  type ComboboxIndexRequest,
  type ComboboxTargetType,
} from "#/packages/core/src/combobox-states.ts";
import type { Successor } from "#/scripts/formal/differential.ts";
import { booleanIn, numberIn, numbersIn, stringIn, type Vars } from "#/scripts/formal/tla-value.ts";

const where = "Combobox";

const kernel = {
  firstIndex,
  indexOnceUpdated,
  keyActionOf,
  lastIndex,
  listedIndex,
  nextIndex,
  previousIndex,
};

type Kernel = typeof kernel;

const presses = {
  arrowDown: { code: "ArrowDown", key: "ArrowDown" },
  arrowUp: { code: "ArrowUp", key: "ArrowUp" },
  home: { code: "Home", key: "Home" },
  end: { code: "End", key: "End" },
  enter: { code: "Enter", key: "Enter" },
  space: { code: "Space", key: " " },
  escape: { code: "Escape", key: "Escape" },
} as const;

export function comboboxSuccessors(vars: Vars, changed: Partial<Kernel> = {}): Successor[] {
  const code = { ...kernel, ...changed };
  const targetType = stringIn(vars.target, where) as ComboboxTargetType;
  const loop = booleanIn(vars.loop, where);
  const total = numberIn(vars.total, where);
  const disabled = numbersIn(vars.disabled, where);
  const active = numberIn(vars.active, where);
  const opened = booleanIn(vars.opened, where);
  const index = numberIn(vars.index, where);
  const waiting = stringIn(vars.waiting, where);
  const options = { total, isDisabled: (place: number) => disabled.includes(place) };
  const isEnabled = (place: number) => place >= 0 && place < total && !disabled.includes(place);

  const select = (asked: number): Vars => {
    const place = code.listedIndex(asked, total);
    return isEnabled(place)
      ? { index: place, mark: place, waiting: waiting === "active" ? "activeOutrun" : waiting }
      : { index: place };
  };

  const answer = (press: (typeof presses)[keyof typeof presses]): Vars => {
    const action = code.keyActionOf(press, {
      opened,
      selectedIndex: index,
      targetType,
      isTyping: false,
    });
    switch (action) {
      case "open-and-select":
        return {
          ...select(active === noOption ? 0 : active),
          opened: true,
          waiting: "selected",
        };
      case "select-next":
        return select(code.nextIndex(index, options, loop));
      case "select-previous":
        return select(code.previousIndex(index, options, loop));
      case "select-first":
        return select(code.firstIndex(options));
      case "select-last":
        return select(code.lastIndex(options));
      case "click-selected":
        return { clicked: isEnabled(index) ? index : noOption };
      case "open":
        return { opened: true };
      case "close":
        return { opened: false };
      case "toggle":
        return { opened: !opened };
      case undefined:
        return {};
      default: {
        const exhaustive: never = action;
        return exhaustive;
      }
    }
  };
  const step = (label: string, to: Vars): Successor => ({
    label,
    to: { ...vars, clicked: noOption, ...to },
  });

  return [
    ...Object.entries(presses).map(([label, press]) => step(label, answer(press))),
    step("appToggles", { opened: !opened }),
    step("selectFirst", select(code.firstIndex(options))),
    step("selectLast", select(code.lastIndex(options))),
    step("reset", { index: noOption, mark: noOption }),
    step("askForSelected", { waiting: "selected" }),
    step("askForActive", { waiting: "active" }),
    ...(waiting === "nothing"
      ? []
      : [
          step("settle", {
            waiting: "nothing",
            index: code.indexOnceUpdated(
              (waiting === "selected" ? "selected" : "active") satisfies ComboboxIndexRequest,
              { selected: numberIn(vars.mark, where), active },
              waiting === "activeOutrun",
            ),
          }),
        ]),
  ];
}
