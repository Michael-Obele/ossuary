// Moves focus to a step heading when it appears, so a screen reader announces the new step.
// shortcut: a heading that stays mounted needs a {#key} block to fire again, upgrade if a step has no heading.
export function focusStep(node: HTMLElement) {
  node.setAttribute('tabindex', '-1');
  node.focus();
}
