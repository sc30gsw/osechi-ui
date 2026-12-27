import {
  createTheme,
  Group,
  Input,
  InputBase,
  OsechiProvider,
  Pill,
  Stack,
  TextInput,
} from "@osechi/core";
import { createSignal, For } from "solid-js";
import { placeOnPage } from "#/src/section-order.ts";
import {
  cities,
  firstTags,
  inputPartsNames,
  inputPartsSectionId,
  inputPartsToggles,
} from "#/src/sections/input-parts-setups.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const fieldsTheme = createTheme({
  components: {
    Input: Input.extend({ defaultProps: { variant: "filled", radius: "xl", size: "md" } }),
    InputWrapper: Input.Wrapper.extend({
      defaultProps: { inputWrapperOrder: ["label", "input", "description", "error"] },
    }),
  },
});

function Tags() {
  const [tags, setTags] = createSignal<readonly string[]>(firstTags);
  const [draft, setDraft] = createSignal("");
  return (
    <InputBase component="div" multiline label={inputPartsNames.tags} labelElement="div">
      <Pill.Group>
        <For each={tags()}>
          {(tag) => (
            <Pill
              withRemoveButton
              onRemove={() => setTags((before) => before.filter((other) => other !== tag))}
              removeButtonProps={{
                "aria-label": `Remove ${tag}`,
                "aria-hidden": "false",
                tabindex: 0,
              }}
            >
              {tag}
            </Pill>
          )}
        </For>
        <Input
          variant="unstyled"
          size="xs"
          aria-label="Add a tag"
          placeholder="Add a tag"
          value={draft()}
          onInput={(event) => setDraft(event.currentTarget.value)}
          onKeyDown={(event) => {
            if (
              event.key !== "Enter" ||
              event.isComposing ||
              event.keyCode === 229 ||
              draft() === ""
            )
              return;
            const added = draft();
            setTags((before) => [...before.filter((tag) => tag !== added), added]);
            setDraft("");
          }}
        />
      </Pill.Group>
    </InputBase>
  );
}

export function InputPartsSection() {
  const { has, flip } = createToggles<(typeof inputPartsToggles)[number]>([]);
  return (
    <section id={inputPartsSectionId} aria-label="Input parts">
      <h2>Input parts</h2>
      <Stack>
        <TextInput
          label={inputPartsNames.live}
          description={inputPartsNames.hint}
          leftSection="JPY"
          rightSection="?"
          leftSectionWidth={has("Widen the left section") ? 96 : 48}
          rightSectionProps={
            has("Tint the right section")
              ? { title: "Ask about prices", style: { color: "var(--osechi-color-red-9)" } }
              : undefined
          }
          rightSectionPointerEvents="auto"
          bottomSection={has("Put a note in the field's foot") ? inputPartsNames.note : undefined}
          loading={has("Load at the left") || has("Load at the right")}
          loadingPosition={has("Load at the left") ? "left" : "right"}
          loaderProps={has("Change the loader") ? { type: "dots", color: "grape" } : undefined}
          error={has("Show the error") ? inputPartsNames.wrong : undefined}
          success={has("Show the success") ? inputPartsNames.right : undefined}
          withErrorStyles={!has("Hide the error's colours")}
          withSuccessStyles={!has("Hide the success's colours")}
          inputWrapperOrder={
            has("Put the hint last") ? ["label", "input", "error", "description"] : undefined
          }
          inputContainer={
            has("Wrap the field")
              ? (field) => (
                  <Group aria-label={inputPartsNames.container} role="group" wrap="nowrap">
                    {field}
                    <span>each</span>
                  </Group>
                )
              : undefined
          }
          withAsterisk={has("Mark it with an asterisk")}
          labelElement={has("Name it with a div") ? "div" : "label"}
        />
        <ToggleButtons names={inputPartsToggles} has={has} flip={flip} />
        <OsechiProvider theme={fieldsTheme}>
          <TextInput label={inputPartsNames.themed} description="From the theme" />
          <TextInput label={inputPartsNames.own} description="Over the theme" size="xs" />
        </OsechiProvider>
        <Tags />
        <Input.Wrapper size="lg">
          <Input.Label for="input-parts-city">{inputPartsNames.city}</Input.Label>
          <Input
            component="select"
            id="input-parts-city"
            size="lg"
            defaultValue={cities[1]}
            withAria={false}
          >
            <For each={cities}>{(city) => <option value={city}>{city}</option>}</For>
          </Input>
          <Input.Description>The label and this line follow the wrapper's size.</Input.Description>
        </Input.Wrapper>
      </Stack>
    </section>
  );
}

placeOnPage(InputPartsSection, 121);
