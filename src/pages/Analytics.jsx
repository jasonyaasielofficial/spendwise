import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { supabase, money, today } from '../lib/supabase'
import { total } from '../lib/useMonth'

async function fetchSince(start) {
  let all = []
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from('transactions').select('type, amount, date, categories(name)').gte('date', start).lte('date', today()).order('date').order('id').range(from, from + 999)
    if (error) throw error
    all = all.concat(data)
    if (data.length < 1000) return all
  }
}
const group = (rows, key) => Object.entries(rows.reduce((a, r) => ({ ...a, [key(r)]: (a[key(r)] || 0) + Number(r.amount) }), {})).map(([name, value]) => ({ name, value }))
function Chart({ title, data, keys = ['value'] }) {
  return (
    <section className="card"><h2 className="mb-2 font-bold">{title}</h2>
      {!data.length ? <p>No data yet.</p> : <ResponsiveContainer width="100%" height={260}><BarChart data={data}><XAxis dataKey="name" tick={{ fontSize: 11 }} /><YAxis tick={{ fontSize: 11 }} /><Tooltip formatter={money} />{keys.length > 1 && <Legend />}{keys.map((k, i) => <Bar key={k} dataKey={k} fill={i ? '#ef4444' : '#047857'} />)}</BarChart></ResponsiveContainer>}
    </section>
  )
}
export default function Analytics() {
  const [rows, setRows] = useState(null)
  const [y, m] = today().split('-').map(Number)
  const months = [5, 4, 3, 2, 1, 0].map(i => new Date(Date.UTC(y, m - 1 - i, 1)).toISOString().slice(0, 7))
  useEffect(() => { fetchSince(`${months[0]}-01`).then(setRows).catch(e => toast.error(e.message)) }, [])
  if (!rows) return <p>Loading…</p>
  const now = rows.filter(r => r.date.startsWith(months[5])), prev = rows.filter(r => r.date.startsWith(months[4]))
  const out = now.filter(r => r.type === 'expense'), income = total(now, 'income'), spent = total(now, 'expense')
  const cats = group(out, r => r.categories.name).sort((a, b) => b.value - a.value)
  const stats = [['Average daily spending', money(spent / Number(today().slice(8)))], ['Savings percentage', income ? `${Math.round((income - spent) / income * 100)}%` : 'No income yet'], ['Highest category', cats[0]?.name ?? 'None yet'], ['Spending vs last month', `${spent >= total(prev, 'expense') ? '+' : '-'}${money(Math.abs(spent - total(prev, 'expense')))}`]]
  return (
    <div className="grid gap-4">
      <h1 className="text-2xl font-bold">Analytics</h1>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{stats.map(([k, v]) => <div className="card" key={k}><p className="text-slate-500">{k}</p><p className="text-xl font-bold">{v}</p></div>)}</div>
      <Chart title="Income vs expenses, last 6 months" keys={['Income', 'Expenses']} data={months.map(mo => { const r = rows.filter(t => t.date.startsWith(mo)); return { name: mo, Income: total(r, 'income'), Expenses: total(r, 'expense') } })} />
      <Chart title="Spending by week this month" data={group(out, r => `Week ${Math.ceil(r.date.slice(8) / 7)}`)} />
      <Chart title="Expense distribution this month" data={cats} />
      <Chart title="Income distribution this month" data={group(now.filter(r => r.type === 'income'), r => r.categories.name)} />
    </div>
  )
}
