export type TooltipGroupState<Member> = {
  readonly current: Member | undefined;
  readonly waiting: Member | undefined;
  readonly warm: boolean;
};

export function groupAfterWait<Member>(
  group: TooltipGroupState<Member>,
  waiting: Member,
): TooltipGroupState<Member> {
  return { ...group, waiting };
}

export function groupAfterOpen<Member>(
  { current, waiting }: TooltipGroupState<Member>,
  opened: Member,
): { readonly group: TooltipGroupState<Member>; readonly closes: readonly Member[] } {
  return {
    group: { current: opened, waiting: undefined, warm: true },
    closes: [current, waiting].flatMap((member) =>
      member === undefined || member === opened ? [] : [member],
    ),
  };
}

export function groupAfterClose<Member>(
  group: TooltipGroupState<Member>,
  closed: Member,
): TooltipGroupState<Member> {
  return group.current === closed ? { ...group, current: undefined, warm: true } : group;
}

export function groupAfterRest<Member>(
  group: TooltipGroupState<Member>,
): TooltipGroupState<Member> {
  return { ...group, warm: group.current !== undefined };
}
