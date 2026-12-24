import { type ContextModalProps, modals, ModalsProvider, type OsechiModal } from "@osechi/modals";

const registered = {
  greeting: (props: ContextModalProps<{ name: string }>) => <p>Hello, {props.innerProps.name}.</p>,
};

declare module "@osechi/modals" {
  interface OsechiModalsOverride {
    modals: typeof registered;
  }
}

export const greet = () =>
  modals.openContextModal({ modal: "greeting", innerProps: { name: "Aya" } });

export const onlyRegisteredNames: Record<OsechiModal, true> = { greeting: true };

export const RegisteredModals = () => <ModalsProvider modals={registered} />;
