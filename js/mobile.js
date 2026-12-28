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
