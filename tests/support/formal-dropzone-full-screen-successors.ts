import {
  type DragSignal,
  type DragTargets,
  targetsAfter,
} from "#/packages/dropzone/src/internal-drag-targets.ts";
import type { Successor } from "#/scripts/formal/differential.ts";
import { booleanIn, stringIn, type Vars } from "#/scripts/formal/tla-value.ts";

const where = "DropzoneFullScreen";
const away = "away";
const places = ["page", "overlay"] as const;

type Place = (typeof places)[number];

function placeIn(value: unknown): Place | undefined {
  return places.find((each) => each === value);
}

function enteredIn(value: Vars[string]): readonly Place[] {
  if (!Array.isArray(value)) throw new Error(`${where}: the model holds no list of elements.`);
  return value.flatMap((each) => placeIn(each) ?? []);
}

export function fullScreenSuccessors(vars: Vars, after = targetsAfter<Place>): Successor[] {
  const entered = enteredIn(vars.entered);
  const active = booleanIn(vars.active, where);
  const place = placeIn(stringIn(vars.place, where));
  const files = booleanIn(vars.files, where);
  const gone = booleanIn(vars.gone, where);
  const heard = booleanIn(vars.heard, where);
  const isInside = (target: Place) => !(gone && target === "page");

  const step = (
    label: string,
    signals: readonly DragSignal<Place>[],
    page: {
      place?: Place | typeof away;
      files?: boolean;
      active?: boolean;
      gone?: boolean;
      heard?: boolean;
    },
  ): Successor => {
    const isActive = page.active ?? active;
    const targets = signals.reduce<DragTargets<Place>>(after, entered);
    return {
      label,
      to: {
        entered: [...targets],
        active: isActive,
        shown: isActive && targets.length > 0,
        place: page.place ?? place ?? away,
        files: page.files ?? files,
        gone: page.gone ?? gone,
        heard: page.heard ?? heard,
      },
    };
  };

  const enter = (target: Place, holdsFiles: boolean): DragSignal<Place>[] =>
    active && holdsFiles ? [{ type: "entered", target }] : [];
  const switched = step("switchActive", [{ type: "ended" }], { active: !active, heard: false });
  if (place === undefined) {
    return [
      ...places.flatMap((target) =>
        [true, false].map((holdsFiles) =>
          step(`${holdsFiles ? "come" : "text"}_${target}`, enter(target, holdsFiles), {
            place: target,
            files: holdsFiles,
            gone: false,
            heard: heard || (active && holdsFiles),
          }),
        ),
      ),
      switched,
    ];
  }
  const underItIsGone = !isInside(place);
  const leave: DragSignal<Place>[] =
    active && !underItIsGone ? [{ type: "left", target: place, isInside }] : [];
  const over = { place: away, gone: false, heard: false } as const;
  return [
    ...places
      .filter((target) => target !== place && isInside(target))
      .map((target) =>
        step(`move_${target}`, [...enter(target, files), ...leave], {
          place: target,
          heard: heard || (active && files),
        }),
      ),
    ...(underItIsGone
      ? []
      : [step("goAway", leave, over), step("release", active ? [{ type: "ended" }] : [], over)]),
    ...(place === "page" && !gone ? [step("removeUnderIt", [], { gone: true })] : []),
    switched,
  ];
}
