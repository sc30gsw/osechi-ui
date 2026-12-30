import { TLA } from "tla";
import {
  afterRatingSignal,
  type RatingLook,
  type RatingSignal,
} from "#/packages/core/src/rating-states.ts";

type Star = 1 | 2;
type Rated = 0 | Star;
type Maybe = Rated | "none";

let owner!: "rating" | "takingApp" | "refusingApp";
let allowClear!: boolean;
let isOff!: boolean;
let value: Rated = 0;
let pointed: Maybe = "none";
let previewed: Maybe = "none";
let hovered: Maybe | "gone" = "none";
let changed: Maybe = "none";

const maybe = (told: number | undefined): Maybe => (told === undefined ? "none" : (told as Rated));

const given = (held: Maybe) => (held === "none" ? undefined : held);

const look = (): RatingLook => ({ pointed: given(pointed), previewed: given(previewed) });

const shown = () => (previewed === "none" ? value : previewed);

const take = (signal: RatingSignal) => {
  const step = afterRatingSignal(look(), signal);
  pointed = maybe(step.look.pointed);
  previewed = maybe(step.look.previewed);
  hovered = step.hover === -1 ? "gone" : maybe(step.hover);
  changed = maybe(step.change);
  if (changed !== "none" && owner !== "refusingApp") value = changed;
};

export const point = (to: Star) => {
  if (isOff) return;
  const isNew = pointed !== to;
  take({ name: "point", to });
  if (shown() !== to) throw new Error("theStarsUnderThePointerShow");
  if (hovered !== (isNew ? to : "none")) throw new Error("aStarIsToldOncePerVisit");
};

export const leave = () => {
  if (isOff) return;
  const wasOver = pointed !== "none";
  take({ name: "leave" });
  if (shown() !== value) throw new Error("leavingShowsTheValue");
  if (hovered !== (wasOver ? "gone" : "none")) throw new Error("leavingIsToldOnce");
};

export const arrow = (to: Rated) => {
  if (isOff) return;
  const over = pointed;
  take({ name: "arrow", to });
  if (shown() !== to) throw new Error("anArrowShowsItsRating");
  if (pointed !== over) throw new Error("anArrowLeavesThePointerWhereItIs");
  if (changed !== "none" || hovered !== "none") throw new Error("anArrowTellsNothing");
};

export const blur = () => {
  if (isOff) return;
  const before = previewed;
  take({ name: "blur" });
  if (shown() !== (before === pointed ? (before === "none" ? value : before) : value)) {
    throw new Error("aBlurDropsWhatOnlyTheArrowsShowed");
  }
};

export const ask = (to: Rated) => {
  if (isOff) return;
  const wanted = allowClear && to === value ? 0 : to;
  take({ name: "ask", to, from: value, clears: allowClear });
  if (changed !== wanted) throw new Error("anAskTellsItsRatingAndClearsTheOneThereIs");
  if (shown() !== value) throw new Error("anAskShowsTheAnswerAtOnce");
  if (hovered !== "none") throw new Error("anAskIsNoHover");
};

export const switchOff = () => {
  isOff = !isOff;
  pointed = "none";
  previewed = "none";
  hovered = "none";
  changed = "none";
};

export const appWrites = (next: Rated) => {
  if (owner === "rating") return;
  value = next;
  hovered = "none";
  changed = "none";
};

export const aRatingThatIsOffShowsItsValueAndTellsNothing = () =>
  !isOff || (shown() === value && hovered === "none" && changed === "none");

export const thePointerIsOverAStar = () => pointed !== 0;

export const onlyWhatIsAskedMovesTheValue = TLA.always(
  (before: { value: Rated }) => before.value === value || changed === value || owner !== "rating",
);
