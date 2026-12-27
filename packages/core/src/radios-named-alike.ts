export function radiosNamedAlike<Element extends HTMLInputElement | HTMLButtonElement>(
  radio: Element,
  selector: string,
): Element[] {
  if (radio.name === "") return [radio];
  const page = radio.getRootNode() as Document | ShadowRoot;
  return [...page.querySelectorAll<Element>(selector)].filter(
    ({ name, form }) => name === radio.name && form === radio.form,
  );
}
