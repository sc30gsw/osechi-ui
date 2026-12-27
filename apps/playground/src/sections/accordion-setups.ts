type AccordionItemSetup = { value: string; label: string; disabled: boolean };

export type AccordionSetup = {
  multiple: boolean;
  disableCollapse: boolean;
  loop: boolean;
  items: readonly AccordionItemSetup[];
};

export const accordionSection = "Accordion";

export const accordionTestIds = {
  modelled: "accordion-modelled",
  kept: "accordion-kept",
  styled: "accordion-styled",
  bare: "accordion-bare",
  still: "accordion-still",
};

export const accordionValues = {
  href: "#accordion",
  duration: 400,
  chevronSize: 32,
  chevronIconSize: 24,
} as const;

export const accordionNames = {
  link: "Accordion",
  modelled: "Modelled accordion",
  kept: "Kept accordion",
  styled: "Styled accordion",
  bare: "Accordion with no look and no chevrons",
  still: "Accordion with large, still chevrons",
  edit: "Edit address",
  edited: "Address edits",
  started: "Panel changes started",
  ended: "Panel changes ended",
  opened: "Open items",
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

export const keptAccordion: AccordionSetup = {
  multiple: false,
  disableCollapse: true,
  loop: true,
  items: [
    { value: "postage", label: "Postage", disabled: false },
    { value: "exchange", label: "Exchange", disabled: false },
    { value: "cover", label: "Cover", disabled: true },
  ],
};

export const styledItems = [
  { value: "sizes", label: "Sizes", panel: "Every size from XS to XXL." },
  { value: "colours", label: "Colours", panel: "Six colours, each dyed by hand." },
  { value: "care", label: "Care", panel: "Wash cold and dry flat." },
] as const;

export const bareItems = [
  { value: "gift", label: "Gift wrap", panel: "Paper made from old boxes." },
  { value: "card", label: "Card", panel: "A card with your own words." },
] as const;

export const stillItems = {
  address: { value: "address", label: "Address", panel: "Where the box goes." },
  payment: { value: "payment", label: "Payment", panel: "By card or by transfer.", icon: "2" },
} as const;

export const accordionPanelOf = (label: string) => `${label} panel`;
