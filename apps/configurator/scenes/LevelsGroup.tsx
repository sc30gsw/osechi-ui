import { LevelsGroup, type LevelsGroupProps, MonthLevel } from "@osechi/dates";

export function Demo(props: LevelsGroupProps) {
  return (
    <LevelsGroup {...props}>
      <MonthLevel month="2026-03-14" withNext={false} />
      <MonthLevel month="2026-04-14" withPrevious={false} />
    </LevelsGroup>
  );
}
