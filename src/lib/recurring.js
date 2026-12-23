import { supabase, today } from './supabase'

const iso = d => d.toISOString().slice(0, 10)
function nth(start, freq, n) {
  const [y, m, d] = start.split('-').map(Number)
  if (freq !== 'monthly') return iso(new Date(Date.UTC(y, m - 1, d + n * (freq === 'weekly' ? 7 : 1))))
  const last = new Date(Date.UTC(y, m + n, 0)).getUTCDate()
  return iso(new Date(Date.UTC(y, m - 1 + n, Math.min(d, last))))
}
// Dates from r.next_date up to `until`, and the first date after them
export function occurrences(r, until) {
  const dates = []
  let n = 0, date = r.start_date
  while (date < r.next_date) date = nth(r.start_date, r.frequency, ++n)
  while (date <= until && (!r.end_date || date <= r.end_date)) { dates.push(date); date = nth(r.start_date, r.frequency, ++n) }
  return { dates, next: date }
}
export async function sync() {
  const { data, error } = await supabase.from('recurring_transactions').select('*').lte('next_date', today())
  if (error) throw error
  for (const r of data) {
    const { dates, next } = occurrences(r, today())
    if (!dates.length) continue
    const rows = dates.map(date => ({ date, recurring_id: r.id, category_id: r.category_id, type: r.type, amount: r.amount, note: r.note }))
    const added = await supabase.from('transactions').upsert(rows, { onConflict: 'recurring_id,date', ignoreDuplicates: true })
    if (added.error) throw added.error
    const moved = await supabase.from('recurring_transactions').update({ next_date: next }).eq('id', r.id)
    if (moved.error) throw moved.error
  }
}
