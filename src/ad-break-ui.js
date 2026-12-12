// Shared by the game's debrief and the isolated, development-only visual test.
export function createAdBreakUi(root, { waiting, playing, clearControls = () => {} }) {
  let buttons = [], dialog, notice;
  return {
    setBusy(value) {
      if (value) {
        clearControls(); dialog = root.querySelector('.dialog');
        buttons = [...root.querySelectorAll('button')].map(button => ({ button, disabled: button.disabled }));
        dialog?.setAttribute('aria-busy', 'true');
        for (const { button } of buttons) button.disabled = true;
        notice = root.ownerDocument.createElement('p'); notice.className = 'ad-break-notice'; notice.setAttribute('role', 'status');
        notice.textContent = waiting; dialog?.append(notice);
      } else {
        dialog?.removeAttribute('aria-busy'); notice?.remove();
        for (const { button, disabled } of buttons) if (button.isConnected) button.disabled = disabled;
        buttons = []; notice = null;
      }
    },
    onStarted() { if (notice) notice.textContent = playing; },
  };
}
