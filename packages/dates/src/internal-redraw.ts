import { type Accessor, createSignal, onSettled } from "solid-js";

type RedrawAfterHydration = {
  readonly drawing: Accessor<object>;
  readonly mark: (element: HTMLElement) => void;
};

export function createRedrawAfterHydration(dates: Accessor<string>): RedrawAfterHydration {
  const [drawing, setDrawing] = createSignal<object>({});
  let marked: HTMLElement | undefined;
  onSettled(() => {
    const serverDrewOtherDates = marked?.dataset["drawnDates"] !== dates();
    if (serverDrewOtherDates) setDrawing({});
  });
  return { drawing, mark: (element) => (marked = element) };
}
