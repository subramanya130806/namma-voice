import React, { useState } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import LanguageSelect from './pages/LanguageSelect'
import VoiceReport   from './pages/VoiceReport'
import Dashboard     from './pages/Dashboard'
import Navbar        from './components/Navbar'

export const LanguageContext = React.createContext({ lang: 'kn', setLang: () => {} })

export default function App() {
  const [lang, setLang] = useState(localStorage.getItem('nv_lang') || 'kn')

  const setLanguage = (l) => {
    setLang(l)
    localStorage.setItem('nv_lang', l)
  }

  return (
    <LanguageContext.Provider value={{ lang, setLang: setLanguage }}>
      <BrowserRouter>
        <Navbar />
        <Routes>
          <Route path="/"          element={<LanguageSelect />} />
          <Route path="/report"    element={<VoiceReport />} />
          <Route path="/dashboard" element={<Dashboard />} />
        </Routes>
      </BrowserRouter>
    </LanguageContext.Provider>
  )
}
