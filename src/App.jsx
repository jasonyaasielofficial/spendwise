import { useEffect, useState } from 'react'
import { Routes, Route, NavLink, Navigate, Link } from 'react-router-dom'
import { LayoutDashboard, List, LogOut, Wallet, Target, ChartColumn, Repeat, CalendarDays, FileText, Bell, Settings as Cog, Menu } from 'lucide-react'
import { supabase } from './lib/supabase'
import Auth from './pages/Auth'
import Footer from './components/Footer'
import Dashboard from './pages/Dashboard'
import Transactions from './pages/Transactions'
import Budgets from './pages/Budgets'
import Goals from './pages/Goals'
import Analytics from './pages/Analytics'
import Recurring from './pages/Recurring'
import CalendarPage from './pages/CalendarPage'
import { sync } from './lib/recurring'
import toast from 'react-hot-toast'
import Reports from './pages/Reports'
import Notifications from './pages/Notifications'
import Settings from './pages/Settings'
import { setCurrency } from './lib/supabase'

export default function App() {
  const [session, setSession] = useState()
  const [open, setOpen] = useState(false)
  const [synced, setSynced] = useState()
  const userId = session?.user.id
  const [settings, setSettings] = useState()
  useEffect(() => {
    setSettings(undefined)
    if (userId) supabase.from('user_settings').select('*').single().then(({ data, error }) => { if (error) toast.error(error.message); setSettings({ ...(data ?? { currency: 'LKR', theme: 'light', notify: true }), owner: userId }) })
  }, [userId])
  useEffect(() => { document.documentElement.classList.toggle('dark', settings?.theme === 'dark') }, [settings?.theme])
  useEffect(() => { if (userId) sync().catch(e => toast.error(e.message)).finally(() => setSynced(userId)) }, [userId])
  useEffect(() => {
    if (!supabase) return
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])
  if (!supabase) return <p className="p-8">Add your Supabase URL and anon key to the .env file, then restart.</p>
  if (session === undefined) return <p className="p-8">Loading…</p>
  if (!session) return <Auth />
  if (synced !== userId || settings?.owner !== userId) return <p className="p-8">Loading…</p>
  setCurrency(settings.currency)
  const link = ({ isActive }) => `flex items-center gap-2 rounded-lg px-3 py-2 ${isActive ? 'bg-emerald-700' : ''}`
  return (
    <div className="min-h-screen md:flex">
      <nav onClick={e => e.target.closest('a') && setOpen(false)} className={`${open ? 'open ' : ''}side flex flex-wrap gap-1 p-4 text-white md:w-60 md:flex-col`}>
        <Link to="/" className="brand font-bold flex-1 text-2xl md:mb-3 md:w-full md:flex-none">SpendWise<small className="block text-xs font-normal text-emerald-200">Track Smart. Spend Wise.</small></Link>
        <button className="menu self-center rounded-lg border border-white/30 p-2 md:hidden" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}><Menu size={22} /></button>
        <NavLink to="/" end className={link}><LayoutDashboard size={18} />Dashboard</NavLink>
        <NavLink to="/transactions" className={link}><List size={18} />Transactions</NavLink>
        <NavLink to="/budgets" className={link}><Wallet size={18} />Budgets</NavLink>
        <NavLink to="/goals" className={link}><Target size={18} />Savings Goals</NavLink>
        <NavLink to="/analytics" className={link}><ChartColumn size={18} />Analytics</NavLink>
        <NavLink to="/recurring" className={link}><Repeat size={18} />Recurring</NavLink>
        <NavLink to="/calendar" className={link}><CalendarDays size={18} />Calendar</NavLink>
        <NavLink to="/reports" className={link}><FileText size={18} />Reports</NavLink>
        <NavLink to="/notifications" className={link}><Bell size={18} />Notifications</NavLink>
        <NavLink to="/settings" className={link}><Cog size={18} />Settings</NavLink>
        <button className="flex items-center gap-2 px-3 py-2 md:mt-auto" onClick={() => supabase.auth.signOut()}><LogOut size={18} />Log out</button>
        <small className="w-full break-all text-slate-400">{session.user.email}</small>
      </nav>
      <main className="min-w-0 flex-1 p-4 md:p-8">
        <Routes key={session.user.id}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/transactions" element={<Transactions />} />
          <Route path="/budgets" element={<Budgets />} />
          <Route path="/goals" element={<Goals />} />
          <Route path="/analytics" element={<Analytics />} />
          <Route path="/recurring" element={<Recurring />} />
          <Route path="/calendar" element={<CalendarPage />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/notifications" element={<Notifications enabled={settings.notify} />} />
          <Route path="/settings" element={<Settings user={session.user} settings={settings} onChange={setSettings} />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
        <Footer />
      </main>
    </div>
  )
}
