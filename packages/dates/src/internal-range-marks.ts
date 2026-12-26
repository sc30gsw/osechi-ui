type RangeProps = {
  readonly selected?: boolean;
  readonly inRange?: boolean;
  readonly firstInRange?: boolean;
  readonly lastInRange?: boolean;
  readonly disabled?: boolean;
};

export function rangeMarks(props: RangeProps) {
  const enabled = (given: boolean | undefined) => Boolean(given) && !props.disabled;
  return {
    selected: enabled(props.selected),
    inRange: enabled(props.inRange),
    firstInRange: enabled(props.firstInRange),
    lastInRange: enabled(props.lastInRange),
  };
}
