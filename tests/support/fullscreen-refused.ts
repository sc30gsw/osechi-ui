for (const name of ["fullscreenchange", "fullscreenerror"]) {
  document.addEventListener(name, (event) => {
    if (!event.isTrusted) return;
    throw new Error(
      "This test file asks for the browser's own fullscreen beside other files in one browser, where Firefox gives it only to the page last pressed or opened. Add the file to fullscreenTests in vite.config.ts.",
    );
  });
}

export {};
