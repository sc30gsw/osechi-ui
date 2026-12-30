import {
  type AskedTag,
  hasNewSplit,
  isSameTag,
  refusedText,
  splitTags,
  tagsOnceAsked,
  textOnceAsked,
} from "#/packages/core/src/tags-input-states.ts";

type Held =
  | "none"
  | "a"
  | "A"
  | "b"
  | "aa"
  | "aA"
  | "ab"
  | "Aa"
  | "AA"
  | "Ab"
  | "ba"
  | "bA"
  | "bb"
  | "aAb";
type Word = "a" | "A" | "b" | "?";

const most = 2;

let allows!: boolean;
let accepts!: boolean;
let takes!: boolean;
let opened = false;
let held: Held = "none";
let typed: "none" | Word | "?,?" | "?,b" = "none";

const tagsOf = (written: Held): readonly string[] => (written === "none" ? [] : written.split(""));
const hold = (tags: readonly string[]) => {
  if (takes) held = (tags.length === 0 ? "none" : tags.join("")) as Held;
};
const show = (text: string) => {
  typed = (text === "" ? "none" : text) as typeof typed;
};
const isRefused = (tag: string) => tag.includes("?");

const expectedOf = (tag: string, tags: readonly string[]): AskedTag["change"] => {
  const isThere = tags.some((each) => each.toLowerCase() === tag.toLowerCase());
  if (isRefused(tag)) return "invalid";
  if (isThere && !allows) return "duplicate";
  if (tags.length >= most) return "full";
  return isThere ? "addedAgain" : "added";
};

const ask = (wanted: readonly string[]) => {
  const before = tagsOf(held);
  const { tags, asked } = tagsOnceAsked(before, wanted, {
    most,
    allowsDuplicates: allows,
    isDuplicate: isSameTag,
    isValid: (tag) => !isRefused(tag),
  });
  let expected = before;
  for (const [at, tag] of wanted.entries()) {
    const change = expectedOf(tag, expected);
    if (asked[at]?.change !== change || asked[at].tag !== tag) {
      throw new Error("eachTagIsToldWhatBecameOfIt");
    }
    if (change === "added" || change === "addedAgain") expected = [...expected, tag];
  }
  if (tags.join() !== expected.join()) throw new Error("onlyTheTagsTheRulesLetInAreAddedAtTheEnd");
  hold(tags);
  return asked;
};

const split = (text: string) => {
  const wanted = splitTags(text, [","]);
  if (wanted.some((tag) => tag === "" || tag.includes(",") || tag.includes(" "))) {
    throw new Error("aSplitTagHasNoSplitTextAndNoSpaceAroundIt");
  }
  if (wanted.join("") !== text.replaceAll(",", "").replaceAll(" ", "")) {
    throw new Error("aSplitLosesNoLetter");
  }
  const left = refusedText(ask(wanted), [","]);
  if (left !== wanted.filter(isRefused).join(",")) {
    throw new Error("onlyTheRefusedTagsStayInTheField");
  }
  show(left);
};

const add = () => {
  if (typed === "none") return;
  if (hasNewSplit(typed, "", [","])) return split(typed);
  const [asked] = ask([typed]);
  const text = textOnceAsked(asked, typed);
  const stays = asked?.change === "invalid" || asked?.change === "full";
  if (text !== (stays ? typed : "")) throw new Error("aTagThatIsNotTakenStaysInTheField");
  show(text);
};

export const type = (word: Word) => {
  typed = word;
};

export const endTheTag = () => {
  if (typed !== "none") split(`${typed},`);
};

export const mendTheLast = () => {
  if (typed !== "?,?") return;
  if (hasNewSplit("?,b", typed, [","])) throw new Error("aMendedTextIsSplitOnlyOnceTheUserEndsIt");
  typed = "?,b";
};

export const enter = () => {
  add();
};

export const pasteOverTheText = (text: "a, b" | "A,?" | "?,?") => {
  split(text);
};

export const choose = (option: "a" | "b") => {
  const before = tagsOf(held);
  if (!opened || before.some((tag) => tag.toLowerCase() === option)) return;
  if (textOnceAsked(ask([option])[0], "kept") !== (before.length < most ? "" : "kept")) {
    throw new Error("aChoiceEmptiesTheFieldWhileThereIsRoom");
  }
  if (before.length < most) typed = "none";
};

export const erase = () => {
  if (typed === "none") hold(tagsOf(held).slice(0, -1));
};

export const removeTheFirst = () => {
  hold(tagsOf(held).slice(1));
};

export const press = () => {
  opened = true;
};

export const escape = () => {
  if (opened) opened = false;
};

export const leave = () => {
  opened = false;
  if (accepts) add();
};

export const clear = () => {
  if (held === "none") return;
  hold([]);
  typed = "none";
};

export const write = (next: "none" | "b" | "aAb") => {
  held = next;
};

export const onlyTheAppHoldsMoreThanTheMost = () => tagsOf(held).length <= most || held === "aAb";
