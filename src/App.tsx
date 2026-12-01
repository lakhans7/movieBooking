import type { ReactNode } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { SiteLayout } from './components/layout/SiteLayout'
import { Blog } from './pages/Blog'
import { Builder } from './pages/Builder'
import { Careers } from './pages/Careers'
import { Contact } from './pages/Contact'
import { Dashboard } from './pages/Dashboard'
import { Landing } from './pages/Landing'
import { Login } from './pages/Login'
import { Pricing } from './pages/Pricing'
import { Privacy } from './pages/Privacy'
import { Signup } from './pages/Signup'
import { Templates } from './pages/Templates'
import { Terms } from './pages/Terms'
import { getStoredUser } from './store/authStore'

function ProtectedRoute({ children }: { children: ReactNode }) {
  const user = getStoredUser()
  return user ? <>{children}</> : <Navigate to="/login" replace />
}

function App() {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <SiteLayout>
            <Landing />
          </SiteLayout>
        }
      />
      <Route
        path="/pricing"
        element={
          <SiteLayout>
            <Pricing />
          </SiteLayout>
        }
      />
      <Route
        path="/templates"
        element={
          <SiteLayout>
            <Templates />
          </SiteLayout>
        }
      />
      <Route
        path="/privacy"
        element={
          <SiteLayout>
            <Privacy />
          </SiteLayout>
        }
      />
      <Route
        path="/terms"
        element={
          <SiteLayout>
            <Terms />
          </SiteLayout>
        }
      />
      <Route
        path="/contact"
        element={
          <SiteLayout>
            <Contact />
          </SiteLayout>
        }
      />
      <Route
        path="/blog"
        element={
          <SiteLayout>
            <Blog />
          </SiteLayout>
        }
      />
      <Route
        path="/careers"
        element={
          <SiteLayout>
            <Careers />
          </SiteLayout>
        }
      />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/builder"
        element={
          <ProtectedRoute>
            <Builder />
          </ProtectedRoute>
        }
      />
      <Route
        path="/builder/:id"
        element={
          <ProtectedRoute>
            <Builder />
          </ProtectedRoute>
        }
      />
    </Routes>
  )
}

export default App
