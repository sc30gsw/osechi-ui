import { WeekdaysRow, type WeekdaysRowProps } from "@osechi/dates";

export function Demo(props: WeekdaysRowProps) {
  return (
    <table>
      <thead>
        <WeekdaysRow {...props} />
      </thead>
    </table>
  );
}
