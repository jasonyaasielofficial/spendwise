import { useEffect, useState } from 'react'
import { Wallet, TrendingUp, TrendingDown, PiggyBank } from 'lucide-react'
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { supabase, money } from '../lib/supabase'
import { useMonth, total } from '../lib/useMonth'

const colors = ['#047857', '#0f172a', '#34d399', '#f59e0b', '#ef4444', '#3b82f6', '#8b5cf6', '#64748b']
export default function Dashboard() {
  const { month, setMonth, rows, loading } = useMonth()
  const [balance, setBalance] = useState(null)
  useEffect(() => { supabase.rpc('balance').then(({ data, error }) => setBalance(error ? null : data)) }, [])
  const income = total(rows, 'income'), expense = total(rows, 'expense')
  const byCat = Object.entries(rows.filter(r => r.type === 'expense').reduce((a, r) => ({ ...a, [r.categories.name]: (a[r.categories.name] || 0) + Number(r.amount) }), {})).map(([name, value]) => ({ name, value }))
  const stats = [['Total balance', balance === null ? '…' : money(balance)], ['Income', money(income)], ['Expenses', money(expense)], ['Savings rate', income ? `${Math.round((income - expense) / income * 100)}%` : 'No income yet']]
  return (
    <div className="grid gap-4">
      <header className="flex flex-wrap justify-between gap-2"><h1 className="text-2xl font-bold">Dashboard</h1><input type="month" className="field !w-auto" value={month} onChange={e => setMonth(e.target.value)} /></header>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">{stats.map(([k, v], i) => { const Icon = [Wallet, TrendingUp, TrendingDown, PiggyBank][i]; return <div className="card" key={k}><Icon className={`mb-3 ${i === 2 ? 'text-red-500' : 'text-emerald-600'}`} /><p className="text-slate-500">{k}</p><p className="break-words text-lg font-bold md:text-2xl">{v}</p></div> })}</div>
      <section className="card"><h2 className="font-bold">Spending by category</h2>
        {loading ? <p>Loading…</p> : !byCat.length ? <p>No expenses this month. Add one under Transactions.</p> :
          <ResponsiveContainer width="100%" height={320}><PieChart><Pie data={byCat} dataKey="value" innerRadius={60} outerRadius={100}>{byCat.map((c, i) => <Cell key={c.name} fill={colors[i % colors.length]} />)}</Pie><Tooltip formatter={money} /><Legend /></PieChart></ResponsiveContainer>}
      </section>
      <section className="card"><h2 className="font-bold">Recent transactions</h2>
        {!rows.length ? <p>Nothing recorded this month.</p> : rows.slice(0, 5).map((r, i) => <div key={i} className="flex justify-between gap-3 py-2"><span>{r.categories.name} <small className="text-slate-500">{r.date}</small></span><span className={r.type === 'income' ? 'text-emerald-600' : 'text-red-500'}>{r.type === 'income' ? '+' : '-'}{money(r.amount)}</span></div>)}
      </section>
    </div>
  )
}
