import { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { supabase, today } from './supabase'

export function useMonth() {
  const [month, setMonth] = useState(today().slice(0, 7))
  const [rows, setRows] = useState([]), [loading, setLoading] = useState(true)
  const load = useCallback(async () => {
    if (!month) return
    setLoading(true)
    const [y, m] = month.split('-').map(Number)
    const next = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10)
    const { data, error } = await supabase.from('transactions').select('*, categories(name)')
      .gte('date', `${month}-01`).lt('date', next).order('date', { ascending: false })
    if (error) toast.error(error.message)
    setRows(data ?? []); setLoading(false)
  }, [month])
  useEffect(() => { load() }, [load])
  return { month, setMonth, rows, loading, load }
}
export const total = (rows, type) => rows.filter(r => r.type === type).reduce((s, r) => s + Math.round(r.amount * 100), 0) / 100
