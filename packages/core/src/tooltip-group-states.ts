export type TooltipGroupState<Member> = {
  readonly current: Member | undefined;
  readonly warm: boolean;
};

export const restingGroup: TooltipGroupState<never> = { current: undefined, warm: false };

export function groupAfterOpen<Member>(
  { current }: TooltipGroupState<Member>,
  opened: Member,
): { readonly group: TooltipGroupState<Member>; readonly closes: Member | undefined } {
  return {
    group: { current: opened, warm: true },
    closes: current === opened ? undefined : current,
  };
}

export function groupAfterClose<Member>(
  group: TooltipGroupState<Member>,
  closed: Member,
): TooltipGroupState<Member> {
  return group.current === closed ? { current: undefined, warm: true } : group;
}

export function groupAfterRest<Member>(
  group: TooltipGroupState<Member>,
): TooltipGroupState<Member> {
  return { current: group.current, warm: group.current !== undefined };
}
