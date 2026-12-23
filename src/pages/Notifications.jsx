import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { supabase, money, today } from '../lib/supabase'
import { fetchTx } from '../lib/data'
import { occurrences } from '../lib/recurring'
import { total } from '../lib/useMonth'

const plus = n => new Date(Date.parse(today()) + n * 864e5).toISOString().slice(0, 10)
async function build() {
  const month = today().slice(0, 7)
  const [rows, b, r, g] = await Promise.all([
    fetchTx(plus(-90), today()),
    supabase.from('budgets').select('*, categories(name)').eq('month', `${month}-01`),
    supabase.from('recurring_transactions').select('*, categories(name)').eq('type', 'expense'),
    supabase.from('savings_goals').select('*').eq('completed', false),
  ])
  const error = b.error || r.error || g.error
  if (error) throw error
  const list = [], out = rows.filter(x => x.type === 'expense')
  for (const x of b.data) {
    const spent = total(out.filter(t => t.category_id === x.category_id && t.date.startsWith(month)), 'expense')
    if (spent >= x.amount * 0.8) list.push(`${x.categories.name} budget ${spent > x.amount ? 'exceeded' : 'nearly used'}: ${money(spent)} of ${money(x.amount)}.`)
  }
  for (const x of r.data) for (const d of occurrences(x, plus(7)).dates) list.push(`${x.categories.name} payment of ${money(x.amount)} is due on ${d}.`)
  for (const x of g.data) if (x.target_date && x.target_date <= plus(30)) list.push(`Savings goal "${x.name}" ${x.target_date < today() ? 'passed its target date' : 'is due'}: ${x.target_date}.`)
  for (const x of out.filter(t => t.date >= plus(-7))) {
    const past = out.filter(t => t.category_id === x.category_id && t.date < x.date)
    if (past.length >= 3 && x.amount > 3 * total(past, 'expense') / past.length) list.push(`Unusual spending: ${money(x.amount)} on ${x.categories.name} on ${x.date}.`)
  }
  list.push(`Spent today: ${money(total(out.filter(t => t.date === today()), 'expense'))}.`)
  list.push(`This month so far: income ${money(total(rows.filter(t => t.date.startsWith(month)), 'income'))}, expenses ${money(total(out.filter(t => t.date.startsWith(month)), 'expense'))}.`)
  return list
}
export default function Notifications({ enabled }) {
  const [list, setList] = useState()
  useEffect(() => { if (enabled) build().then(setList).catch(e => toast.error(e.message)) }, [enabled])
  return (
    <div className="grid gap-4">
      <h1 className="text-2xl font-bold">Notifications</h1>
      <ul className="card divide-y">{!enabled ? <li>Notifications are turned off in Settings.</li> : !list ? <li>Loading…</li> : list.map((t, i) => <li key={i} className="py-2">{t}</li>)}</ul>
    </div>
  )
}
