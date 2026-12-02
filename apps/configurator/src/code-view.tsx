import { Box, Group } from "@solix/core";
import { createSignal, For } from "solid-js";
import { codeOf } from "#/src/print-element.ts";
import type { Token, TokenKind } from "#/src/spec.ts";

/** Each token kind's colour: a shade dark in the light scheme and light in the dark one. */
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

export type CodeViewProps = {
  readonly tokens: readonly Token[];
  readonly changed: number;
  readonly onReset: () => void;
};

/** The printed code, coloured by its tokens, with a copy button that says when it copied. */
export function CodeView(props: CodeViewProps) {
  const code = () => codeOf(props.tokens);
  const [copied, setCopied] = createSignal(() => {
    code();
    return "";
  });
  const copy = () => {
    const text = code();
    navigator.clipboard.writeText(text).then(
      () => setCopied(copiedLabel),
      () => setCopied(copyFailedLabel),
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
            disabled={props.changed === 0}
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
            onClick={copy}
          >
            {copied() === copiedLabel ? copiedLabel : copyLabel}
          </Box>
        </Group>
      </Group>
      <Box
        component="pre"
        m={0}
        p="sm"
        fz="sm"
        ff="monospace"
        style={{ "white-space": "pre-wrap", "overflow-wrap": "anywhere" }}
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
