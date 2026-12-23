import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { supabase, today } from '../lib/supabase'
import { download } from '../lib/data'

export default function Settings({ user, settings, onChange }) {
  const [name, setName] = useState(''), [confirmText, setConfirm] = useState('')
  useEffect(() => { supabase.from('profiles').select('full_name').single().then(({ data }) => setName(data?.full_name ?? '')) }, [])
  const done = (error, message) => error ? toast.error(error.message) : toast.success(message)
  async function update(patch) {
    const { error } = await supabase.from('user_settings').update(patch).eq('user_id', user.id)
    if (error) return toast.error(error.message)
    onChange({ ...settings, ...patch })
  }
  async function password(e) {
    e.preventDefault()
    const form = e.target, { error } = await supabase.auth.updateUser({ password: new FormData(form).get('password') })
    done(error, 'Password changed'); if (!error) form.reset()
  }
  async function exportAll() {
    const all = {}
    for (const t of ['profiles', 'user_settings', 'wallets', 'categories', 'transactions', 'budgets', 'savings_goals', 'savings_contributions', 'recurring_transactions', 'notifications']) {
      all[t] = []
      for (let from = 0; ; from += 1000) {
        const { data, error } = await supabase.from(t).select('*').order(t === 'profiles' || t === 'user_settings' ? 'user_id' : 'id').range(from, from + 999)
        if (error) return toast.error(error.message)
        all[t].push(...data)
        if (data.length < 1000) break
      }
    }
    download(`spendwise-backup-${today()}.json`, JSON.stringify(all, null, 2))
  }
  async function destroy() {
    const { error } = await supabase.rpc('delete_account')
    if (error) return toast.error(error.message)
    await supabase.auth.signOut({ scope: 'local' })
  }
  return (
    <div className="grid max-w-xl gap-4">
      <h1 className="text-2xl font-bold">Settings</h1>
      <form className="card grid gap-2" onSubmit={async e => { e.preventDefault(); const { error } = await supabase.from('profiles').update({ full_name: name }).eq('user_id', user.id); done(error, 'Profile saved') }}>
        <b>Profile</b><p>{user.email}</p><input className="field" value={name} onChange={e => setName(e.target.value)} placeholder="Full name" required /><button className="btn">Save profile</button>
      </form>
      <form className="card grid gap-2" onSubmit={password}><b>Password</b><input className="field" name="password" type="password" minLength={8} placeholder="New password" required /><button className="btn">Change password</button></form>
      <section className="card grid gap-2"><b>Preferences</b>
        <label>Theme<select className="field" value={settings.theme} onChange={e => update({ theme: e.target.value })}><option value="light">Light</option><option value="dark">Dark</option></select></label>
        <label>Currency (changes the label only, no conversion)<select className="field" value={settings.currency} onChange={e => update({ currency: e.target.value })}>{['LKR', 'USD', 'EUR', 'GBP', 'INR'].map(c => <option key={c}>{c}</option>)}</select></label>
        <label className="flex gap-2"><input type="checkbox" checked={settings.notify} onChange={e => update({ notify: e.target.checked })} />Show notifications</label>
      </section>
      <section className="card grid gap-2"><b>Your data</b><button className="btn" onClick={exportAll}>Download all data</button></section>
      <section className="card grid gap-2"><b className="text-red-600">Delete account</b><p>This permanently removes your account and records. Type DELETE to confirm.</p><input className="field" value={confirmText} onChange={e => setConfirm(e.target.value)} aria-label="Type DELETE" /><button className="btn !bg-red-700" disabled={confirmText !== 'DELETE'} onClick={destroy}>Delete my account</button></section>
    </div>
  )
}
