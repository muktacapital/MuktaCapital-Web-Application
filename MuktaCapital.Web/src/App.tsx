import './App.css'
import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from './store/AuthProvider'
import AppRoutes from './routes/AppRoutes'
import { Toaster } from 'react-hot-toast'
import { TradingModeProvider } from './store/TradingModeContext'

function App() {

  return (
   <BrowserRouter>
      <AuthProvider>
        <TradingModeProvider>
          <AppRoutes />
          <Toaster position="top-right" />
        </TradingModeProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
