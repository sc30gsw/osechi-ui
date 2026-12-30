export type LeavingMember = { readonly id: string; readonly depth: number };

export type StackState = {
  readonly open: readonly string[];
  readonly leaving: readonly LeavingMember[];
  readonly lastOpen: readonly string[];
};

export type StackSeen = {
  readonly opened: readonly string[];
  readonly present: readonly string[];
};

export function depthOf(stack: StackState, id: string): number {
  const left = stack.leaving.find((each) => each.id === id);
  if (left !== undefined) return left.depth;
  return stack.open.includes(id) ? stack.open.length - 1 - stack.open.indexOf(id) : 0;
}

export function stackAfter(stack: StackState, { opened, present }: StackSeen): StackState {
  const leaves = (id: string) => present.includes(id) && !opened.includes(id);
  const open = [
    ...stack.open.filter((id) => opened.includes(id)),
    ...opened.filter((id) => !stack.open.includes(id)),
  ];
  const leaving = [
    ...stack.leaving.filter(({ id }) => leaves(id)),
    ...stack.open.filter(leaves).map((id) => ({ id, depth: depthOf(stack, id) })),
  ];
  if (open.length > 0) return { open, leaving, lastOpen: open };
  return { open, leaving, lastOpen: leaving.length > 0 ? stack.lastOpen : [] };
}

export function isCovered(stack: StackState, id: string): boolean {
  return depthOf(stack, id) > 0;
}

export function isHidden(stack: StackState, id: string, maxDepth: number): boolean {
  return depthOf(stack, id) > maxDepth;
}

export function sizedBy(stack: StackState): string | undefined {
  return stack.lastOpen[stack.lastOpen.length - 1];
}

export function dimmedBy(stack: StackState): string | undefined {
  return stack.lastOpen[0];
}

export function hasOthers(stack: StackState, id: string): boolean {
  return stack.open.some((each) => each !== id) || stack.leaving.some((each) => each.id !== id);
}

export function dimFades(stack: StackState, id: string): boolean {
  return stack.open.length === 0 || !hasOthers(stack, id);
}
