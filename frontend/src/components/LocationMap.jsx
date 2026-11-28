/**
 * LocationMap – Leaflet map for confirming / manually setting GPS pin
 */
import React, { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

// Fix default marker icon path broken by bundlers
delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl:       'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl:     'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
})

export default function LocationMap({ lat, lng, onLocationChange, readonly = false }) {
  const mapRef      = useRef(null)
  const instanceRef = useRef(null)
  const markerRef   = useRef(null)

  useEffect(() => {
    if (instanceRef.current) return // already initialised

    const map = L.map(mapRef.current, { zoomControl: true }).setView([lat, lng], 15)
    instanceRef.current = map

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(map)

    const marker = L.marker([lat, lng], { draggable: !readonly }).addTo(map)
    markerRef.current = marker

    if (!readonly) {
      marker.on('dragend', () => {
        const { lat: newLat, lng: newLng } = marker.getLatLng()
        onLocationChange?.(newLat, newLng)
      })

      map.on('click', (e) => {
        marker.setLatLng(e.latlng)
        onLocationChange?.(e.latlng.lat, e.latlng.lng)
      })
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Update marker when lat/lng props change
  useEffect(() => {
    if (!instanceRef.current || !markerRef.current) return
    markerRef.current.setLatLng([lat, lng])
    instanceRef.current.setView([lat, lng], instanceRef.current.getZoom())
  }, [lat, lng])

  return (
    <div
      ref={mapRef}
      style={{ width: '100%', height: 280, borderRadius: 'var(--radius)', overflow: 'hidden',
               boxShadow: 'var(--shadow)' }}
    />
  )
}
