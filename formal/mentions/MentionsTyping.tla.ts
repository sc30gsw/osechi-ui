import {
  changeIn,
  createMarkupSerializer,
  DEFAULT_MENTION_MARKUP,
  getMentions,
  type MentionText,
  makeTriggerRegex,
  mentionConfigOf,
  occurrenceOf,
  onceReplaced,
  placeInPlain,
  queryAt,
  rangeInValue,
  readMentions,
  textOfIds,
} from "#/packages/core/src/mention-text.ts";

type Token = "" | " " | "@" | "J" | "M";
type Letter = " " | "@" | "J";
type Written = `${Token}${Token}${Token}`;

const mention = "@[Jo](j)";
const longest = 3;
const configs = [mentionConfigOf({ markup: createMarkupSerializer(DEFAULT_MENTION_MARKUP) })];
const patterns = [makeTriggerRegex()];

let isTaken!: boolean;
let text!: Written;
let caret = 0;
let suggests = false;

if (text !== (isTaken ? "" : "M @")) process.exit();

const valueOf = (tokens: string) => tokens.replaceAll("M", mention);
const plainOf = (tokens: string) => tokens.replaceAll("M", "Jo");
const tokensOf = (value: string) => value.replaceAll(mention, "M") as Written;
const read = (tokens: string): MentionText => readMentions(valueOf(tokens), configs);

const queryIn = (tokens: string, at: number) =>
  suggests ? queryAt(read(tokens), at, patterns) : undefined;

const suggestsIn = (tokens: string, at: number) => {
  const query = queryIn(tokens, at);
  return query !== undefined && "jo".startsWith(query.text.toLowerCase());
};

const placeOf = (tokens: string, at: number, side: "start" | "end") => {
  let plain = 0;
  for (let index = 0; index < tokens.length; index += 1) {
    const next = plain + plainOf(tokens.charAt(index)).length;
    if (at === plain) return index;
    if (at < next) return side === "start" ? index : index + 1;
    plain = next;
  }
  return tokens.length;
};

const once = (from: number, to: number, put: string) => {
  const kept = text.slice(0, placeOf(text, from, "start")) + put;
  return { tokens: kept + text.slice(placeOf(text, to, "end")), caret: plainOf(kept).length };
};

const settle = (value: string, at: number, wanted: { tokens: string; caret: number }) => {
  const next = tokensOf(value);
  if (next !== wanted.tokens) throw new Error("anEditTakesAMentionWholeAndKeepsTheRest");
  if (at !== wanted.caret) throw new Error("theCaretIsAfterWhatTheEditPut");
  if (!isTaken) return;
  text = next;
  caret = at;
};

const edit = (from: number, to: number, put: "" | Letter) => {
  const before = read(text);
  const after = before.plain.slice(0, from) + put + before.plain.slice(to);
  const { range, inserted } = changeIn(
    before.plain,
    after,
    { start: caret, end: caret },
    from + put.length,
  );
  const next = onceReplaced(before, range, inserted, configs);
  settle(next.value, next.caret, once(from, to, put));
  suggests = true;
};

export const type = (letter: Letter) => {
  if (isTaken && text.length >= longest) return;
  edit(caret, caret, letter);
};

export const erase = () => {
  if (caret === 0) return;
  edit(caret - 1, caret, "");
};

export const moveTo = (place: 0 | 1 | 2 | 3 | 4 | 5 | 6) => {
  if (place > plainOf(text).length || (place === caret && suggests)) return;
  caret = place;
  suggests = true;
};

export const choose = () => {
  const query = queryIn(text, caret);
  if (query === undefined || !suggestsIn(text, caret)) return;
  const next = onceReplaced(read(text), query, mention, configs);
  settle(next.value, next.caret, once(query.start, query.end, "M"));
  suggests = false;
};

export const escape = () => {
  if (!suggestsIn(text, caret)) return;
  suggests = false;
};

export const leave = () => {
  if (!suggests) return;
  suggests = false;
};

export const aListIsOpenOnlyAfterATriggerThatStartsAWord = () => {
  const before = text.slice(0, placeOf(text, caret, "start"));
  const isBetweenTokens = plainOf(before).length === caret;
  return (
    suggestsIn(text, caret) ===
    (suggests && isBetweenTokens && ["@", "@J"].some((typed) => ` ${before}`.endsWith(` ${typed}`)))
  );
};

export const theCaretIsInTheText = () => caret >= 0 && caret <= plainOf(text).length;

export const everyMentionIsShownByItsName = () => {
  const { plain, spans } = read(text);
  return (
    plain === plainOf(text) &&
    spans.length === text.split("M").length - 1 &&
    spans.every(({ inPlain }) => plain.slice(inPlain.start, inPlain.end) === "Jo")
  );
};

export const everyMentionIsToldWithItsIdAndItsPlaces = () => {
  const told = read(text).spans.map(occurrenceOf);
  return (
    textOfIds(read(text), configs) === text.replaceAll("M", "j") &&
    told.length === text.split("M").length - 1 &&
    getMentions(valueOf(text)).every(({ index }, at) => index === told[at].index) &&
    told.every(
      ({ id, display, index, plainTextIndex }) =>
        id === "j" &&
        display === "Jo" &&
        valueOf(text).startsWith(mention, index) &&
        plainOf(text).startsWith("Jo", plainTextIndex) &&
        plainOf(tokensOf(valueOf(text).slice(0, index))).length === plainTextIndex,
    )
  );
};

const places = [0, 1, 2, 3, 4, 5, 6];

export const aPlaceInAMentionStandsForTheWholeMention = () =>
  places
    .filter((place) => place <= plainOf(text).length)
    .every((place) => {
      const range = rangeInValue(read(text), { start: place, end: place });
      const edgeOf = (side: "start" | "end") =>
        plainOf(text.slice(0, placeOf(text, place, side))).length;
      return (
        placeInPlain(read(text), range.start) === edgeOf("start") &&
        placeInPlain(read(text), range.end) === edgeOf("end")
      );
    });
