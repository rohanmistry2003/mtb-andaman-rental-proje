export const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000'
export const assetUrl = (path: string) => /^https?:\/\//i.test(path) ? path : `${API_BASE}${path}`
export const WHATSAPP = (import.meta.env.VITE_WHATSAPP_NUMBER || '').replace(/\D/g, '')
export async function request<T>(path: string, options: RequestInit = {}, token?: string): Promise<T> {
  // Avoid a needless CORS preflight for public GET requests.
  const isForm = typeof FormData !== 'undefined' && options.body instanceof FormData
  const headers: Record<string, string> = { Accept: 'application/json', ...(options.body && !isForm ? { 'Content-Type': 'application/json' } : {}), ...(options.headers as Record<string,string> || {}) }
  if (token) headers.Authorization = `Bearer ${token}`
  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), 15000)
  const abortFromCaller = () => controller.abort()
  options.signal?.addEventListener('abort', abortFromCaller, { once: true })
  let response: Response
  try { response = await fetch(`${API_BASE}${path}`, { ...options, headers, signal: controller.signal }) }
  catch (error) {
    if (controller.signal.aborted && !options.signal?.aborted) throw new Error('The server took too long to respond. Please try again.')
    throw error
  } finally {
    window.clearTimeout(timeout)
    options.signal?.removeEventListener('abort', abortFromCaller)
  }
  if (!response.ok) {
    let message = 'Something went wrong'
    try {
      const data = await response.json()
      message = typeof data.detail === 'string' ? data.detail : Array.isArray(data.detail) ? data.detail.map((item: { msg?: string }) => item.msg).filter(Boolean).join('. ') : message
    } catch {}
    throw new Error(message)
  }
  if (response.status === 204) return undefined as T
  return response.json()
}
export async function uploadImage(file: File, token: string): Promise<string> {
  const data = new FormData()
  data.append('file', file)
  const result = await request<{ url: string }>('/api/admin/uploads', { method: 'POST', body: data }, token)
  return result.url
}
export type Bike = { id:number; name:string; model:string; description:string; gears:string; frame_size:string; wheel_size:string; features:string; image_url:string; active:boolean; hourly_rate:number|null; half_day_rate:number|null; full_day_rate:number|null; security_deposit:number|null; late_fee_per_hour:number|null }
export type Booking = { id:number; reference:string; bike_id:number; customer_name:string; phone:string; email:string|null; start_at:string; end_at:string; duration_hours:number; quoted_price:number|null; status:string; customer_message:string; lookup_token?:string }
export type Route = { id:number; title:string; start_location:string; end_location:string; description:string; distance_note:string; duration_note:string; map_url:string; photo_url:string; difficulty:string; road_condition:string; terrain:string; best_time:string; safety_note:string; active:boolean }
export type Review = { id:number; customer_name:string; rating:number; comment:string; created_at:string; approved?:boolean }
export type GalleryImage = { id:number; image_url:string; category:string; alt_text:string; active:boolean }
export type ContactMessage = { id:number; name:string; email:string; phone:string; message:string; read:boolean; created_at:string }
