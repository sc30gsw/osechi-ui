import { skillChecks } from "#/scripts/skill-checks.ts";

const quickFiles = [
  "apps/storybook/tests/accessibility-scan.test.ts",
  "apps/storybook/tests/broken-stories.test.ts",
  "apps/storybook/tests/every-value-judge.test.ts",
  "apps/storybook/tests/every-value-stories.test.ts",
  "apps/storybook/tests/stories-in-verify.test.ts",
  "apps/storybook/tests/story-controls-watch.test.ts",
  "apps/storybook/tests/story-controls.test.ts",
  "apps/storybook/tests/story-coverage.test.ts",
  "apps/storybook/tests/storybook-interface.test.ts",
  "packages/core/tests/component-exports.test.ts",
  "tests/rules/workspace-rules.test.ts",
];
const storyFiles = [
  "apps/storybook/src/Box.stories.tsx",
  "apps/storybook/src/Button.stories.tsx",
  "apps/storybook/src/ButtonGroup.stories.tsx",
  "apps/storybook/src/ButtonGroupSection.stories.tsx",
  "apps/storybook/src/Center.stories.tsx",
  "apps/storybook/src/Collapse.stories.tsx",
  "apps/storybook/src/ColorSchemeScript.stories.tsx",
  "apps/storybook/src/CommonProps.stories.tsx",
  "apps/storybook/src/Container.stories.tsx",
  "apps/storybook/src/Accordion.stories.tsx",
  "apps/storybook/src/AccordionChevron.stories.tsx",
  "apps/storybook/src/AccordionControl.stories.tsx",
  "apps/storybook/src/AccordionItem.stories.tsx",
  "apps/storybook/src/AccordionPanel.stories.tsx",
  "apps/storybook/src/CloseButton.stories.tsx",
  "apps/storybook/src/DirectionProvider.stories.tsx",
  "apps/storybook/src/Flex.stories.tsx",
  "apps/storybook/src/FocusTrap.stories.tsx",
  "apps/storybook/src/Grid.stories.tsx",
  "apps/storybook/src/GridCol.stories.tsx",
  "apps/storybook/src/Group.stories.tsx",
  "apps/storybook/src/Input.stories.tsx",
  "apps/storybook/src/InputBase.stories.tsx",
  "apps/storybook/src/InputClearButton.stories.tsx",
  "apps/storybook/src/InputDescription.stories.tsx",
  "apps/storybook/src/InputError.stories.tsx",
  "apps/storybook/src/InputLabel.stories.tsx",
  "apps/storybook/src/InputPlaceholder.stories.tsx",
  "apps/storybook/src/InputSuccess.stories.tsx",
  "apps/storybook/src/InputWrapper.stories.tsx",
  "apps/storybook/src/Loader.stories.tsx",
  "apps/storybook/src/Modal.stories.tsx",
  "apps/storybook/src/ModalBody.stories.tsx",
  "apps/storybook/src/ModalCloseButton.stories.tsx",
  "apps/storybook/src/ModalContent.stories.tsx",
  "apps/storybook/src/ModalHeader.stories.tsx",
  "apps/storybook/src/ModalOverlay.stories.tsx",
  "apps/storybook/src/ModalRoot.stories.tsx",
  "apps/storybook/src/ModalStack.stories.tsx",
  "apps/storybook/src/ModalTitle.stories.tsx",
  "apps/storybook/src/OptionalPortal.stories.tsx",
  "apps/storybook/src/Portal.stories.tsx",
  "apps/storybook/src/Overlay.stories.tsx",
  "apps/storybook/src/SimpleGrid.stories.tsx",
  "apps/storybook/src/OsechiProvider.stories.tsx",
  "apps/storybook/src/Space.stories.tsx",
  "apps/storybook/src/Stack.stories.tsx",
  "apps/storybook/src/Tabs.stories.tsx",
  "apps/storybook/src/TabsIndicator.stories.tsx",
  "apps/storybook/src/TabsList.stories.tsx",
  "apps/storybook/src/TabsPanel.stories.tsx",
  "apps/storybook/src/TabsTab.stories.tsx",
  "apps/storybook/src/TextInput.stories.tsx",
  "apps/storybook/src/Transition.stories.tsx",
  "apps/storybook/src/UnstyledButton.stories.tsx",
  "apps/storybook/tests/story-spec.test.ts",
];
const brokenFile = "apps/storybook/tests/broken-stories.test.ts";
const controlsFile = "apps/storybook/tests/story-controls.test.ts";
const coverageFile = "apps/storybook/tests/story-coverage.test.ts";
const judgeFile = "apps/storybook/tests/every-value-judge.test.ts";
const interfaceFile = "apps/storybook/tests/storybook-interface.test.ts";
const interfaceE2eFile = "apps/storybook/tests/storybook-interface.e2e.ts";
const sourceDigestFile = "tests/source-digest.test.ts";
const buttonStories = "apps/storybook/src/Button.stories.tsx";
const previewFile = "apps/storybook/.storybook/preview.ts";

export default skillChecks({
  run: [
    { tool: "vitest", files: quickFiles, seed: 1, timeoutMs: 600_000 },
    { tool: "vitest", files: storyFiles, projects: ["stories*", "story spec"], timeoutMs: 1_200_000 },
  ],
  breaks: [
    {
      name: "accessibility failures revert to todo",
      why: "Every story must fail on the accessibility rules the project sets, not merely report them.",
      edits: [{ file: previewFile, replace: '  test: "error",\n', with: "" }],
      steps: [{ run: { tool: "vitest", files: [brokenFile] }, expect: { fail: [{ file: brokenFile, saying: 'a11y.test is "todo"', test: "one run of every broken story fails AccessibilityDisabled for its own reason" }] } }],
    },
    {
      name: "diagnostics before a story are ignored",
      why: "A diagnostic raised before a story must fail the story that first observes it.",
      edits: [{ file: previewFile, replace: "  if (prior.length > 0) {", with: "  if (false) {" }],
      steps: [{ run: { tool: "vitest", files: [brokenFile] }, expect: { fail: [{ file: brokenFile, test: "RunsAfterALateDiagnostic" }] } }],
    },
    {
      name: "diagnostics after a story are ignored",
      why: "A Solid diagnostic raised while a story runs must fail that story.",
      edits: [{ file: previewFile, replace: "  if (raised.length > 0) {", with: "  if (false) {" }],
      steps: [{ run: { tool: "vitest", files: [brokenFile] }, expect: { fail: [{ file: brokenFile, test: "one run of every broken story fails EffectWithoutOwner for its own reason" }] } }],
    },
    {
      name: "Button's meta drops generated argTypes",
      why: "Every public prop must have the control its type gives.",
      edits: [{ file: buttonStories, replace: "  argTypes: argTypesOf(Button),\n", with: "" }],
      steps: [
        { run: { tool: "check" }, expect: { fail: [{ file: buttonStories, saying: "Property 'argTypes' is missing in type" }] } },
        { run: { tool: "vitest", files: [controlsFile] }, expect: { fail: [{ file: controlsFile, test: "that is of a component the library exports is composed with exactly the controls the generated argTypes give each public prop" }] } },
      ],
    },
    {
      name: "Button's size control is switched off",
      why: "A public prop may not lose the control its type gives.",
      edits: [{ file: buttonStories, replace: "  argTypes: argTypesOf(Button),", with: "  argTypes: { ...argTypesOf(Button), size: { control: false } }," }],
      steps: [{ run: { tool: "vitest", files: [controlsFile] }, expect: { fail: [{ file: controlsFile, test: "that is of a component the library exports is composed with exactly the controls" }] } }],
    },
    {
      name: "generated controls add actions",
      why: "A generated control must add no arg beyond the control the prop's type gives.",
      edits: [{ file: "scripts/story-controls.ts", replace: "  return {\n    ...storyControlOf(prop),\n", with: "  return {\n    ...storyControlOf(prop),\n    action: prop.name,\n" }],
      steps: [{ run: { tool: "vitest", files: [controlsFile] }, expect: { fail: [{ file: controlsFile, test: "the controls add no arg: each composed story's args are the args its file writes" }] } }],
    },
    {
      name: "Button excludes size in meta parameters",
      why: "A story meta may not hide a public prop's generated control.",
      edits: [{ file: buttonStories, replace: "  argTypes: argTypesOf(Button),", with: "  argTypes: argTypesOf(Button),\n  parameters: { controls: { exclude: [\"size\"] } }," }],
      steps: [{ run: { tool: "check" }, expect: { fail: [{ file: buttonStories, saying: "Type '{ exclude: string[]; }' is not assignable to type 'undefined'" }] } }],
    },
    {
      name: "Button disables the size table row",
      why: "A generated control may not be hidden through Storybook's table metadata.",
      edits: [{ file: buttonStories, replace: "  argTypes: argTypesOf(Button),", with: "  argTypes: { ...argTypesOf(Button), size: { ...argTypesOf(Button).size, table: { disable: true } } }," }],
      steps: [{ run: { tool: "vitest", files: [controlsFile] }, expect: { fail: [{ file: controlsFile, test: "that is of a component the library exports is composed with exactly the controls" }] } }],
    },
    {
      name: "Button hides variant behind another arg",
      why: "A generated control may not be hidden conditionally.",
      edits: [{ file: buttonStories, replace: "  argTypes: argTypesOf(Button),", with: "  argTypes: { ...argTypesOf(Button), variant: { ...argTypesOf(Button).variant, if: { arg: \"disabled\" } } }," }],
      steps: [{ run: { tool: "vitest", files: [controlsFile] }, expect: { fail: [{ file: controlsFile, test: "that is of a component the library exports is composed with exactly the controls" }] } }],
    },
    {
      name: "an untyped story disables controls",
      why: "The hiding test must reject controls parameters that hide controls outside the typed meta contract.",
      edits: [{ file: buttonStories, replace: 'export const EveryUnstyled: Story = everyValueOf(meta, "unstyled");', with: 'export const EveryUnstyled: Story = everyValueOf(meta, "unstyled");\n\nexport const Hidden = { parameters: { controls: { disable: true } } };' }],
      steps: [{ run: { tool: "vitest", files: [controlsFile] }, expect: { fail: [{ file: controlsFile, test: "that is of a component the library exports is composed with exactly the controls the generated argTypes give each public prop" }] } }],
    },
    {
      name: "a stale library build is accepted",
      why: "No test may read a dist built from sources other than the current ones.",
      edits: [{ file: "scripts/source-digest.ts", replace: "  if (digestOf(recipe) !== recorded.digest) {", with: "  return;\n  if (digestOf(recipe) !== recorded.digest) {" }],
      steps: [{ run: { tool: "vitest", files: [sourceDigestFile], seed: 1 }, expect: { fail: [{ file: sourceDigestFile, test: "a dist with no digest, or one of other inputs, is refused with the command that rebuilds it" }] } }],
    },
    {
      name: "Storybook does not prove its library build",
      why: "Storybook's Vite pipeline must carry the source-digest plugin.",
      edits: [{ file: "apps/storybook/.storybook/main.ts", replace: ", builtFromItsSources()", with: "" }],
      steps: [{ run: { tool: "vitest", files: [sourceDigestFile], seed: 1 }, expect: { fail: [{ file: sourceDigestFile, test: "Storybook, for its server, its static build and its stories projects, and the playground, for its server and its build, use the plugin" }] } }],
    },
    {
      name: "the playground does not prove its library build",
      why: "The playground's Vite pipeline must carry the source-digest plugin.",
      edits: [{ file: "apps/playground/vite.config.ts", replace: "    builtFromItsSources(),\n", with: "" }],
      steps: [{ run: { tool: "vitest", files: [sourceDigestFile], seed: 1 }, expect: { fail: [{ file: sourceDigestFile, test: "Storybook, for its server, its static build and its stories projects, and the playground, for its server and its build, use the plugin" }] } }],
    },
    {
      name: "values are told apart by attributes",
      why: "The every-value judge must compare what is painted, not attributes that merely accompany the value.",
      edits: [{ file: "apps/storybook/every-value.tsx", replace: "  return [\n    ...declarationsOf(getComputedStyle(element)),", with: "  return [\n    element.tagName,\n    ...[...element.attributes].map((attribute) => attribute.name + \"=\" + attribute.value),\n    ...declarationsOf(getComputedStyle(element))," }],
      steps: [{ run: { tool: "vitest", files: [brokenFile] }, expect: { fail: [{ file: brokenFile, test: "VariantOnlyAsAnAttribute" }] } }],
    },
    {
      name: "custom properties count as visible differences",
      why: "An unread custom property must not make two values look different.",
      edits: [{ file: "apps/storybook/every-value.tsx", replace: "    .filter((property) => !property.startsWith(\"--\"))\n", with: "" }],
      steps: [{ run: { tool: "vitest", files: [brokenFile] }, expect: { fail: [{ file: brokenFile, test: "UnstyledOnlyAsAnUnreadCustomProperty" }] } }],
    },
    {
      name: "the default render bypasses Solid",
      why: "everyValueOf must render through createComponent so props stay reactive.",
      edits: [{ file: "apps/storybook/every-value.tsx", replace: "  return (args) => createComponent(component, args);", with: "  return (args) => component(args);" }],
      steps: [{ run: { tool: "vitest", files: [brokenFile] }, expect: { fail: [{ file: brokenFile, test: "ReadsASignalInItsBody" }] } }],
    },
    {
      name: "every alike reason is always in force",
      why: "Alike groups must apply only in the engine, scheme, viewport or combination they declare.",
      edits: [{ file: "apps/storybook/every-value-judge.ts", replace: "function inForce(because: Because, surroundings: Surroundings): boolean {\n", with: "function inForce(because: Because, surroundings: Surroundings): boolean {\n  return true;\n" }],
      steps: [{ run: { tool: "vitest", files: [judgeFile], seed: 1 }, expect: { fail: [{ file: judgeFile, test: "a scheme or system-scheme group is in force only in its scheme" }] } }],
    },
    {
      name: "stale alike groups are never reported",
      why: "A group whose values now differ must be reported as no longer needed.",
      edits: [{ file: "apps/storybook/every-value-judge.ts", replace: "    return apart.length > 0", with: "    return false" }],
      steps: [{ run: { tool: "vitest", files: [judgeFile], seed: 1 }, expect: { fail: [{ file: judgeFile, test: "a group that is in force while the values look different is no longer needed" }] } }],
    },
    {
      name: "the story viewport is never checked",
      why: "A viewport-scoped alike group must be checked at the viewport the story sets.",
      edits: [{ file: "apps/storybook/every-value-judge.ts", replace: "    viewport !== undefined && surroundings.width !== viewport", with: "    false" }],
      steps: [{ run: { tool: "vitest", files: [judgeFile], seed: 1 }, expect: { fail: [{ file: judgeFile, test: "a story that sets a viewport fails on a page of another width" }] } }],
    },
    {
      name: "alike values outside the shown options are accepted",
      why: "An alike group may not declare a value the story never shows.",
      edits: [
        {
          file: "apps/storybook/every-value-judge.ts",
          replace: "      strangers.length > 0\n",
          with: "      false\n",
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: [judgeFile], seed: 1 },
          expect: { fail: [{ file: judgeFile, test: "a group that names a value the story does not show fails with its own message" }] },
        },
      ],
    },
    {
      name: "every pseudo-element is always read",
      why: "The judge must read only pseudo-elements the element generates.",
      edits: [{ file: "apps/storybook/every-value-judge.ts", replace: "  ].flatMap(([pseudo, content]) => (notGenerated.has(content) ? [] : [pseudo]));", with: "  ].map(([pseudo]) => pseudo);" }],
      steps: [{ run: { tool: "vitest", files: [judgeFile], seed: 1 }, expect: { fail: [{ file: judgeFile, test: "the look reads ::before and ::after only when their content generates a box" }] } }],
    },
    {
      name: "a breakpoint value story is missing",
      why: "Every value of a public prop must be shown or explained, including values shown only at a story viewport.",
      edits: [
        {
          file: "apps/storybook/src/CommonProps.stories.tsx",
          replace: 'export const EveryHiddenFromAt880px: Story = everyBreakpointValueAt(meta, "hiddenFrom", 880);\n\n',
          with: "",
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: ["apps/storybook/tests/every-value-stories.test.ts"] },
          expect: {
            fail: [
              {
                file: "apps/storybook/tests/every-value-stories.test.ts",
                test: "every prop that takes a breakpoint has an everyValueOf story at each width",
              },
            ],
          },
        },
      ],
    },
    {
      name: "a scale named like the breakpoints counts as a breakpoint",
      why: "A prop that takes a key of a scale whose keys share the breakpoints' names, as the Modal's shadow does, takes no breakpoint, so it needs no story at each width.",
      edits: [
        {
          file: "apps/storybook/tests/every-value-stories.test.ts",
          replace: "        scale === undefined &&\n",
          with: "",
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: ["apps/storybook/tests/every-value-stories.test.ts"] },
          expect: {
            fail: [
              {
                file: "apps/storybook/tests/every-value-stories.test.ts",
                test: "every prop that takes a breakpoint has an everyValueOf story at each width",
              },
            ],
          },
        },
      ],
    },
    {
      name: "every pseudo-element is read for every element",
      why: "The every-value judge must read only pseudo-elements the element generates, not pseudo-elements that cannot carry the value.",
      edits: [
        {
          file: "apps/storybook/every-value.tsx",
          replace: "    ...generatedPseudoElements(factsOf(element)).flatMap((pseudo) =>\n",
          with: '    ...["::before", "::after", "::marker", "::placeholder"].flatMap((pseudo) =>\n',
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: ["apps/storybook/tests/broken-stories.test.ts"] },
          expect: {
            fail: [
              {
                file: "apps/storybook/tests/broken-stories.test.ts",
                test: "fails LightHiddenOnlyInAnUngeneratedPseudoElement",
              },
            ],
          },
        },
      ],
    },
    {
      name: "an alike group explains sameness with the wrong reason",
      why: "Alike groups must carry the reason the values render alike, so a wrong explanation is not accepted as coverage.",
      edits: [
        {
          file: "apps/storybook/src/Group.stories.tsx",
          replace: '  alike: keywordGroupsOfAPropertyNotInherited("nowrap", "wrap-reverse", "wrap"),\n',
          with: '  alike: keywordGroupsOfAPropertyNotInherited("nowrap", "wrap-reverse", "wrap").map((group) => ({ ...group, because: { ...group.because, reason: "another because" } })),\n',
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: ["apps/storybook/tests/every-value-stories.test.ts"] },
          expect: {
            fail: [
              {
                file: "apps/storybook/tests/every-value-stories.test.ts",
                test: "declares them alike only through one of the two keyword helpers",
              },
            ],
          },
        },
      ],
    },
    {
      name: "a Flex prop coverage story is missing",
      why: "Every public prop must be received by a component in an indexed story.",
      edits: [
        {
          file: "apps/storybook/src/Flex.stories.tsx",
          replace: '      rowGap="xs"\n',
          with: "",
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: storyFiles, projects: ["stories (chromium)", "story spec"], timeoutMs: 1_200_000 },
          expect: { fail: [{ file: "apps/storybook/tests/story-spec.test.ts", saying: "Flex's prop rowGap", test: "every own prop of every component was received by that component, mounted in the canvas of an indexed story" }] },
        },
      ],
    },
    {
      name: "a shared prop coverage story is missing",
      why: "Every shared public prop must be received by a component in an indexed story.",
      edits: [
        {
          file: "apps/storybook/src/CommonProps.stories.tsx",
          replace: '      <Box tt="uppercase">tt</Box>\n',
          with: "",
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: storyFiles, projects: ["stories (chromium)", "story spec"], timeoutMs: 1_200_000 },
          expect: { fail: [{ file: "apps/storybook/tests/story-spec.test.ts", saying: "the shared prop tt", test: "every own prop of every component was received by that component, mounted in the canvas of an indexed story" }] },
        },
      ],
    },
    {
      name: "a closed-union value story is missing",
      why: "Every value of a closed-union prop must be shown or explained.",
      edits: [{ file: "apps/storybook/every-value.tsx", replace: "<For each={valuesOf(meta, prop)}>", with: '<For each={valuesOf(meta, prop).filter((value) => prop !== "strategy" || value !== "grid")}>' }],
      steps: [
        {
          run: { tool: "vitest", files: storyFiles, projects: ["stories (chromium)", "story spec"], timeoutMs: 1_200_000 },
          expect: { fail: [{ file: "apps/storybook/tests/story-spec.test.ts", saying: "Container's prop strategy as grid", test: "every value of every prop whose type is a closed union of literals was received by a component mounted in its story's canvas" }] },
        },
      ],
    },
    {
      name: "a behaviour prop play does not check its callback",
      why: "A behaviour prop counts as played only when the story fails after its value is substituted.",
      edits: [
        {
          file: "apps/storybook/src/Tabs.stories.tsx",
          replace: `  play: async ({ args, canvas }) => {
    await pressFrom(canvas, "Inbox");
    await expect(args.onChange).toHaveBeenCalledWith("inbox", expect.anything());
    await selectedIs(canvas, "Drafts");
  },
`,
          with: `  play: async () => {},
`,
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: storyFiles, projects: ["stories (chromium)", "story spec"], timeoutMs: 1_200_000 },
          expect: { fail: [{ file: "apps/storybook/tests/story-spec.test.ts", saying: "Tabs's prop onChange", test: "every prop with behaviour, which its type tells, played" }] },
        },
      ],
    },
    {
      name: "a callback prop play does not read the nonce style",
      why: "A callback prop counts as played only when its substituted value makes the story fail.",
      edits: [
        {
          file: "apps/storybook/src/OsechiProvider.stories.tsx",
          replace: `  play: async ({ canvasElement }) => {
    const styles = [...canvasElement.ownerDocument.querySelectorAll("style")];
    await expect(styles.find((style) => style.nonce === providerNonce)).toBeInstanceOf(
      HTMLStyleElement,
    );
  },
`,
          with: `  play: async () => {},
`,
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: storyFiles, projects: ["stories (chromium)", "story spec"], timeoutMs: 1_200_000 },
          expect: { fail: [{ file: "apps/storybook/tests/story-spec.test.ts", saying: "OsechiProvider's prop getStyleNonce", test: "every prop with behaviour, which its type tells, played" }] },
        },
      ],
    },
    {
      name: "a substituted callback run ends at the story timeout",
      why: "A story that can finish only when its callback runs must time out under the substitute, and that timeout must still record no behaviour as played.",
      edits: [
        {
          file: "apps/storybook/src/Tabs.stories.tsx",
          replace: "    await expect(args.onChange).toHaveBeenCalledWith(\"inbox\", expect.anything());\n",
          with: "",
        },
        {
          file: "apps/storybook/src/Tabs.stories.tsx",
          replace: `export const WrapsToTheFirstTab: Story = {`,
          with: `export const AwaitsTheCallback: Story = {
  args: { onChange: fn() },
  play: async ({ args, canvas }) => {
    let resolve = () => {};
    const called = new Promise<void>((done) => {
      resolve = done;
    });
    (args.onChange as { mockImplementation: (callback: () => void) => void }).mockImplementation(() => resolve());
    await userEvent.click(canvas.getByRole("tab", { name: "Drafts" }));
    await called;
  },
};

export const WrapsToTheFirstTab: Story = {`,
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: ["apps/storybook/src/Tabs.stories.tsx"], projects: ["stories (chromium)"], timeoutMs: 1_200_000 },
          expect: {
            pass: [{ file: "apps/storybook/src/Tabs.stories.tsx", test: "Awaits The Callback" }],
            slowerThanMs: 30_000,
          },
        },
      ],
    },
    {
      name: "the configurator is not the first story",
      why: "Every component page must open with its configurator before examples.",
      edits: [{ file: buttonStories, replace: "export const Configurator: Story = configuratorOf(meta);\n\nexport const Default: Story = {};", with: "export const Default: Story = {};\n\nexport const Configurator: Story = configuratorOf(meta);" }],
      steps: [{ run: { tool: "vitest", files: [coverageFile] }, expect: { fail: [{ file: coverageFile, test: "every story file of a component opens" }] } }],
    },
    {
      name: "select controls lose their options",
      why: "Every closed union control must offer exactly the values its type closes over.",
      edits: [
        {
          file: "scripts/story-controls.ts",
          replace: "    required: prop.required,\n    ...storyControlOf(prop),\n",
          with: "    required: prop.required,\n    control: storyControlOf(prop).control,\n",
        },
      ],
      steps: [{ run: { tool: "vitest", files: [controlsFile] }, expect: { fail: [{ file: controlsFile, test: "the configurator is served a spec of every public prop of every component the library exports" }] } }],
    },
    {
      name: "every configurator change resets the story",
      why: "Editing one control must update its own arg, not reset every control.",
      edits: [{ file: "apps/storybook/configurator-story.tsx", replace: ".emit(UPDATE_STORY_ARGS, { storyId: context.id, updatedArgs: { [name]: value } })", with: ".emit(RESET_STORY_ARGS, { storyId: context.id })" }],
      steps: [
        {
          run: {
            tool: "e2e",
            files: [interfaceE2eFile],
            config: "e2e.storybook.config.ts",
            target: "chromium",
            grep: "a control changed in the configurator",
            timeoutMs: 600_000,
          },
          expect: { fail: [{ file: interfaceE2eFile, test: "on a component's docs page, which shows its configurator and no other story, a control changed in the configurator changes its preview and its code" }] },
        },
      ],
    },
  ],
});
