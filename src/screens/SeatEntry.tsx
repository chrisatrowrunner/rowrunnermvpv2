// SeatEntry.tsx — Screen 2 for numbered venues: the guest types the section,
// row and seat printed on their ticket. Venues without numbered seats use the
// tappable map (ZonePicker.tsx) instead — switch with VENUE.seating in menu.ts.
import { useState, type CSSProperties, type FormEvent } from 'react'
import { useStore } from '../store/store'
import { VENUE } from '../data/menu'
import { seatLines } from '../lib/seat'
import { Icon } from '../components/Icon'
import { AppHeader, RoundBtn, BottomDock, CTA } from '../components/ui'

/** Tickets use short codes like "G12" / "10" — keep letters and digits only. */
const clean = (v: string) => v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5)

export function SeatEntryScreen() {
  const s = useStore()
  const [section, setSection] = useState(s.seat?.section ?? '')
  const [row, setRow] = useState(s.seat?.row ?? '')
  const [seat, setSeat] = useState(s.seat?.seat ?? '')
  const ready = !!(section && row && seat)

  const submit = (e?: FormEvent) => {
    e?.preventDefault()
    if (!ready) return
    s.setSeat({ section, row, seat })
    s.nav('menu')
  }

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', background: 'var(--offwhite)' }}>
      <AppHeader>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <RoundBtn icon="back" label="Back" light onClick={() => s.nav('landing')} />
          <div>
            <h1 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>Where are you sitting?</h1>
            <div style={{ fontSize: 12.5, fontWeight: 600, color: 'rgba(255,255,255,.65)' }}>{VENUE.place}</div>
          </div>
        </div>
      </AppHeader>

      <div className="rr-scroll" style={{ flex: 1, overflow: 'auto', padding: '16px 16px 20px' }}>
        <p style={{ margin: '2px 2px 14px', fontSize: 14.5, lineHeight: 1.45, fontWeight: 600, color: 'var(--muted)' }}>
          Enter the section, row and seat printed on your ticket and your runner will bring your order to you.
        </p>

        {/* the form holds only the fields, so header buttons can't submit it */}
        <form onSubmit={submit} style={{ background: '#fff', borderRadius: 20, padding: 18, boxShadow: 'var(--shadow-card)' }}>
          <Field label="Section" value={section} onChange={setSection} placeholder="G12" />
          <div style={{ display: 'flex', gap: 12, marginTop: 14 }}>
            <Field label="Row" value={row} onChange={setRow} placeholder="10" />
            <Field label="Seat" value={seat} onChange={setSeat} placeholder="19" />
          </div>
          {/* lets the keyboard's Enter/Go key submit */}
          <button type="submit" hidden aria-hidden tabIndex={-1} />
        </form>

        {ready && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 16, background: '#fff', borderRadius: 16, padding: '14px 16px', boxShadow: 'var(--shadow-card)' }}>
            <span style={{ color: 'var(--ice-deep)', display: 'flex' }}>
              <Icon name="pin" size={22} />
            </span>
            <div>
              <div style={{ fontSize: 11.5, fontWeight: 800, letterSpacing: 0.6, textTransform: 'uppercase', color: 'var(--faint)' }}>
                Delivering to
              </div>
              <div style={{ fontSize: 15.5, fontWeight: 800, color: 'var(--navy)', marginTop: 2 }}>
                {seatLines({ section, row, seat }).text}
              </div>
            </div>
          </div>
        )}
      </div>

      <BottomDock>
        <CTA label={ready ? 'See the menu' : 'Enter your seat'} icon={ready ? 'arrowR' : undefined} disabled={!ready} onClick={() => submit()} />
      </BottomDock>
    </div>
  )
}

function Field({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <label style={{ flex: 1, minWidth: 0, display: 'block' }}>
      <span style={{ fontSize: 13, fontWeight: 800, color: 'var(--navy)' }}>{label}</span>
      <input
        value={value}
        onChange={(e) => onChange(clean(e.target.value))}
        placeholder={`e.g. ${placeholder}`}
        autoComplete="off"
        autoCapitalize="characters"
        enterKeyHint="next"
        style={input}
      />
    </label>
  )
}

const input: CSSProperties = {
  width: '100%',
  height: 54,
  marginTop: 6,
  borderRadius: 14,
  border: '1.5px solid var(--line)',
  background: 'var(--offwhite)',
  padding: '0 14px',
  fontSize: 18,
  fontWeight: 800,
  fontFamily: 'inherit',
  color: 'var(--navy)',
  outlineColor: 'var(--ice)',
}
