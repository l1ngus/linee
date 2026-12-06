import React from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/montserrat/800.css'
import '@fontsource/montserrat/900.css'
import '@fontsource/oswald/700.css'
import '@fontsource/russo-one/400.css'
import '@fontsource/rubik/800.css'
import '@fontsource/jetbrains-mono/800.css'
import './styles.css'
import App from './App'

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
