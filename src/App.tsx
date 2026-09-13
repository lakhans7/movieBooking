import { Route, Routes } from 'react-router-dom'
import { SiteLayout } from './components/layout/SiteLayout'
import { Builder } from './pages/Builder'
import { Dashboard } from './pages/Dashboard'
import { Landing } from './pages/Landing'
import { Pricing } from './pages/Pricing'
import { Templates } from './pages/Templates'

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
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/builder" element={<Builder />} />
      <Route path="/builder/:id" element={<Builder />} />
    </Routes>
  )
}

export default App
