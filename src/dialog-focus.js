// Keep keyboard navigation in the visible modal without capturing browser shortcuts.
export const dismissesMenuOverlay = (screen, hasDialog) => screen === 'menu' && Boolean(hasDialog);

export function modalTabTarget(items, active, backwards = false) {
  if (!items.length) return null;
  const index = items.indexOf(active);
  if (index < 0) return backwards ? items.at(-1) : items[0];
  if (backwards && index === 0) return items.at(-1);
  if (!backwards && index === items.length - 1) return items[0];
  return null;
}

export function trapDialogFocus(dialog, isRemapping = () => false) {
  dialog.addEventListener('keydown', event => {
    if (event.key !== 'Tab' || event.ctrlKey || event.metaKey || event.altKey || isRemapping()) return;
    const items = [...dialog.querySelectorAll('button,a[href],input,select,textarea,summary,[tabindex]')]
      .filter(node => !node.disabled && node.tabIndex >= 0 && node.getClientRects().length);
    const target = modalTabTarget(items, dialog.ownerDocument.activeElement, event.shiftKey);
    if (target || !items.length) {
      event.preventDefault();
      (target || dialog).focus();
    }
  });
}
