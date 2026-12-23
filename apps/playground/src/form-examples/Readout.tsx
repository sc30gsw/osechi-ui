function shown(value: unknown): string {
  return typeof value === "string" ? value : JSON.stringify(value);
}

export function Readout(props: { label: string; value: unknown }) {
  return (
    <div>
      {props.label}: <output aria-label={props.label}>{shown(props.value)}</output>
    </div>
  );
}
