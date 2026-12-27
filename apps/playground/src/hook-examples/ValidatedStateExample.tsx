import { Stack, TextInput } from "@osechi/core";
import { createValidatedState } from "@osechi/primitives";
import { Readout } from "#/src/form-examples/Readout.tsx";

const isAddress = (text: string) => /^\S+@\S+$/.test(text);

export function ValidatedStateExample() {
  const [{ value, lastValidValue, valid }, setAddress] = createValidatedState("", isAddress, true);

  return (
    <Stack gap="sm">
      <TextInput
        label="Your address"
        placeholder="aya@example.com"
        value={value()}
        error={valid() ? undefined : "Write it as name@example.com"}
        onInput={(event) => setAddress(event.currentTarget.value)}
      />
      <Readout label="Valid" value={valid()} />
      <Readout label="Last valid address" value={lastValidValue() || "none"} />
    </Stack>
  );
}
