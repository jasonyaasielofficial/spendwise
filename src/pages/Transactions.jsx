import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { supabase, money, today } from '../lib/supabase'
import { useMonth } from '../lib/useMonth'

const blank = () => ({ type: 'expense', amount: '', category_id: '', date: today(), note: '' })
export default function Transactions() {
  const { month, setMonth, rows, loading, load } = useMonth()
  const [cats, setCats] = useState([]), [form, setForm] = useState(blank), [busy, setBusy] = useState(false)
  const [search, setSearch] = useState(''), [type, setType] = useState('all')
  useEffect(() => { supabase.from('categories').select('*').order('name').then(({ data, error }) => error ? toast.error(error.message) : setCats(data)) }, [])
  const set = e => setForm({ ...form, [e.target.name]: e.target.value, ...(e.target.name === 'type' && { category_id: '' }) })
  async function save(e) {
    e.preventDefault(); setBusy(true)
    const { id, type, amount, category_id, date, note } = form
    const values = { type, amount, category_id, date, note }
    const table = supabase.from('transactions')
    const { error } = await (id ? table.update(values).eq('id', id) : table.insert(values))
    setBusy(false)
    if (error) return toast.error(error.message)
    toast.success('Saved'); setForm(blank()); setMonth(date.slice(0, 7)); load()
  }
  async function remove(id) {
    if (!confirm('Delete this transaction?')) return
    const { error } = await supabase.from('transactions').delete().eq('id', id)
    if (error) return toast.error(error.message)
    if (form.id === id) setForm(blank())
    load()
  }
  const shown = rows.filter(r => (type === 'all' || r.type === type) && `${r.categories.name} ${r.note ?? ''}`.toLowerCase().includes(search.toLowerCase()))
  return (
    <div className="grid gap-4">
      <h1 className="text-2xl font-bold">Transactions</h1>
      <form onSubmit={save} className="card grid gap-3 sm:grid-cols-3">
        <select className="field" name="type" value={form.type} onChange={set}><option value="expense">Expense</option><option value="income">Income</option></select>
        <input className="field" name="amount" type="number" min="0.01" step="0.01" placeholder="Amount" value={form.amount} onChange={set} required />
        <select className="field" name="category_id" value={form.category_id} onChange={set} required><option value="">Category</option>{cats.filter(c => c.type === form.type).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        <input className="field" name="date" type="date" value={form.date} onChange={set} required />
        <input className="field" name="note" maxLength={200} placeholder="Description" value={form.note ?? ''} onChange={set} />
        <div className="flex gap-2"><button className="btn flex-1" disabled={busy}>{form.id ? 'Save changes' : 'Add'}</button>{form.id && <button type="button" onClick={() => setForm(blank())}>Cancel</button>}</div>
      </form>
      <div className="grid gap-2 sm:grid-cols-3">
        <input type="month" className="field" value={month} onChange={e => setMonth(e.target.value)} />
        <select className="field" value={type} onChange={e => setType(e.target.value)}><option value="all">All</option><option value="income">Income</option><option value="expense">Expenses</option></select>
        <input className="field" placeholder="Search" value={search} onChange={e => setSearch(e.target.value)} />
      </div>
      <ul className="card divide-y">
        {loading ? <li>Loading…</li> : !shown.length ? <li>No transactions found.</li> : shown.map(r => (
          <li key={r.id} className="flex flex-wrap items-center gap-3 py-2">
            <div className="min-w-0 flex-1"><b>{r.categories.name}</b><p className="break-words text-sm text-slate-500">{r.date} {r.note}</p></div>
            <span className={r.type === 'income' ? 'text-emerald-700' : 'text-red-600'}>{r.type === 'income' ? '+' : '-'}{money(r.amount)}</span>
            <button onClick={() => { setForm(r); scrollTo(0, 0) }}>Edit</button><button onClick={() => remove(r.id)}>Delete</button>
          </li>))}
      </ul>
    </div>
  )
}
