import { Tabs, type TabsTabProps } from "@osechi/core";
import { createSignal } from "solid-js";

export function Demo(props: TabsTabProps) {
  const [selected, setSelected] = createSignal<"profile" | "security">("profile");
  const values = () => ({
    profile: `${props.value}-profile`,
    security: props.value,
  });
  return (
    <Tabs
      value={values()[selected()]}
      onChange={(value) => setSelected(value === props.value ? "security" : "profile")}
    >
      <Tabs.List aria-label="Account">
        <Tabs.Tab value={values().profile}>Profile</Tabs.Tab>
        <Tabs.Tab {...props}>Security</Tabs.Tab>
      </Tabs.List>
      <Tabs.Panel value={values().profile}>Profile panel</Tabs.Panel>
      <Tabs.Panel value={props.value}>Security panel</Tabs.Panel>
    </Tabs>
  );
}
