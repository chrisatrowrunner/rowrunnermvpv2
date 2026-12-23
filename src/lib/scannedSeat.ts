// scannedSeat.ts — the seat carried by the QR code the guest scanned.
//
// Each seat's QR code links to the app with its own location, e.g.
//   https://rowrunner.netlify.app/?section=G12&row=10&seat=19
// It's only a suggestion: the guest confirms or changes it (SeatEntry.tsx).
import { DEMO_SEAT } from '../data/menu'
import type { Seat } from '../types'

/** Tickets use short codes like "G12" / "10" — keep letters and digits only. */
export const cleanSeatPart = (v: string) => v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5)

/** The QR seat; a link without one gets the event's demo seat (null = ask). */
export function scannedSeat(): Seat | null {
  const q = new URLSearchParams(window.location.search)
  const get = (k: string) => cleanSeatPart(q.get(k) ?? '')
  const seat = { section: get('section'), row: get('row'), seat: get('seat') }
  if (seat.section && seat.row && seat.seat) return seat
  // a partly filled link is a bad code: ask rather than guess
  if (seat.section || seat.row || seat.seat) return null
  return DEMO_SEAT
}
