// Window buttons for the title bar. The main process sends the window state (maximised, focused) on every change.
const bridge = window.mootedTitlebar;
for (const id of ['minimize', 'maximize', 'close']) {
  document.getElementById(id).addEventListener('click', () => bridge?.control(id));
}
bridge?.onState(state => {
  document.body.classList.toggle('maximized', Boolean(state.maximized));
  document.body.classList.toggle('blurred', !state.focused);
  const button = document.getElementById('maximize');
  const label = state.maximized ? 'Restore' : 'Maximise';
  button.title = label;
  button.setAttribute('aria-label', label);
});
