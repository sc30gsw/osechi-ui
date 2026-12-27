export type EditableNow = {
  readonly value: string;
  readonly editing: boolean;
  /** The value as the edit started. */
  readonly start: string | undefined;
};

export type EditableAsk =
  | { readonly editing: true }
  | { readonly editing: false; readonly commits: string }
  | { readonly editing: false; readonly reverts: string };

export type EditableStep = (now: EditableNow, locked: boolean) => EditableAsk | undefined;

export const startOf = ({ value, editing, start }: EditableNow): string | undefined =>
  editing ? (start ?? value) : undefined;

export const edited: EditableStep = ({ editing }, locked) =>
  editing || locked ? undefined : { editing: true };

export const submitted: EditableStep = ({ value, editing }) =>
  editing ? { editing: false, commits: value } : undefined;

export const cancelled: EditableStep = (now) => {
  const reverts = startOf(now);
  return reverts === undefined ? undefined : { editing: false, reverts };
};
