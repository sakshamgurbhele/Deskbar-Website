// Before anything is drawn: the page may count on its program being there, and opens in the light of your own hour.
(() => {
  const d = new Date(), h = d.getHours() + d.getMinutes() / 60;
  document.documentElement.className = 'js ' + (h < 6.3 || h >= 20.7 ? 'late' : h < 7.5 || h >= 19.4 ? 'low' : 'noon');
})();
