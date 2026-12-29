(function () {
  const boot = document.getElementById("bootScreen");
  if (!boot) return;

  // Keep one pass of the progress bar. Count time already spent loading the page.
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || location.hash.startsWith("#project/")) {
    boot.remove();
    return;
  }
  setTimeout(() => {
    boot.classList.add("boot-hide");
    setTimeout(() => boot.remove(), 250);
  }, Math.max(0, 1000 - performance.now()));
})();
