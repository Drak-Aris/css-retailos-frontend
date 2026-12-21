import { RouterProvider } from 'react-router-dom'
import { ThemeProvider } from './context/ThemeContext'
import { AuthProvider } from './context/AuthContext'
import { ToastProvider } from './context/ToastContext'
import { TopLoadingBar } from './components/motion/TopLoadingBar'
import { getRouter } from './routes/router'

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <ToastProvider>
          <TopLoadingBar />
          <RouterProvider router={getRouter()} />
        </ToastProvider>
      </AuthProvider>
    </ThemeProvider>
  )
}
