import { renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { AgentFields } from "#/dist/agent.jsx";
import { NativeSelect, Textarea, TextInput } from "#/dist/index.js";

test("the server draws the fields of AgentFields as it draws them without it", () => {
  const fields = () => (
    <>
      <NativeSelect id="city" label="City" data={["Tokyo", "Osaka"]} defaultValue="Osaka" />
      <TextInput id="name" label="Name" defaultValue="Ann" />
      <Textarea id="note" label="Note" defaultValue="Hello" />
    </>
  );
  const withoutKeys = (html: string) => html.replace(/ _hk=\S+?(?=[ >])/g, "");
  expect(withoutKeys(renderToString(() => <AgentFields>{fields()}</AgentFields>))).toBe(
    withoutKeys(renderToString(fields)),
  );
});
