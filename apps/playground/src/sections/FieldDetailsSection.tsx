import { Button, Input, Stack, Textarea, TextInput } from "@osechi/core";
import { createSignal } from "solid-js";
import { placeOnPage } from "#/src/section-order.ts";
import {
  clearButtonSettings,
  contentSettings,
  fieldDetailsSectionId,
  fieldNames,
  fieldSettings,
} from "#/src/sections/field-details-setups.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

function PriceField() {
  const { has, flip } = createToggles<(typeof fieldSettings)[number]>([]);
  const [presses, setPresses] = createSignal(0);
  const sideWidth = () => (has("Widen both sides") ? 80 : undefined);
  const messageSize = () => (has("Enlarge the message") ? "xl" : undefined);
  const loading = () => has("Load at the left") || has("Load with dots");
  const messageStyles = () => !has("Keep the message off the field");
  return (
    <>
      <TextInput
        label={fieldNames.price}
        description={fieldNames.hint}
        required={has("Require it")}
        withAsterisk={has("Hide the asterisk") ? false : undefined}
        labelElement={has("Name it with a div") ? "div" : "label"}
        inputWrapperOrder={
          has("Put the messages first") ? ["label", "error", "description", "input"] : undefined
        }
        inputContainer={(field) => (
          <div
            title={has("Frame the field") ? fieldNames.frame : undefined}
            style={has("Frame the field") ? { border: "2px dashed", padding: "0.5rem" } : {}}
          >
            {field}
          </div>
        )}
        radius={has("Round it") ? 24 : undefined}
        leftSection={
          <button type="button" tabindex={-1} onClick={() => setPresses((count) => count + 1)}>
            ¥
          </button>
        }
        leftSectionWidth={sideWidth()}
        leftSectionPointerEvents={has("Let the sign take the press") ? "all" : "none"}
        rightSection="each"
        rightSectionWidth={sideWidth()}
        rightSectionProps={{ title: fieldNames.unit }}
        inputSize={has("Make it ten characters wide") ? "10" : undefined}
        styles={{ input: { width: has("Make it ten characters wide") ? "auto" : undefined } }}
        loading={loading()}
        loadingPosition={has("Load at the left") ? "left" : "right"}
        loaderProps={{ type: has("Load with dots") ? "dots" : "oval" }}
        error={has("Show the error") ? fieldNames.error : undefined}
        errorProps={{ size: messageSize() }}
        withErrorStyles={messageStyles()}
        success={has("Show the success") ? fieldNames.success : undefined}
        successProps={{ size: messageSize() }}
        withSuccessStyles={messageStyles()}
      />
      <p>
        Presses on the sign: <output aria-label="Presses on the sign">{presses()}</output>
      </p>
      <Input.Wrapper
        label="Discount"
        description="In percent"
        size={has("Enlarge the texts") ? "xl" : "sm"}
      >
        <Input
          bottomSection="Discounts end on Monday"
          bottomSectionProps={{ title: fieldNames.note }}
        />
      </Input.Wrapper>
      <Input.Wrapper
        label={fieldNames.bareLabel}
        labelElement="div"
        description="A search field with a name of its own"
      >
        <Input withAria={false} aria-label={fieldNames.bare} />
      </Input.Wrapper>
      <ToggleButtons names={fieldSettings} has={has} flip={flip} />
    </>
  );
}

function ClearedField() {
  const { has, flip } = createToggles<(typeof clearButtonSettings)[number]>([]);
  const [value, setValue] = createSignal("1200");
  return (
    <>
      <Input
        aria-label="Highest price"
        value={value()}
        onInput={(event) => setValue(event.currentTarget.value)}
        rightSectionPointerEvents="all"
        rightSection={
          <Input.ClearButton
            aria-label={fieldNames.clear}
            onClick={() => setValue("")}
            disabled={has("Turn the clear button off")}
            size={has("Enlarge the clear button") ? "lg" : "sm"}
            variant={has("Give the clear button no surface") ? "transparent" : "subtle"}
          />
        }
      />
      <ToggleButtons names={clearButtonSettings} has={has} flip={flip} />
    </>
  );
}

function FieldsOfOtherContent() {
  const { has, flip } = createToggles<(typeof contentSettings)[number]>([]);
  return (
    <>
      <Input.Wrapper
        label={fieldNames.sizes}
        labelElement="div"
        description="Every size costs the same"
        error="Pick a size"
        withBlockChildren={has("Keep the sizes in one block")}
      >
        <Button variant="default">Small</Button>
        <Button variant="default">Large</Button>
      </Input.Wrapper>
      <Textarea
        label={fieldNames.notes}
        bottomSection={fieldNames.noteCount}
        bottomSectionPointerEvents={has("Let the note take the press") ? "all" : undefined}
      />
      <ToggleButtons names={contentSettings} has={has} flip={flip} />
    </>
  );
}

export function FieldDetailsSection() {
  return (
    <section id={fieldDetailsSectionId} aria-label="Details of a field">
      <h2>Details of a field</h2>
      <Stack>
        <PriceField />
        <ClearedField />
        <FieldsOfOtherContent />
      </Stack>
    </section>
  );
}

placeOnPage(FieldDetailsSection, 131);
