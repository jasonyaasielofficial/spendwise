import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { supabase, money, today } from '../lib/supabase'
import { occurrences } from '../lib/recurring'

const dot = { Income: 'bg-emerald-600', Expense: 'bg-red-500', Upcoming: 'bg-amber-500', Savings: 'bg-blue-500' }
export default function CalendarPage() {
  const [month, setMonth] = useState(today().slice(0, 7)), [day, setDay] = useState(today()), [events, setEvents] = useState([])
  const [y, m] = month.split('-').map(Number), count = new Date(Date.UTC(y, m, 0)).getUTCDate()
  useEffect(() => {
    let active = true
    const start = `${month}-01`, end = `${month}-${count}`
    Promise.all([
      supabase.from('transactions').select('type, amount, date, categories(name)').gte('date', start).lte('date', end),
      supabase.from('recurring_transactions').select('*, categories(name)'),
      supabase.from('savings_contributions').select('amount, date, savings_goals(name)').gte('date', start).lte('date', end),
    ]).then(([t, r, s]) => {
      if (!active) return
      const error = t.error || r.error || s.error
      if (error) return toast.error(error.message)
      setEvents([
        ...t.data.map(x => ({ date: x.date, kind: x.type === 'income' ? 'Income' : 'Expense', label: x.categories.name, amount: x.amount })),
        ...r.data.flatMap(x => occurrences(x, end).dates.filter(d => d > today() && d >= start).map(date => ({ date, kind: 'Upcoming', label: `${x.categories.name} (${x.type})`, amount: x.amount }))),
        ...s.data.map(x => ({ date: x.date, kind: 'Savings', label: x.savings_goals.name, amount: x.amount })),
      ])
    })
    return () => { active = false }
  }, [month])
  const pick = v => { if (v) { setMonth(v); setDay(`${v}-01`) } }
  const selected = events.filter(e => e.date === day)
  return (
    <div className="grid gap-4">
      <header className="flex flex-wrap justify-between gap-2"><h1 className="text-2xl font-bold">Financial Calendar</h1><input type="month" className="field !w-auto" value={month} onChange={e => pick(e.target.value)} /></header>
      <div className="flex flex-wrap gap-3 text-sm">{Object.entries(dot).map(([k, c]) => <span key={k} className="flex items-center gap-1"><i className={`size-2 rounded-full ${c}`} />{k}</span>)}</div>
      <div className="card grid grid-cols-7 gap-1 !p-2 text-center">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => <b key={d} className="text-xs">{d}</b>)}
        {Array.from({ length: new Date(Date.UTC(y, m - 1, 1)).getUTCDay() }, (_, i) => <span key={i} />)}
        {Array.from({ length: count }, (_, i) => {
          const date = `${month}-${String(i + 1).padStart(2, '0')}`
          return (
            <button key={date} onClick={() => setDay(date)} className={`h-14 rounded-lg border ${date === day ? 'border-emerald-700 bg-emerald-50' : 'border-slate-200'}`}>
              {i + 1}<span className="flex justify-center gap-0.5">{[...new Set(events.filter(e => e.date === date).map(e => e.kind))].map(k => <i key={k} className={`size-2 rounded-full ${dot[k]}`} />)}</span>
            </button>)
        })}
      </div>
      <ul className="card divide-y"><li className="font-bold">{day}</li>{!selected.length ? <li>Nothing on this day.</li> : selected.map((e, i) => <li key={i} className="flex justify-between gap-2 py-1"><span>{e.kind}: {e.label}</span><span>{money(e.amount)}</span></li>)}</ul>
    </div>
  )
}
