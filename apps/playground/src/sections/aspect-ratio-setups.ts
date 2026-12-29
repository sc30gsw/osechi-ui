export const aspectRatioSectionId = "aspect-ratio-sizes";

export const aspectRatioImageName = "Hills under a yellow sun";

export const aspectRatioImage = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="360"><path fill="#4a90e2" d="M0 0h480v360H0z"/><circle cx="240" cy="150" r="70" fill="#f5c542"/><path fill="#3fae8c" d="M0 360V260l140-70 120 80 100-50 120 60v80z"/></svg>',
)}`;

export const aspectRatioToggles = ["Ratio 16 / 9", "The image's own style", "Unstyled"] as const;
