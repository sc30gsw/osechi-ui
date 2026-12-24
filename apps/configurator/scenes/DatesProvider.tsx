import { DatesProvider, type DatesProviderProps, WeekdaysRow } from "@osechi/dates";

export function Demo(props: DatesProviderProps) {
  return (
    <DatesProvider {...props}>
      <table>
        <thead>
          <WeekdaysRow />
        </thead>
      </table>
    </DatesProvider>
  );
}
