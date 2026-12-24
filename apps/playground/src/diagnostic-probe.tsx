import { isDev } from "@solidjs/web";
import { Errored, Show } from "solid-js";
import { pageHasParameter } from "#/src/page-parameter.ts";

export const diagnosticProbeParameter = "solid-diagnostic-probe";
export const diagnosticProbeMessage = "The playground's diagnostic probe threw on purpose.";

function ThrowsOnPurpose(): never {
  throw new Error(diagnosticProbeMessage);
}

export function DiagnosticProbe() {
  if (!isDev) return null;
  return (
    <Show when={pageHasParameter(diagnosticProbeParameter)}>
      <Errored fallback={<p>The diagnostic probe threw.</p>}>
        <ThrowsOnPurpose />
      </Errored>
    </Show>
  );
}
