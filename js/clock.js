(function () {
  const clock = document.getElementById("clock");
  let timer;
  function updateClock() {
    clearTimeout(timer);
    if (document.hidden) return;
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, "0");
    const minutes = String(now.getMinutes()).padStart(2, "0");
    clock.textContent = `${hours}:${minutes}`;
    timer = setTimeout(updateClock, 60000 - now.getTime() % 60000);
  }
  document.addEventListener("visibilitychange", updateClock);
  updateClock();
})();
