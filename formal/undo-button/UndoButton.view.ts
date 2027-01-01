import { booleanIn, recordIn, stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";
import { stepWords } from "#/scripts/formal/view-words.ts";

const where = "the UndoButton view";

export const title = "What a press on an UndoButton does, and when its time runs";

type Vars = { state: TlaValue; isOnThePage: TlaValue };

export function state({ state: shown, isOnThePage }: Vars): string[] {
  if (!booleanIn(isOnThePage, where)) return ["The button has left the page"];
  const phase = stringIn(recordIn(shown, where).phase, where);
  if (phase === "idle") return ["A press acts"];
  if (phase === "settled") return ["The action stands, and the button says so"];
  const holds = recordIn(recordIn(shown, where).holds, where);
  const isHeld = ["pointer", "focus", "hiddenPage"].some((hold) => booleanIn(holds[hold], where));
  return ["A press takes the action back", isHeld ? "the time stands still" : "the time runs"];
}

const steps: Readonly<Record<string, string>> = {
  press: "you press",
  aMomentPasses: "a moment passes",
  timeIsUp: "the time is up",
  labelRests: "the label has been read",
  pointerComes: "the pointer comes",
  pointerLeaves: "the pointer leaves",
  focusComes: "the focus comes",
  focusLeaves: "the focus leaves",
  pageHides: "the page is hidden",
  pageShows: "the page is shown",
  appDisables: "the app disables it",
  leavesThePage: "the app takes it off the page",
};

export function step(action: string): string {
  return stepWords(steps, action, where);
}
