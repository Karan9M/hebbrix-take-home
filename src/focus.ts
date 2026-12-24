// A disabled or removed save button can leave keyboard focus on the document.
// Only offer focus to the replacement if the user hasn't moved elsewhere.
export function focusIfLost(node: HTMLElement | null) {
  if (node && document.activeElement === document.body) node.focus()
}
