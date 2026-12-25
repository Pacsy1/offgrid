(() => {
  const finish = () => {
    globalThis.__offgridPreviewComposition?.resolve();
    delete globalThis.__offgridPreviewComposition;
  };
  document.addEventListener(
    "compositionstart",
    () => {
      finish();
      globalThis.__offgridPreviewComposition = Promise.withResolvers();
    },
    true,
  );
  document.addEventListener("compositionend", finish, true);
  document.addEventListener("blur", finish, true);
})();
