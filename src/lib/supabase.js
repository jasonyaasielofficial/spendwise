import { createClient } from '@supabase/supabase-js'
const url = import.meta.env.VITE_SUPABASE_URL, key = import.meta.env.VITE_SUPABASE_ANON_KEY
export const supabase = url && key ? createClient(url, key) : null
let currency = 'LKR'
export const setCurrency = c => { currency = c }
export const money = n => new Intl.NumberFormat('en-LK', { style: 'currency', currency }).format(n)
export const today = () => new Date().toLocaleDateString('en-CA')
