/**
 * useGeolocation – async GPS hook with manual fallback support
 */
import { useState, useCallback } from 'react'

// Default centre: Bengaluru, Karnataka
const DEFAULT_LAT = 12.9716
const DEFAULT_LNG = 77.5946

export default function useGeolocation() {
  const [position, setPosition] = useState(null)
  const [loading,  setLoading]  = useState(false)
  const [error,    setError]    = useState(null)

  const getPosition = useCallback(() => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser')
      setPosition({ lat: DEFAULT_LAT, lng: DEFAULT_LNG })
      return
    }

    setLoading(true)
    setError(null)

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setPosition({ lat: pos.coords.latitude, lng: pos.coords.longitude })
        setLoading(false)
      },
      (err) => {
        setError(err.message)
        setPosition({ lat: DEFAULT_LAT, lng: DEFAULT_LNG })
        setLoading(false)
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    )
  }, [])

  const setManualPosition = useCallback((lat, lng) => {
    setPosition({ lat, lng })
  }, [])

  return { position, loading, error, getPosition, setManualPosition }
}
