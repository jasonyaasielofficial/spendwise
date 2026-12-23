import { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { supabase, money, today } from '../lib/supabase'

export default function Goals() {
  const [goals, setGoals] = useState(null), [editing, setEditing] = useState(null)
  const load = useCallback(async () => {
    const { data, error } = await supabase.from('savings_goals').select('*, savings_contributions(id, amount, created_at)').order('created_at')
    if (error) return toast.error(error.message)
    setGoals(data)
  }, [])
  useEffect(() => { load() }, [load])
  async function run(query) {
    const { error } = await query
    if (error) { toast.error(error.message); return false }
    await load(); return true
  }
  async function save(e) {
    e.preventDefault()
    const form = e.target, v = Object.fromEntries(new FormData(form))
    v.target_date ||= null
    const table = supabase.from('savings_goals')
    if (await run(editing ? table.update(v).eq('id', editing.id) : table.insert(v))) { toast.success('Goal saved'); setEditing(null); form.reset() }
  }
  async function add(e, goal_id) {
    e.preventDefault()
    const form = e.target
    if (await run(supabase.from('savings_contributions').insert({ goal_id, date: today(), amount: new FormData(form).get('amount') }))) { toast.success('Added'); form.reset() }
  }
  return (
    <div className="grid gap-4">
      <h1 className="text-2xl font-bold">Savings Goals</h1>
      <form key={editing?.id ?? 'new'} onSubmit={save} className="card grid gap-3 sm:grid-cols-4">
        <input className="field" name="name" placeholder="Goal, e.g. New laptop" defaultValue={editing?.name} required />
        <input className="field" name="target" type="number" min="0.01" step="0.01" placeholder="Target" defaultValue={editing?.target} required />
        <input className="field" name="target_date" type="date" aria-label="Target date" defaultValue={editing?.target_date ?? ''} />
        <div className="flex gap-2"><button className="btn flex-1">{editing ? 'Save changes' : 'Create goal'}</button>{editing && <button type="button" onClick={() => setEditing(null)}>Cancel</button>}</div>
      </form>
      {!goals ? <p>Loading…</p> : !goals.length ? <p className="card">No goals yet. Create your first one above.</p> : goals.map(g => {
        const list = [...g.savings_contributions].sort((a, b) => a.created_at.localeCompare(b.created_at))
        const saved = list.reduce((s, c) => s + Math.round(c.amount * 100), 0) / 100
        const pct = Math.min(Math.floor(saved / g.target * 100), 100)
        return (
          <section className="card grid gap-2" key={g.id}>
            <div className="flex flex-wrap gap-3"><b className="min-w-0 flex-1 break-words">{g.name} {g.completed && '✓ Completed'}</b>
              <button onClick={() => setEditing(g)}>Edit</button>
              <button onClick={() => run(supabase.from('savings_goals').update({ completed: !g.completed }).eq('id', g.id))}>{g.completed ? 'Reopen' : 'Mark completed'}</button>
              <button onClick={() => confirm('Delete this goal and its contributions?') && run(supabase.from('savings_goals').delete().eq('id', g.id))}>Delete</button></div>
            <p>{money(saved)} of {money(g.target)} ({pct}%){g.target_date && `, target date ${g.target_date}`}</p>
            <progress className="w-full" max="100" value={pct} />
            {!g.completed && <form onSubmit={e => add(e, g.id)} className="flex gap-2"><input className="field" name="amount" type="number" min="0.01" step="0.01" placeholder="Add amount" required /><button className="btn">Add</button></form>}
            {list.length > 0 && <button className="justify-self-start text-sm text-slate-500" onClick={() => confirm(`Remove the last ${money(list.at(-1).amount)}?`) && run(supabase.from('savings_contributions').delete().eq('id', list.at(-1).id))}>Undo last contribution</button>}
          </section>)
      })}
    </div>
  )
}
