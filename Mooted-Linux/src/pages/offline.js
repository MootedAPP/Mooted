const params = new URLSearchParams(location.search);
if (params.get('error')) document.getElementById('detail').textContent = 'Check your internet connection. (' + params.get('error') + ')';
document.getElementById('retry').addEventListener('click', () => { retrying = false; retry(); });
// One retry at a time: after asking, wait for the load (which replaces this page) instead of retrying every second,
// which would cancel a slow load over and over.
let seconds = 15, retrying = false, timer = null;
const retry = () => {
  if (retrying) return;
  retrying = true;
  clearInterval(timer);
  document.getElementById('countdown').textContent = 'Connecting…';
  window.mootedLocal.retry();
  // If the load fails again this page is shown afresh; if it hangs, count down again.
  setTimeout(() => { retrying = false; seconds = 15; timer = setInterval(tick, 1000); }, 20000);
};
const tick = () => {
  if (!navigator.onLine) { document.getElementById('countdown').textContent = 'You are offline.'; return; }
  document.getElementById('countdown').textContent = 'Retrying in ' + seconds + 's';
  if (--seconds < 0) retry();
};
tick();
timer = setInterval(tick, 1000);
window.addEventListener('online', retry);
