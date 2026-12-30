const drawing = (body: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="480" height="320">${body}</svg>`)}`;

const house = (sky: string, sun: string) =>
  drawing(
    `<rect width="480" height="320" fill="${sky}"/><circle cx="390" cy="70" r="34" fill="${sun}"/><path d="M0 230 120 90 230 210 310 130 480 260V320H0Z" fill="#5c7cfa"/><path d="M0 250Q240 200 480 250V320H0Z" fill="#69db7c"/><path d="M160 200 230 150 300 200Z" fill="#862e9c"/><path d="M175 200h110v70H175z" fill="#fff4e6"/><path d="M215 225h30v45h-30z" fill="#862e9c"/>`,
  );

export const cropperPhotos = {
  day: house("#c5f6fa", "#ffd8a8"),
  night: house("#1c2d5a", "#f1f3f5"),
} as const;

export const brokenPhoto = "data:image/png;base64,broken";

export const failedEarly = "cropper-failed-early";

export const cropperSectionId = "photo-cropper";

export const cropperNames = {
  photo: "Your photo",
  avatar: "Your avatar",
  scan: "Your scan",
  crop: "The crop",
} as const;

export const cropperToggles = [
  "Resize the window",
  "Cut a circle",
  "Show the grid",
  "Square it",
  "Take the controls away",
  "Refuse every change",
  "Turn it off",
  "Show the night photo",
] as const;
