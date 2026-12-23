// store.tsx — RowRunner app state: routing, cart, and the live order engine.
//
// Ported from the design prototype's app root. Kept as a single context so the
// screen components read a small `useStore()` surface instead of prop-drilling.
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { FEES, RESTAURANT, VENUE, seatForZone, zoneById } from '../data/menu'
import { submitOrder, fetchOrderStatus } from '../lib/orders'
import { hasSupabase } from '../lib/supabase'
import type {
  CartLine,
  DemoSpeed,
  MenuItem,
  Screen,
  Seat,
  Totals,
  Zone,
} from '../types'

/** How long (seconds) the simulated delivery takes, by pace. */
const SPEEDS: Record<DemoSpeed, number> = { Chill: 26, Normal: 15, Fast: 7 }

/**
 * Behavior toggles. In the design tool these were a live "Tweaks" panel; in
 * production they're configuration. `demoSpeed` drives the simulated order
 * engine and would be replaced by real Supabase Realtime status events.
 */
const CONFIG = {
  confetti: true,
  demoSpeed: 'Normal' as DemoSpeed,
}

/** Input to {@link Store.addToCart} — a configured item before it gets a uid. */
export interface NewLine {
  item: MenuItem
  qty: number
  vendor: string
  etaMin: number
  option: string | null
  addons: string[]
  lineTotal: number
}

/** A stand involved in the order: its slowest item ETA and how many items it owns. */
export interface Stand {
  vendor: string
  etaMin: number
  items: number
}

export interface Store {
  // routing
  screen: Screen
  currentItem: MenuItem | null
  nav: (s: Screen) => void
  back: () => void
  openItem: (item: MenuItem) => void
  // where to deliver — picked on the venue map
  zone: Zone | null
  /** the delivery destination (null until a zone is picked / a seat is typed) */
  seat: Seat | null
  setZone: (id: string) => void
  /** numbered venues: the section/row/seat from the guest's ticket */
  setSeat: (seat: Seat) => void
  // cart
  cart: CartLine[]
  addToCart: (line: NewLine) => void
  quickAdd: (item: MenuItem) => void
  setQty: (uid: number, qty: number) => void
  removeLine: (uid: number) => void
  totals: () => Totals
  /** the order grouped by stand, fastest-first */
  stands: () => Stand[]
  // customer identity
  customerName: string
  setCustomerName: (n: string) => void
  /** special instructions / dietary notes for the runner (free text) */
  orderNotes: string
  setOrderNotes: (n: string) => void
  // order lifecycle
  orderNo: number
  orderStage: number
  etaSec: number
  /** 6-digit code the guest shows the runner to confirm delivery */
  orderCode: string | null
  /** name of the runner delivering, once they've claimed it */
  runnerName: string | null
  placeOrder: (paymentRef?: string) => void
  reset: () => void
  exit: () => void
  // chrome
  tweaks: typeof CONFIG
  toast: (msg: string) => void
  toastMsg: string | null
}

/** localStorage key for resuming an in-flight order's tracker + handoff code. */
const ACTIVE_KEY = 'rr.fan.activeOrder'

const StoreContext = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [screen, setScreen] = useState<Screen>('landing')
  const [zoneId, setZoneId] = useState<string | null>(null)
  const zone = zoneById(zoneId)
  const [typedSeat, setTypedSeat] = useState<Seat | null>(null)
  const seat = VENUE.seating === 'zones' ? (zone ? seatForZone(zone) : null) : typedSeat
  const [cart, setCart] = useState<CartLine[]>([])
  const [currentItem, setCurrentItem] = useState<MenuItem | null>(null)
  const [orderNo, setOrderNo] = useState(4821)
  const [orderId, setOrderId] = useState<string | null>(null)
  const [orderCode, setOrderCode] = useState<string | null>(null)
  const [runnerName, setRunnerName] = useState<string | null>(null)
  const [customerName, setCustomerName] = useState('')
  const [orderNotes, setOrderNotes] = useState('')
  const [stage, setStage] = useState(0)
  const [eta, setEta] = useState(0)
  const [active, setActive] = useState(false)
  const [toastMsg, setToastMsg] = useState<string | null>(null)

  const hist = useRef<Screen[]>([])
  const screenRef = useRef(screen)
  screenRef.current = screen
  const startRef = useRef(0)
  const etaStartRef = useRef(480) // initial ETA (s), derived from the order's stands
  const toastT = useRef<ReturnType<typeof setTimeout> | null>(null)

  // ── nav ──
  const go = (s: Screen) => {
    hist.current.push(screenRef.current)
    setScreen(s)
  }
  const back = () => setScreen(hist.current.length ? hist.current.pop()! : 'menu')
  const openItem = (item: MenuItem) => {
    setCurrentItem(item)
    go('item')
  }
  const toast = (msg: string) => {
    setToastMsg(msg)
    if (toastT.current) clearTimeout(toastT.current)
    toastT.current = setTimeout(() => setToastMsg(null), 1900)
  }

  // ── live order engine ──
  // With Supabase, the order's progress is driven entirely by the RUNNER:
  // claim → "picked up", deliver → "delivered". We poll the order's real status
  // and reflect it; nothing advances on its own. The displayed ETA is a fixed
  // estimate set at checkout (there's no real ETA until a runner is moving).
  // Without Supabase (edge/standalone demo) we fall back to a simulated engine.
  useEffect(() => {
    if (!active) return

    if (hasSupabase && orderId) {
      let alive = true
      const poll = async () => {
        const st = await fetchOrderStatus(orderId)
        if (!alive || !st) return
        if (st.orderNo) setOrderNo(st.orderNo)
        setRunnerName(st.runnerName)
        setStage(st.stage)
        if (st.stage >= 4) {
          alive = false
          setActive(false)
          setEta(0)
          try {
            localStorage.removeItem(ACTIVE_KEY)
          } catch {
            /* ignore */
          }
          if (screenRef.current === 'track' || screenRef.current === 'confirm') {
            setTimeout(() => go('done'), 1100)
          }
        }
      }
      poll()
      const id = setInterval(poll, 3000)
      return () => {
        alive = false
        clearInterval(id)
      }
    }

    // fallback: local simulated progression (no backend)
    const dur = SPEEDS[CONFIG.demoSpeed]
    const id = setInterval(() => {
      const p = Math.min(1, (Date.now() - startRef.current) / 1000 / dur)
      setEta(Math.round(etaStartRef.current * (1 - p)))
      setStage(Math.min(4, 1 + Math.floor(p * 3 + 1e-9)))
      if (p >= 1) {
        clearInterval(id)
        setActive(false)
        setStage(4)
        setEta(0)
        if (screenRef.current === 'track' || screenRef.current === 'confirm') {
          setTimeout(() => go('done'), 1100)
        }
      }
    }, 250)
    return () => clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, orderId])

  // ── resume an in-flight order after a refresh ──
  // Reattaches the tracker + handoff code so the guest doesn't lose them if the
  // page reloads while waiting. The poll above takes over from here.
  useEffect(() => {
    let saved: { id?: string; code?: string; customerName?: string } | null = null
    try {
      saved = JSON.parse(localStorage.getItem(ACTIVE_KEY) || 'null')
    } catch {
      saved = null
    }
    if (!saved?.id) return
    setOrderId(saved.id)
    setOrderCode(saved.code ?? null)
    if (saved.customerName) setCustomerName(saved.customerName)
    setStage(1)
    setEta(etaStartRef.current)
    setActive(true)
    setScreen('track')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // ── cart ──
  const addToCart = (line: NewLine) =>
    setCart((c) => {
      // same item + same vendor + same config merges into one line
      const sig =
        line.item.id + '|' + line.vendor + '|' + (line.option || '') + '|' + line.addons.join(',')
      const i = c.findIndex((l) => l.sig === sig)
      if (i >= 0) {
        const n = [...c]
        const unit = n[i].lineTotal / n[i].qty
        const q = n[i].qty + line.qty
        n[i] = { ...n[i], qty: q, lineTotal: unit * q }
        return n
      }
      return [...c, { ...line, uid: Date.now() + Math.random(), sig }]
    })

  const quickAdd = (item: MenuItem) => {
    const d = item.options ? item.options.choices[0].d : 0
    addToCart({
      item,
      qty: 1,
      vendor: RESTAURANT.name,
      etaMin: item.etaMin,
      option: item.options ? item.options.choices[0].name : null,
      addons: [],
      lineTotal: item.price + d,
    })
  }

  const setQty = (uid: number, q: number) =>
    setCart((c) =>
      c.map((l) =>
        l.uid === uid ? { ...l, qty: q, lineTotal: (l.lineTotal / l.qty) * q } : l,
      ),
    )

  const removeLine = (uid: number) =>
    setCart((c) => c.filter((l) => l.uid !== uid))

  const totals = (): Totals => {
    const subtotal = cart.reduce((s, l) => s + l.lineTotal, 0)
    const service = subtotal * FEES.serviceRate
    const delivery = subtotal > 0 ? FEES.delivery : 0
    const tax = subtotal * FEES.taxRate
    return { subtotal, service, delivery, tax, total: subtotal + service + delivery + tax }
  }

  // Group the order by stand; each stand's ETA is its slowest item.
  const stands = (): Stand[] => {
    const map = new Map<string, Stand>()
    for (const l of cart) {
      const cur = map.get(l.vendor)
      if (cur) {
        cur.etaMin = Math.max(cur.etaMin, l.etaMin)
        cur.items += l.qty
      } else {
        map.set(l.vendor, { vendor: l.vendor, etaMin: l.etaMin, items: l.qty })
      }
    }
    return [...map.values()].sort((a, b) => a.etaMin - b.etaMin)
  }

  const placeOrder = (paymentRef?: string) => {
    const name = customerName.trim()
    if (!name) {
      toast('Add your name so the runner knows who to find')
      return
    }
    if (!seat) {
      toast('Tell us where you are first')
      go('zone')
      return
    }

    // The order is delivered when the slowest stand arrives.
    const slowest = cart.reduce((m, l) => Math.max(m, l.etaMin), 0)
    etaStartRef.current = Math.max(60, slowest * 60)
    startRef.current = Date.now()
    setStage(1)
    setEta(etaStartRef.current)
    setActive(true)
    setRunnerName(null)

    // Generate the id client-side so we can poll this order's status as an
    // anonymous fan (we can't read it back from the table under hardened RLS).
    const id =
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : 'ord_' + Date.now() + Math.random().toString(36).slice(2)
    // 6-digit handoff code the guest shows the runner at delivery.
    const code = String(Math.floor(100000 + Math.random() * 900000))
    setOrderId(id)
    setOrderCode(code)
    // Persist so a refresh keeps showing the tracker + code (handoff may be
    // minutes later). Cleared on reset/exit.
    try {
      localStorage.setItem(ACTIVE_KEY, JSON.stringify({ id, code, customerName: name }))
    } catch {
      /* ignore */
    }

    // Send the order to the shared backend so the runner app picks it up.
    // One kitchen for this event, so the runner always picks up there.
    submitOrder({
      id,
      venueId: import.meta.env.VITE_VENUE_ID || 'al-awwal-park',
      eventId: import.meta.env.VITE_EVENT_ID || 'spl-2027-r19-nassr-riyadh',
      customerName: name,
      code,
      notes: orderNotes.trim(),
      paymentRef,
      seat,
      stand: { name: RESTAURANT.name, loc: RESTAURANT.loc },
      lines: cart.map((l) => ({
        name: l.item.name,
        qty: l.qty,
        option: l.option,
        addons: l.addons,
      })),
    }).catch(() => toast('Saved locally — runner sync offline'))

    go('confirm')
  }

  const clearActive = () => {
    setOrderId(null)
    setOrderCode(null)
    setRunnerName(null)
    try {
      localStorage.removeItem(ACTIVE_KEY)
    } catch {
      /* ignore */
    }
  }

  // "Order again" — clear the order, go back to browsing.
  const reset = () => {
    setCart([])
    setStage(0)
    setEta(0)
    setActive(false)
    setOrderNotes('')
    clearActive()
    hist.current = []
    setScreen('menu')
  }

  // "Exit" — leave the ordering flow entirely, back to the home screen.
  const exit = () => {
    setCart([])
    setStage(0)
    setEta(0)
    setActive(false)
    setOrderNotes('')
    setZoneId(null)
    setTypedSeat(null)
    clearActive()
    hist.current = []
    setScreen('landing')
  }

  const value: Store = {
    screen,
    currentItem,
    nav: go,
    back,
    openItem,
    zone,
    seat,
    setZone: setZoneId,
    setSeat: setTypedSeat,
    cart,
    addToCart,
    quickAdd,
    setQty,
    removeLine,
    totals,
    stands,
    customerName,
    setCustomerName,
    orderNotes,
    setOrderNotes,
    orderNo,
    orderStage: stage,
    etaSec: eta,
    orderCode,
    runnerName,
    placeOrder,
    reset,
    exit,
    tweaks: CONFIG,
    toast,
    toastMsg,
  }

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore(): Store {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore must be used within <StoreProvider>')
  return ctx
}
