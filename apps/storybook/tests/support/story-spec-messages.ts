export const storiesLoop =
  'vp test run --project "stories*" --project "story spec" apps/storybook/src apps/storybook/tests/story-spec.test.ts';

const defaultValueFix =
  "A value the component takes only by default is not received, so give the default value as an arg in the story whose play checks it. `vp run stories-loop` runs the stories and this spec alone.";

export function unplayedValuesMessage(prop: string, story: string, values: string) {
  return `No story's play function failed when ${prop} as ${values}, received by a component mounted in its canvas, was substituted with another value, while it passed as written. Give it as each in ${story} whose play function checks what that value does, so another value fails it. ${defaultValueFix}`;
}

export function unplayedMessage(prop: string, story: string) {
  return `No story's play function failed when ${prop}, received by a component mounted in its canvas, was substituted with another value, while it passed as written. Give it in ${story} whose play function checks what it does, so another value fails it. ${defaultValueFix}`;
}
