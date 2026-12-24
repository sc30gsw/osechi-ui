import { DatesProvider, type DatesProviderProps, useDatesContext } from "@osechi/dates";

function Shown() {
  const dates = useDatesContext();
  return <output aria-label="Locale">{dates.locale}</output>;
}

export function Demo(props: DatesProviderProps) {
  return (
    <DatesProvider {...props}>
      <Shown />
    </DatesProvider>
  );
}
