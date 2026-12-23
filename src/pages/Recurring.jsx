import { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { supabase, money, today } from '../lib/supabase'
import { occurrences, sync } from '../lib/recurring'

export default function Recurring() {
  const [items, setItems] = useState(null), [cats, setCats] = useState([])
  const [editing, setEditing] = useState(null), [type, setType] = useState('expense'), [busy, setBusy] = useState(false)
  const load = useCallback(async () => {
    const [r, c] = await Promise.all([supabase.from('recurring_transactions').select('*, categories(name)').order('next_date'), supabase.from('categories').select('*').order('name')])
    if (r.error || c.error) return toast.error((r.error || c.error).message)
    setItems(r.data); setCats(c.data)
  }, [])
  useEffect(() => { load() }, [load])
  const reset = () => { setEditing(null); setType('expense') }
  async function save(e) {
    e.preventDefault()
    const form = e.target, v = { ...Object.fromEntries(new FormData(form)), type }
    v.end_date ||= null
    v.next_date = occurrences({ ...v, next_date: editing && editing.next_date > v.start_date ? editing.next_date : v.start_date }, '').next
    setBusy(true)
    const table = supabase.from('recurring_transactions')
    const { error } = await (editing ? table.update(v).eq('id', editing.id) : table.insert(v))
    if (error) toast.error(error.message)
    else {
      await sync().catch(x => toast.error(x.message))
      toast.success('Saved'); form.reset(); reset(); await load()
    }
    setBusy(false)
  }
  async function remove(id) {
    if (!confirm('Stop and delete this schedule? Past transactions are kept.')) return
    let { error } = await supabase.from('transactions').update({ recurring_id: null }).eq('recurring_id', id)
    if (!error) ({ error } = await supabase.from('recurring_transactions').delete().eq('id', id))
    if (error) return toast.error(error.message)
    reset(); load()
  }
  return (
    <div className="grid gap-4">
      <h1 className="text-2xl font-bold">Recurring Payments</h1>
      <form key={editing?.id ?? 'new'} onSubmit={save} className="card grid gap-3 sm:grid-cols-3">
        <select className="field" value={type} onChange={e => setType(e.target.value)}><option value="expense">Expense</option><option value="income">Income</option></select>
        <select key={type + cats.length} className="field" name="category_id" defaultValue={editing?.category_id ?? ''} required><option value="">Category</option>{cats.filter(c => c.type === type).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        <input className="field" name="amount" type="number" min="0.01" step="0.01" placeholder="Amount" defaultValue={editing?.amount} required />
        <select className="field" name="frequency" defaultValue={editing?.frequency ?? 'monthly'}><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option></select>
        <label className="text-sm">Start date<input className="field" name="start_date" type="date" defaultValue={editing?.start_date ?? today()} required /></label>
        <label className="text-sm">End date (optional)<input className="field" name="end_date" type="date" defaultValue={editing?.end_date ?? ''} /></label>
        <input className="field" name="note" maxLength={200} placeholder="Description" defaultValue={editing?.note ?? ''} />
        <button className="btn" disabled={busy}>{editing ? 'Save changes' : 'Add schedule'}</button>
        {editing && <button type="button" onClick={reset}>Cancel</button>}
      </form>
      <ul className="card divide-y">
        {!items ? <li>Loading…</li> : !items.length ? <li>No recurring payments yet.</li> : items.map(r => (
          <li key={r.id} className="flex flex-wrap items-center gap-3 py-2">
            <div className="min-w-0 flex-1"><b>{r.categories.name}</b><p className="text-sm text-slate-500">{r.frequency}, {r.end_date && r.next_date > r.end_date ? 'finished' : `next on ${r.next_date}`} {r.note}</p></div>
            <span className={r.type === 'income' ? 'text-emerald-700' : 'text-red-600'}>{money(r.amount)}</span>
            <button onClick={() => { setEditing(r); setType(r.type); scrollTo(0, 0) }}>Edit</button><button onClick={() => remove(r.id)}>Delete</button>
          </li>))}
      </ul>
    </div>
  )
}
