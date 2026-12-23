import { useMemo, useRef, useState } from 'react'
import { useEscape } from '../lib/useEscape'

const MAX = 8

// Type-to-search Sort No. box for Customer Visit Entry. Suggestions appear as you type
// (matched on Sort No., Dev No., story, composition and supplier). Click a suggestion to pick it,
// or press Enter: an exact Sort No. is picked straight away, otherwise the highlighted suggestion.
// Arrow keys move the highlight; Esc closes the list.
export default function FabricCombobox({ fabrics, onSelect, autoFocus }) {
  const [text, setText] = useState('')
  const [open, setOpen] = useState(false)
  const [hi, setHi] = useState(-1)
  const [miss, setMiss] = useState('')
  const listRef = useRef(null)

  const q = text.trim().toUpperCase()
  const matches = useMemo(() => {
    if (!q) return []
    const rank = (f) => {
      const code = (f.code || '').toUpperCase()
      if (code === q) return 0
      if (code.startsWith(q)) return 1
      if (code.includes(q)) return 2
      if ((f.development_no || '').toUpperCase().includes(q)) return 3
      if (q.length < 2) return 9 // one letter: match codes only, not every supplier/story containing it
      const rest = [f.story, f.composition, f.supplier].filter(Boolean).join(' ').toUpperCase()
      return rest.includes(q) ? 4 : 9
    }
    return (fabrics || [])
      .map((f) => [rank(f), f])
      .filter(([r]) => r < 9)
      .sort((a, b) => a[0] - b[0] || a[1].code.localeCompare(b[1].code))
      .slice(0, MAX)
      .map(([, f]) => f)
  }, [fabrics, q])

  useEscape(open && Boolean(q), () => setOpen(false))

  function pick(f) {
    setText('')
    setOpen(false)
    setMiss('')
    onSelect(f.code)
  }

  function onKeyDown(e) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!matches.length) return
      e.preventDefault()
      setOpen(true)
      const step = e.key === 'ArrowDown' ? 1 : -1
      const next = (hi + step + matches.length) % matches.length
      setHi(next)
      listRef.current?.children[next]?.scrollIntoView({ block: 'nearest' })
    } else if (e.key === 'Enter') {
      e.preventDefault() // never submit the visit form from this box
      if (!q) return
      const exact = (fabrics || []).find((f) => (f.code || '').toUpperCase() === q)
      if (exact) return pick(exact)
      if (open && hi >= 0 && matches[hi]) return pick(matches[hi])
      if (matches.length === 1) return pick(matches[0])
      setMiss(matches.length ? 'More than one item matches — pick one from the list' : `No active item with Sort No. "${q}"`)
      setOpen(true)
    }
  }

  return (
    <div className="combo">
      <input
        value={text}
        autoFocus={autoFocus}
        placeholder="Type Sort No., Dev No. or story…"
        role="combobox"
        aria-expanded={open && Boolean(q)}
        aria-autocomplete="list"
        onChange={(e) => {
          setText(e.target.value)
          setOpen(true)
          setMiss('')
          setHi(-1)
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
      />
      {open && q ? (
        <ul className="combo-list" role="listbox" ref={listRef}>
          {matches.length ? (
            matches.map((f, i) => (
              <li
                key={f.id}
                role="option"
                aria-selected={i === hi}
                className={i === hi ? 'hi' : ''}
                onMouseDown={(e) => {
                  e.preventDefault()
                  pick(f)
                }}
                onMouseEnter={() => setHi(i)}
              >
                <b>{f.code}</b>
                {f.development_no ? <span className="combo-dev">{f.development_no}</span> : null}
                <span className="combo-meta">{[f.story, f.fabric_category, f.fabric_type, f.supplier].filter(Boolean).join(' · ')}</span>
              </li>
            ))
          ) : (
            <li className="combo-none">No active item matches "{text.trim()}"</li>
          )}
        </ul>
      ) : null}
      {miss ? <div className="hint bad-text" style={{ marginTop: 2 }}>{miss}</div> : null}
    </div>
  )
}
