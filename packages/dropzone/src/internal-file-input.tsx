import type { JSX } from "@solidjs/web";

const inTheFlowButUnseen: JSX.CSSProperties = {
  border: 0,
  display: "block",
  height: 0,
  margin: 0,
  "max-width": 0,
  opacity: 0,
  overflow: "hidden",
  padding: 0,
  width: 0,
};

export function FileInput(props: JSX.InputHTMLAttributes<HTMLInputElement>): JSX.Element {
  return <input type="file" tabindex="-1" {...props} style={props.style ?? inTheFlowButUnseen} />;
}
