import { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { supabase, money, today } from '../lib/supabase'

const shift = (month, n) => { const [y, m] = month.split('-').map(Number); return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 10) }

export default function Budgets() {
  const [month, setMonth] = useState(today().slice(0, 7))
  const [data, setData] = useState(null)
  const load = useCallback(async () => {
    if (!month) return
    const [c, b, t] = await Promise.all([
      supabase.from('categories').select('*').eq('type', 'expense').order('name'),
      supabase.from('budgets').select('*').in('month', [shift(month, -1), shift(month, 0)]),
      supabase.from('transactions').select('category_id, amount, date').eq('type', 'expense').gte('date', shift(month, -1)).lt('date', shift(month, 1)),
    ])
    const error = c.error || b.error || t.error
    if (error) return toast.error(error.message)
    setData({ month, cats: c.data, budgets: b.data, tx: t.data })
  }, [month])
  useEffect(() => { load() }, [load])

  async function save(e) {
    e.preventDefault()
    const form = e.target, { category_id, amount } = Object.fromEntries(new FormData(form))
    const { error } = await supabase.from('budgets').upsert({ category_id, amount, month: shift(month, 0) }, { onConflict: 'user_id,category_id,month' })
    if (error) return toast.error(error.message)
    toast.success('Budget saved'); form.reset(); load()
  }
  async function remove(id) {
    if (!confirm('Delete this budget?')) return
    const { error } = await supabase.from('budgets').delete().eq('id', id)
    if (error) return toast.error(error.message)
    load()
  }
  const ready = data?.month === month
  const spent = (id, start) => ready ? data.tx.filter(t => t.category_id === id && t.date.slice(0, 7) === start.slice(0, 7)).reduce((s, t) => s + Math.round(t.amount * 100), 0) / 100 : 0
  const current = ready ? data.budgets.filter(b => b.month === shift(month, 0)) : []
  return (
    <div className="grid gap-4">
      <header className="flex flex-wrap justify-between gap-2"><h1 className="text-2xl font-bold">Budgets</h1><input type="month" className="field !w-auto" value={month} onChange={e => setMonth(e.target.value)} /></header>
      <form onSubmit={save} className="card grid gap-3 sm:grid-cols-3">
        <select className="field" name="category_id" required><option value="">Category</option>{data?.cats.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        <input className="field" name="amount" type="number" min="0.01" step="0.01" placeholder="Monthly limit" required />
        <button className="btn">Set budget</button>
      </form>
      {!ready ? <p>Loading…</p> : !current.length ? <p className="card">No budgets for this month. Set one above.</p> : current.map(b => {
        const used = spent(b.category_id, b.month), pct = used / b.amount * 100
        const last = data.budgets.find(x => x.category_id === b.category_id && x.month !== b.month)
        return (
          <section className="card grid gap-2" key={b.id}>
            <div className="flex justify-between gap-2"><b>{data.cats.find(c => c.id === b.category_id)?.name}</b><button onClick={() => remove(b.id)}>Delete</button></div>
            <p>{money(used)} of {money(b.amount)}. {used > b.amount ? `Over by ${money(used - b.amount)}` : `${money(b.amount - used)} left`}</p>
            <progress className="w-full" max="100" value={Math.min(pct, 100)} />
            {pct >= 80 && <p className={pct > 100 ? 'text-red-600' : 'text-amber-600'}>{pct > 100 ? 'Budget exceeded' : pct === 100 ? 'Budget fully used' : 'Close to your limit'}</p>}
            <p className="text-sm text-slate-500">Last month: {money(spent(b.category_id, shift(month, -1)))} spent, {last ? `budget ${money(last.amount)}` : 'no budget'}</p>
          </section>)
      })}
    </div>
  )
}
