type Padded = {
  /** The least pixels between the dropdown and the edge of the page. */
  padding?: number;
};

/** @public */
export type FloatingMiddlewares = {
  /** On unless `false`: the dropdown opens on the other side of its target when the side `position` names has no room and the other one has. Its padding is 0 unless given. */
  flip?: boolean | Padded;
  /** On unless `false`: a dropdown that would run off the page along its target slides back, and never past the target. Its padding is 5 unless given. */
  shift?: boolean | Padded;
  /** Off unless `true`: on a target whose text wraps, the dropdown is placed beside one line of it instead of beside the box around all of them. */
  inline?: boolean;
  /** Off unless given: the dropdown is no wider and no higher than the room it has, by its `max-width` and `max-height`. Its padding is 0 unless given. */
  size?: boolean | Padded;
};

export function paddingOf(
  given: boolean | Padded | undefined,
  padding: number,
): { readonly padding: number } | undefined {
  if (given === false || given === undefined) return undefined;
  return { padding: (given === true ? undefined : given.padding) ?? padding };
}
