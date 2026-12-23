export const inputElementTestId = "input-elements";

export const inputElementNames = {
  button: "Favourite tea",
  textarea: "Delivery notes",
  select: "Parcel size",
  lock: "Lock these three fields",
} as const;

export const inputElementValues = {
  unpicked: "Pick a tea",
  picked: "Sencha",
  notes: "Leave it by the door.",
} as const;

export const inputPartPropsTestId = "input-part-props";

export const inputPartProps = {
  street: "Street",
  streetHint: "With the house number",
  postcode: "Postcode",
  postcodeId: "visit-postcode",
  toggle: "Give the parts props of their own",
  section: "The section of the street",
} as const;

export const parcelSizes = ["Small parcel", "Large parcel"] as const;
