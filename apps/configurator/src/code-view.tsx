import { Box, Group } from "@solix/core";
import { createSignal, For, onSettled } from "solid-js";
import { inheritedFont, monospace } from "#/src/controls.tsx";
import { codeOf } from "#/src/print-element.ts";
import type { Token, TokenKind } from "#/src/spec.ts";

const tokenColors: Readonly<Record<TokenKind, string>> = {
  keyword: "var(--solix-color-grape-8)",
  tag: "var(--solix-color-blue-8)",
  attribute: "var(--solix-color-teal-8)",
  string: "var(--solix-color-green-8)",
  number: "var(--solix-color-red-8)",
  punctuation: "var(--solix-color-text)",
  text: "var(--solix-color-text)",
};

export const copyLabel = "Copy code";
export const copiedLabel = "Copied";
export const copyFailedLabel = "Copy failed";
export const resetLabel = "Reset";

const copiedFor = 2000;

type CodeViewProps = {
  readonly tokens: readonly Token[];
  readonly changed: number;
  readonly resettable: boolean;
  readonly onReset: () => void;
};

export function CodeView(props: CodeViewProps) {
  const code = () => codeOf(props.tokens);
  const [copied, setCopied] = createSignal(() => {
    code();
    return "";
  });
  let shownSince: ReturnType<typeof setTimeout> | undefined;
  let disposed = false;
  onSettled(() => () => {
    disposed = true;
    clearTimeout(shownSince);
  });
  const say = (said: string) => {
    if (disposed) return;
    setCopied(said);
    clearTimeout(shownSince);
    shownSince = setTimeout(() => setCopied(""), copiedFor);
  };
  const copy = () => {
    const clipboard: Clipboard | undefined = navigator.clipboard;
    if (clipboard === undefined) {
      say(copyFailedLabel);
      return;
    }
    clipboard.writeText(code()).then(
      () => say(copiedLabel),
      () => say(copyFailedLabel),
    );
  };
  return (
    <Box component="section" aria-label="Code" bg="surface" c="text">
      <Group
        justify="space-between"
        gap="xs"
        px="sm"
        py={6}
        bd="0 solid var(--solix-color-border)"
        style={{ "border-bottom-width": "1px" }}
      >
        <Box component="span" fz="sm" c="text">
          {`${props.changed} changed`}
        </Box>
        <Group gap="xs">
          <Box
            component="button"
            type="button"
            fz="sm"
            px="sm"
            h="1.75rem"
            bdrs="sm"
            bd="1px solid var(--solix-color-border)"
            bg="surface"
            c="text"
            disabled={!props.resettable}
            style={inheritedFont}
            onClick={() => props.onReset()}
          >
            {resetLabel}
          </Box>
          <Box
            component="button"
            type="button"
            fz="sm"
            px="sm"
            h="1.75rem"
            bdrs="sm"
            bd="1px solid var(--solix-color-border)"
            bg="surface"
            c="text"
            style={inheritedFont}
            onClick={copy}
          >
            {copied() === copiedLabel ? copiedLabel : copyLabel}
          </Box>
        </Group>
      </Group>
      <Box
        component="pre"
        tabindex={0}
        m={0}
        p="sm"
        fz="sm"
        lh={1.5}
        ff={monospace}
        style={{ "white-space": "pre", "overflow-x": "auto" }}
      >
        <code>
          <For each={props.tokens} keyed={false}>
            {(token) => <span style={{ color: tokenColors[token().kind] }}>{token().text}</span>}
          </For>
        </code>
      </Box>
      <Box role="status" aria-live="polite" fz="xs" px="sm" pb={4} c="text">
        {copied()}
      </Box>
    </Box>
  );
}
