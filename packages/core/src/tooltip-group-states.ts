export type TooltipGroupState<Member> = {
  readonly current: Member | undefined;
  readonly waiting: readonly Member[];
  readonly warm: boolean;
};

export function groupAfterWait<Member>(
  group: TooltipGroupState<Member>,
  member: Member,
): TooltipGroupState<Member> {
  return { ...group, waiting: [...group.waiting.filter((other) => other !== member), member] };
}

export function groupAfterOpen<Member>(
  { current, waiting }: TooltipGroupState<Member>,
  opened: Member,
  afterItsDelay: boolean,
): { readonly group: TooltipGroupState<Member>; readonly closes: readonly Member[] } {
  const others = waiting.filter((member) => member !== opened);
  const replaced = current === undefined || current === opened ? [] : [current];
  return {
    group: { current: opened, waiting: afterItsDelay ? others : [], warm: true },
    closes: afterItsDelay ? replaced : [...replaced, ...others],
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
