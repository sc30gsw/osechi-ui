export type PopoverGroupState<Member> = { readonly current: Member | undefined };

export function groupAfterOpen<Member>(
  { current }: PopoverGroupState<Member>,
  opened: Member,
): { readonly group: PopoverGroupState<Member>; readonly closes: Member | undefined } {
  return { group: { current: opened }, closes: current === opened ? undefined : current };
}

export function groupAfterLeave<Member>(
  group: PopoverGroupState<Member>,
  left: Member,
): PopoverGroupState<Member> {
  return group.current === left ? { current: undefined } : group;
}
