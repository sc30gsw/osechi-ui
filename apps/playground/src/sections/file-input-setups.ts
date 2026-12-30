export const fileInputSectionId = "file-fields";

export const fileNames = {
  receipt: "Receipt for the New Year dishes",
  photos: "Photos of the dishes",
  none: "Pick a photo or a PDF",
  noPhotos: "Up to three photos",
  removeReceipt: "Remove the receipt",
  send: "Send the receipt",
  reset: "Start the receipt again",
  menu: "Menu for the guests",
  lastMenu: "last-year.txt",
  leaveTheMenuOut: "Leave the new menu out of the form",
} as const;

export const menuFormId = "menu-form";

export const photoLimit = 3;

export const photoToggles = ["Photos sent", "Photos closed", "Clear button only"] as const;
