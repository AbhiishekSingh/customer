import { useEffect, useRef } from 'react'

// One Esc key handler for the whole app. Every open layer (popup, dropdown, menu, calendar,
// suggestion list) registers itself while it is open; Esc closes only the most recently opened
// one, so Esc inside a dropdown that sits in a popup closes the dropdown first, then the popup.
const stack = []

if (typeof document !== 'undefined') {
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !stack.length) return
    e.preventDefault()
    e.stopPropagation()
    stack[stack.length - 1].current()
  })
}

export function useEscape(active, handler) {
  const ref = useRef(handler)
  ref.current = handler
  useEffect(() => {
    if (!active) return undefined
    stack.push(ref)
    return () => {
      const i = stack.lastIndexOf(ref)
      if (i >= 0) stack.splice(i, 1)
    }
  }, [active])
}
