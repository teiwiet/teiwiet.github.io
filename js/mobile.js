// Dùng chung breakpoint với stylesheet khi xoay màn hình.
const mobileMode = window.matchMedia(document.getElementById("mobileStyles").media);

// Một số trình duyệt chỉ thu nhỏ visual viewport khi bật bàn phím.
if (window.visualViewport) {
  const viewport = window.visualViewport;
  const input = document.getElementById("terminalInput");
  const screen = document.getElementById("terminalScreen");
  function fitKeyboard() {
    if (!mobileMode.matches || viewport.scale !== 1 || document.activeElement !== input) {
      document.documentElement.style.removeProperty("--keyboard-height");
      return;
    }
    document.documentElement.style.setProperty("--keyboard-height",
      Math.max(0, window.innerHeight - viewport.height) + "px");
    screen.scrollTop = screen.scrollHeight;
  }
  viewport.addEventListener("resize", fitKeyboard);
  input.addEventListener("focus", fitKeyboard);
  input.addEventListener("blur", fitKeyboard);
}

// Mobile windows fill the whole desktop. Suspend background animation while covered.
(() => {
  const windows = Array.from(document.querySelectorAll("body > .window"));
  function updateCoverage() {
    const covered = mobileMode.matches && windows.some(win => win.style.display !== "none");
    document.body.classList.toggle("desktop-covered", covered);
  }
  const observer = new MutationObserver(updateCoverage);
  function watchWindows() {
    observer.disconnect();
    if (mobileMode.matches) {
      for (const win of windows) {
        observer.observe(win, { attributes: true, attributeFilter: ["style"] });
      }
    }
    updateCoverage();
  }
  mobileMode.addEventListener("change", watchWindows);
  watchWindows();
})();
