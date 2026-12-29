// Offline page: the Content Security Policy allows no inline handlers, so the retry button is wired here.
document.getElementById('retry').addEventListener('click',()=>location.reload());
