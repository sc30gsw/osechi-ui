const prefix = "case-";
const longestName = 24;
const imageName = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const stillFile = new RegExp(`(?:^|/)\\d+-${prefix}([a-z0-9-]+)\\.png$`);

export function caseStillLabel(image: string): string {
  if (!imageName.test(image) || image.length > longestName) {
    throw new Error(
      `"${image}" cannot name the image of a case. Use at most ${longestName} small letters, digits and single hyphens, such as "press-an-option".`,
    );
  }
  return `${prefix}${image}`;
}

export function caseImageOf(path: string): string | undefined {
  return stillFile.exec(path)?.[1];
}

/** The file beside a still that says which part of the picture the case shows. */
export function shownPartPath(still: string): string {
  return `${still}.json`;
}
