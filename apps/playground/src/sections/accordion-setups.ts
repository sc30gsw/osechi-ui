type AccordionItemSetup = { value: string; label: string; disabled: boolean };

export type AccordionSetup = {
  multiple: boolean;
  disableCollapse: boolean;
  loop: boolean;
  items: readonly AccordionItemSetup[];
};

export const modelledAccordion: AccordionSetup = {
  multiple: false,
  disableCollapse: false,
  loop: true,
  items: [
    { value: "shipping", label: "Shipping", disabled: false },
    { value: "returns", label: "Returns", disabled: false },
    { value: "warranty", label: "Warranty", disabled: true },
  ],
};
