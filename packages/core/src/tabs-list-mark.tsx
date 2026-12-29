import { onSettled } from "solid-js";
import { onceStill } from "#/src/after-transitions.ts";
import { placeOverTab } from "#/src/place-over-tab.ts";
import { TabsIndicator } from "#/src/TabsIndicator.tsx";
import { TabsMarkSource } from "#/src/tabs-context.ts";

export function TabsListMark(props: { from: HTMLElement | undefined; onRest: () => void }) {
  let mark: HTMLElement | undefined;
  onSettled(() => {
    let gone = false;
    if (mark && props.from) placeOverTab(mark, props.from);
    const frame = requestAnimationFrame(() =>
      onceStill(mark, () => {
        if (!gone) props.onRest();
      }),
    );
    return () => {
      gone = true;
      cancelAnimationFrame(frame);
    };
  });
  return (
    <TabsMarkSource value="list">
      <TabsIndicator ref={(element: HTMLElement) => (mark = element)} />
    </TabsMarkSource>
  );
}
