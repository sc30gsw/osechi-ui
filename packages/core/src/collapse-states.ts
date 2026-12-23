export type CollapseMotion = { readonly expanded: boolean; readonly moving: boolean };

export function motionAfter(last: CollapseMotion | undefined, expanded: boolean): CollapseMotion {
  return last !== undefined && last.expanded === expanded
    ? last
    : { expanded, moving: last !== undefined };
}

export function isSettledBy(motion: CollapseMotion, open: boolean): boolean {
  return motion.moving && motion.expanded === open;
}

export function atRest(motion: CollapseMotion): CollapseMotion {
  return { expanded: motion.expanded, moving: false };
}

export function reportsEnd(now: CollapseMotion, change: CollapseMotion, removed: boolean): boolean {
  return !removed && now === change;
}

export function holdsContent(keepMounted: boolean, expanded: boolean, shown: boolean): boolean {
  return keepMounted || expanded || shown;
}
