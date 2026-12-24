import {
  createBrowserLanguage,
  createNetwork,
  createOrientation,
  createOs,
  createPreferredColorScheme,
  createPreferredLanguages,
} from "@osechi/primitives";
import { For, Show } from "solid-js";
import { placeOnPage } from "#/src/section-order.ts";

const greetings = { en: "Welcome", ja: "ようこそ", fr: "Bienvenue" } as const;

export function PageValuesSection() {
  const language = createBrowserLanguage();
  const languages = createPreferredLanguages();
  const network = createNetwork();
  const orientation = createOrientation();
  const os = createOs();
  const preferred = createPreferredColorScheme();
  const price = () =>
    new Intl.NumberFormat(language() ?? "en", { style: "currency", currency: "EUR" }).format(
      1234.5,
    );
  const greeting = () =>
    greetings[
      languages()
        .map((tag) => tag.split("-")[0] ?? tag)
        .find(isTranslated) ?? "en"
    ];

  return (
    <section id="page-values" aria-labelledby="page-values-heading">
      <h2 id="page-values-heading">Page values</h2>
      <div role="group" aria-label="createBrowserLanguage">
        <p>
          Price in <output data-testid="page-values-language">{language() ?? "not known"}</output>:{" "}
          <output data-testid="page-values-price">{price()}</output>
        </p>
      </div>
      <div role="group" aria-label="createPreferredLanguages">
        <p data-testid="page-values-greeting">{greeting()}</p>
        <ol data-testid="page-values-languages">
          <For each={languages()}>{(tag) => <li>{tag}</li>}</For>
        </ol>
      </div>
      <div role="group" aria-label="createNetwork">
        <p role="status" data-testid="page-values-network">
          {network.online()
            ? "You are online. Changes are saved."
            : "You are offline. Changes are kept on this device."}
        </p>
        <button type="button" disabled={!network.online()}>
          Upload
        </button>
        <Show when={network.effectiveType()}>
          {(speed) => <p>Speed class of the connection: {speed()}</p>}
        </Show>
      </div>
      <div role="group" aria-label="createOrientation">
        <p data-testid="page-values-orientation">
          {orientation.type().startsWith("portrait")
            ? "The screen is upright: the video sits above its chapters."
            : "The screen is wide: the video sits beside its chapters."}
        </p>
        <p>
          <output data-testid="page-values-angle">
            {orientation.type()}, {orientation.angle()} degrees
          </output>
        </p>
      </div>
      <div role="group" aria-label="createOs">
        <p>
          Search with <kbd data-testid="page-values-shortcut">{shortcut(os())}</kbd> on{" "}
          <output data-testid="page-values-os">{os()}</output>
        </p>
      </div>
      <div role="group" aria-label="createPreferredColorScheme">
        <p>
          Your system asks for the <output data-testid="page-values-scheme">{preferred()}</output>{" "}
          scheme.
        </p>
      </div>
    </section>
  );
}

function isTranslated(language: string): language is keyof typeof greetings {
  return Object.hasOwn(greetings, language);
}

function shortcut(os: string): string {
  return os === "macos" || os === "ios" ? "⌘ K" : "Ctrl K";
}

placeOnPage(PageValuesSection, 402);
