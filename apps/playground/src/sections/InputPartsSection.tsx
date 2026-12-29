import {
  Checkbox,
  createTheme,
  Input,
  InputBase,
  Link,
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
} from "#/src/sections/input-parts-setups.ts";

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
  return (
    <section id={inputPartsSectionId} aria-label="Input parts">
      <h2>Input parts</h2>
      <Stack>
        <TextInput
          label={inputPartsNames.price}
          leftSection={inputPartsNames.sign}
          leftSectionWidth={48}
          rightSection="each"
          rightSectionWidth={48}
          bottomSection={inputPartsNames.note}
        />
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
        <Checkbox
          label={
            <>
              I accept the{" "}
              <Link inherit href={`#${inputPartsSectionId}`}>
                {inputPartsNames.link}
              </Link>
            </>
          }
        />
      </Stack>
    </section>
  );
}

placeOnPage(InputPartsSection, 121);
