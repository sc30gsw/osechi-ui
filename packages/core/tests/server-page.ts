import { onTestFinished } from "vite-plus/test";
import { commands } from "vite-plus/test/browser";

type ClientModule = { readonly start: (props: object, host: Element) => () => void };

export async function serverPage<Props extends object>(component: string, props: Props) {
  const { html, boot, client } = await commands.serverPageOf(component, props);
  const host = document.body.appendChild(document.createElement("div"));
  onTestFinished(() => host.remove());
  Reflect.deleteProperty(globalThis, "_$HY");
  host.append(document.createRange().createContextualFragment(boot));
  host.replaceChildren();
  host.innerHTML = html;
  const url = URL.createObjectURL(new Blob([client], { type: "text/javascript" }));
  onTestFinished(() => URL.revokeObjectURL(url));
  const { start }: ClientModule = await import(/* @vite-ignore */ url);
  return {
    host,
    hydrate: (handlers: Partial<Props> = {}) =>
      onTestFinished(start({ ...props, ...handlers }, host)),
  };
}
