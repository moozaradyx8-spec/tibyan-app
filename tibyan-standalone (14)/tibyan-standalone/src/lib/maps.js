// Standalone geocoding client via your own backend (/api/geocode) with Nominatim fallback

const API_BASE = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE) || ''

export const maps = {
  async reverseGeocode(lat, lon) {
    try {
      const res = await fetch(`${API_BASE}/api/geocode?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}`)
      if (res.ok) return await res.json()
    } catch {
      /* fallback directly to Nominatim */
    }
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&accept-language=ar`
    const res = await fetch(url)
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const data = await res.json()
    return {
      address: data.display_name || '',
      details: data.address || {},
    }
  },
}
