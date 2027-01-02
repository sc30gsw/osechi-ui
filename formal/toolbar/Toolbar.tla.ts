type Toggle = 1 | 2 | 3;
type Place = 0 | Toggle;
type Condition = "enabled" | "disabled" | "gone";
type Key = "ArrowRight" | "ArrowLeft" | "Home" | "End";

const none = 0;
const everyToggle = [1, 2, 3] as const;

let loop!: boolean;
let toggles!: [Condition, Condition, Condition];
let held: Place = none;
let focus: Place = none;
let tabStop!: Place;

const takesFocus = (toggle: Place) => toggle !== none && toggles[toggle - 1] === "enabled";

const reachable = () => everyToggle.filter((toggle) => toggles[toggle - 1] === "enabled");

const stopOf = (last: Place): Place => (takesFocus(last) ? last : (reachable()[0] ?? none));

if (tabStop !== stopOf(none)) process.exit();

const focusGoesTo = (toggle: Place) => {
  focus = toggle;
  held = toggle;
  tabStop = stopOf(toggle);
};

const toggleAfter = (key: Key): Place => {
  const stops = reachable();
  const first = stops[0];
  const last = stops[stops.length - 1];
  switch (key) {
    case "ArrowRight":
      return stops.find((toggle) => toggle > focus) ?? (loop ? first : focus);
    case "ArrowLeft":
      return stops.findLast((toggle) => toggle < focus) ?? (loop ? last : focus);
    case "Home":
      return first;
    case "End":
      return last;
  }
};

export const press = (key: Key) => {
  if (focus === none) return;
  focusGoesTo(toggleAfter(key));
  if (!takesFocus(focus)) throw new Error("aKeyReachesOnlyAToggleThatTakesAPress");
};

export const focusOn = (toggle: Toggle) => {
  if (takesFocus(toggle) && toggle !== focus) focusGoesTo(toggle);
};

export const leave = () => {
  focus = none;
};

export const change = (toggle: Toggle, to: Condition) => {
  if (toggle === focus || toggles[toggle - 1] === to) return;
  const conditionOf = (each: Toggle) => (each === toggle ? to : toggles[each - 1]);
  toggles = [conditionOf(1), conditionOf(2), conditionOf(3)];
  if (toggle === held && to === "gone") held = none;
  tabStop = stopOf(held);
};

export const turnLoop = () => {
  loop = !loop;
};

export const aToolbarHasATabStopWhileAToggleTakesAPress = () =>
  reachable().length === 0 ? tabStop === none : takesFocus(tabStop);

export const theToggleWithFocusIsTheTabStop = () => focus === none || tabStop === focus;

export const tabGoesBackToTheToggleThatHadFocus = () => !takesFocus(held) || tabStop === held;

export const aToggleThatHasGoneIsForgotten = () => held === none || toggles[held - 1] !== "gone";
