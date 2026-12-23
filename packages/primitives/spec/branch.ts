import { createRoot } from "solid-js";

export function branch(render: () => void): () => void {
  return createRoot((dispose) => {
    render();
    return dispose;
  });
}
