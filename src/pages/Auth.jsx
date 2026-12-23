import { useState } from 'react'
import toast from 'react-hot-toast'
import { supabase } from '../lib/supabase'
import Footer from '../components/Footer'

export default function Auth() {
  const [isNew, setNew] = useState(false), [busy, setBusy] = useState(false)
  async function submit(e) {
    e.preventDefault(); setBusy(true)
    const { name, email, password } = Object.fromEntries(new FormData(e.target))
    const { data, error } = isNew
      ? await supabase.auth.signUp({ email, password, options: { data: { full_name: name } } })
      : await supabase.auth.signInWithPassword({ email, password })
    setBusy(false)
    if (error) toast.error(error.message)
    else if (isNew && !data.session) toast.success('Check your email to confirm your account.')
  }
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
    <aside className="side !static !h-auto !flex-none p-8 max-lg:!hidden text-white lg:flex lg:flex-col lg:justify-center lg:p-16">
      <h2 className="text-3xl font-bold lg:text-5xl">Track Smart. Spend Wise. Save Better.</h2>
      <p className="mt-4 text-emerald-100">Record income and expenses, set budgets and reach your savings goals in rupees.</p>
    </aside>
    <div className="flex flex-col justify-center p-4">
    <form onSubmit={submit} className="card mx-auto grid w-full max-w-sm gap-3">
      <h1 className="text-2xl font-bold">SpendWise</h1>
      <p>{isNew ? 'Create your free account' : 'Welcome back'}</p>
      {isNew && <input className="field" name="name" placeholder="Full name" required />}
      <input className="field" name="email" type="email" placeholder="Email" required />
      <input className="field" name="password" type="password" placeholder="Password" minLength={8} required />
      <button className="btn" disabled={busy}>{isNew ? 'Create account' : 'Log in'}</button>
      <button type="button" className="text-emerald-700" onClick={() => setNew(!isNew)}>{isNew ? 'I already have an account' : 'Create a new account'}</button>
    </form>
    <Footer />
    </div>
    </div>
  )
}
