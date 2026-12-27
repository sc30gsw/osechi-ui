import { type Accessor, createSignal, onSettled } from "solid-js";

const tab = '[role="tab"]';
const besideTheTabs = `:scope > :not(${tab}, [role="presentation"])`;

const placesIn = (list: HTMLElement) =>
  [...list.querySelectorAll<HTMLElement>(tab)]
    .map(({ offsetLeft, offsetTop }) => `${offsetLeft} ${offsetTop}`)
    .join();

export function createTabPlaces(list: () => HTMLElement | undefined): Accessor<string | undefined> {
  const [places, setPlaces] = createSignal<string>();
  onSettled(() => {
    const element = list();
    if (element === undefined) return undefined;
    const read = () => setPlaces(placesIn(element));
    const sizes = new ResizeObserver(read);
    const follow = () => {
      sizes.disconnect();
      for (const beside of element.querySelectorAll(besideTheTabs)) sizes.observe(beside);
      read();
    };
    const changes = new MutationObserver(follow);
    changes.observe(element, { attributeFilter: ["class", "style"], childList: true });
    follow();
    return () => {
      sizes.disconnect();
      changes.disconnect();
    };
  });
  return places;
}
