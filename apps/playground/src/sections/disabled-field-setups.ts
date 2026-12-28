export const disabledFieldSectionId = "disabled-field-section";

export const disabledFieldNames = {
  seat: "Seat",
  meal: "Meal choice",
  checkIn: "Check in",
  edit: "Edit",
  remove: "Remove",
  row: "Row A",
} as const;

export const openings = (count: number) => `Row A was opened ${count} times.`;
