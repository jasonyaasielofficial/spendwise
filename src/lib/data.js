import { supabase } from './supabase'
export async function fetchTx(start, end) {
  let all = []
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from('transactions').select('category_id, type, amount, date, note, categories(name)').gte('date', start).lte('date', end).order('date').order('id').range(from, from + 999)
    if (error) throw error
    all = all.concat(data)
    if (data.length < 1000) return all
  }
}
export function download(name, text) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([text])); a.download = name; a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
