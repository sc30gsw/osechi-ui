import {
  type DropzoneSignal,
  type DropzoneStates,
  shownWhile,
  statesAfter,
} from "#/packages/dropzone/src/internal-dropzone-states.ts";
import type { Successor } from "#/scripts/formal/differential.ts";
import { booleanIn, numberIn, stringIn, type Vars } from "#/scripts/formal/tla-value.ts";

const where = "Dropzone";
const none = 0;
const verdicts = ["idle", "accept", "reject"] as const;

type Read = 1 | 2;
type Going = "none" | "drag" | "drop";

function goingIn(value: Vars[string]): readonly Going[] {
  if (!Array.isArray(value)) throw new Error(`${where}: the model holds no list of reads.`);
  return value.map((kind) => {
    const known = (["none", "drag", "drop"] as const).find((each) => each === kind);
    if (known === undefined) throw new Error(`${where}: a read of an unknown kind.`);
    return known;
  });
}

function readIn(value: Vars[string]): Read | undefined {
  const read = numberIn(value, where);
  return read === 1 || read === 2 ? read : undefined;
}

export function dropzoneSuccessors(vars: Vars, after = statesAfter<Read>): Successor[] {
  const verdict = stringIn(vars.shown, where);
  const shown = verdicts.find((each) => each === verdict);
  if (shown === undefined) throw new Error(`${where}: ${verdict} is no verdict.`);
  const states: DropzoneStates<Read> = {
    shown,
    dialogOpen: booleanIn(vars.dialog, where),
    dragRead: readIn(vars.dragRead),
    dropRead: readIn(vars.dropRead),
  };
  const going = goingIn(vars.going);
  const over = booleanIn(vars.over, where);
  const disabled = booleanIn(vars.disabled, where);

  const step = (
    label: string,
    signal: DropzoneSignal<Read> | undefined,
    page: { over?: boolean; disabled?: boolean; going?: [Read, Going]; arrives?: Read } = {},
  ): Successor => {
    const next = signal === undefined ? states : after(states, signal);
    const isDisabled = page.disabled ?? disabled;
    const { arrives } = page;
    return {
      label,
      to: {
        shown: next.shown,
        seen: shownWhile(next, !isDisabled),
        dialog: next.dialogOpen,
        dragRead: next.dragRead ?? none,
        dropRead: next.dropRead ?? none,
        going: going.map((kind, index) => (page.going?.[0] === index + 1 ? page.going[1] : kind)),
        over: page.over ?? over,
        disabled: isDisabled,
        called: arrives !== undefined && states.dropRead === arrives ? arrives : none,
      },
    };
  };

  const ofRead = (read: Read): Successor[] => {
    const kind = going[read - 1];
    if (kind === "none") {
      return disabled
        ? []
        : [
            ...(states.dialogOpen
              ? [step(`pick_${read}`, { type: "picked", read }, { going: [read, "drop"] })]
              : [
                  step(
                    `enter_${read}`,
                    { type: "dragEntered", read },
                    { over: true, going: [read, "drag"] },
                  ),
                  ...(over
                    ? [
                        step(
                          `drop_${read}`,
                          { type: "dropped", read },
                          { over: false, going: [read, "drop"] },
                        ),
                      ]
                    : []),
                ]),
            step(`paste_${read}`, { type: "pasted", read }, { going: [read, "drop"] }),
          ];
    }
    const ended = { going: [read, "none"] } satisfies { going: [Read, Going] };
    return [
      step(`fail_${read}`, { type: "readEnded", read }, ended),
      ...(kind === "drop"
        ? [step(`arrive_${read}`, { type: "readEnded", read }, { ...ended, arrives: read })]
        : verdicts.map((judged) =>
            step(`${judged}_${read}`, { type: "dragJudged", read, shown: judged }, ended),
          )),
    ];
  };

  const ignored = disabled || states.dialogOpen;
  return [
    ...ofRead(1),
    ...ofRead(2),
    ...(ignored
      ? [
          step("enterIgnored", states.dialogOpen ? { type: "dragEntered", read: 1 } : undefined, {
            over: true,
          }),
        ]
      : []),
    ...(over ? [step("leave", { type: "dragLeft" }, { over: false })] : []),
    ...(over && ignored
      ? [step("dropIgnored", { type: "dropped", read: disabled ? undefined : 1 }, { over: false })]
      : []),
    ...(disabled ? [] : [step("openDialog", { type: "dialogOpened" })]),
    ...(states.dialogOpen ? [step("cancelDialog", { type: "dialogCancelled" })] : []),
    ...(states.dialogOpen && disabled
      ? [step("pickIgnored", { type: "picked", read: undefined })]
      : []),
    step("switchDisabled", undefined, { disabled: !disabled }),
  ];
}
