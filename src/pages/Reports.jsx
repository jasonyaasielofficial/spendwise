import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { supabase, money, today } from '../lib/supabase'
import { fetchTx, download } from '../lib/data'
import { total } from '../lib/useMonth'

const cell = v => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"` }
export default function Reports() {
  const [kind, setKind] = useState('month'), [month, setMonth] = useState(today().slice(0, 7)), [data, setData] = useState()
  const year = month.slice(0, 4), period = kind === 'month' ? month : year
  const [y, m] = month.split('-').map(Number)
  const start = kind === 'month' ? `${month}-01` : `${year}-01-01`
  const end = kind === 'month' ? `${month}-${new Date(Date.UTC(y, m, 0)).getUTCDate()}` : `${year}-12-31`
  useEffect(() => {
    let active = true
    Promise.all([fetchTx(start, end), supabase.from('budgets').select('category_id, amount, month, categories(name)').gte('month', start).lte('month', end)])
      .then(([rows, b]) => { if (b.error) throw b.error; if (active) setData({ period, rows, budgets: b.data }) })
      .catch(e => toast.error(e.message))
    return () => { active = false }
  }, [start, end, period])
  const ready = data?.period === period, rows = ready ? data.rows : []
  const summary = type => Object.entries(rows.filter(r => r.type === type).reduce((a, r) => ({ ...a, [r.categories.name]: (a[r.categories.name] || 0) + Number(r.amount) }), {}))
  const performance = Object.values((ready ? data.budgets : []).reduce((a, b) => {
    const x = a[b.category_id] ||= { name: b.categories.name, budget: 0, spent: 0 }
    x.budget += Number(b.amount)
    x.spent += total(rows.filter(r => r.category_id === b.category_id && r.date.slice(0, 7) === b.month.slice(0, 7)), 'expense')
    return a
  }, {}))
  const table = (title, list) => <section className="card"><h2 className="font-bold">{title}</h2>{!list.length ? <p>No data.</p> : list.map(([k, v]) => <div key={k} className="flex justify-between gap-3 border-b border-slate-200 py-1"><span>{k}</span><span>{v}</span></div>)}</section>
  const csv = () => download(`spendwise-${period}.csv`, '\ufeff' + [['Date', 'Type', 'Category', 'Amount', 'Description'], ...rows.map(r => [r.date, r.type, r.categories.name, r.amount, r.note])].map(r => r.map(cell).join(',')).join('\r\n'))
  return (
    <div className="grid gap-4">
      <h1 className="text-2xl font-bold">Report for {period}</h1>
      <div className="no-print flex flex-wrap gap-2">
        <select className="field !w-auto" value={kind} onChange={e => setKind(e.target.value)}><option value="month">Monthly</option><option value="year">Yearly</option></select>
        <input type="month" className="field !w-auto" value={month} onChange={e => e.target.value && setMonth(e.target.value)} />
        <button className="btn" disabled={!ready} onClick={csv}>Export CSV</button>
        <button className="btn" disabled={!ready} onClick={() => print()}>Print or save as PDF</button>
      </div>
      {!ready ? <p>Loading…</p> : <>
        {table('Summary', [['Income', money(total(rows, 'income'))], ['Expenses', money(total(rows, 'expense'))], ['Net', money(total(rows, 'income') - total(rows, 'expense'))]])}
        {table('Income by category', summary('income').map(([k, v]) => [k, money(v)]))}
        {table('Expenses by category', summary('expense').map(([k, v]) => [k, money(v)]))}
        {table('Budget performance (budgeted months)', performance.map(p => [p.name, `${money(p.spent)} of ${money(p.budget)}`]))}
      </>}
    </div>
  )
}
