import type { ReactNode } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Layout, { LangToggle, Logo } from './components/Layout'
import { Spinner } from './components/ui'
import { AuthProvider, useAuth } from './lib/auth'
import { LangProvider } from './lib/i18n'
import { isConfigured } from './lib/supabase'
import Activity from './pages/Activity'
import Admin from './pages/Admin'
import { Login, Register } from './pages/Auth'
import Browse from './pages/Browse'
import Home from './pages/Home'
import Impact from './pages/Impact'
import Landing from './pages/Landing'
import ListingDetail from './pages/ListingDetail'
import Needs from './pages/Needs'
import NewListing from './pages/NewListing'
import Profile from './pages/Profile'
import Remake from './pages/Remake'
import Seva from './pages/Seva'

function RequireAuth({ children }: { children: ReactNode }) {
  const { session, loading } = useAuth()
  if (loading) return <Spinner />
  if (!session) return <Navigate to="/login" replace />
  return <>{children}</>
}

function NotConfigured() {
  return (
    <div className="mx-auto max-w-lg p-8 text-center">
      <h1 className="text-xl font-bold">SAHAKARYA is not connected to a database yet</h1>
      <p className="mt-2 text-stone-600">
        Create a <code>.env</code> file with <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> (see <code>SETUP.md</code>), then restart.
      </p>
    </div>
  )
}

export default function App() {
  if (!isConfigured) return <NotConfigured />
  return (
    <LangProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route
              element={
                <RequireAuth>
                  <Layout />
                </RequireAuth>
              }
            >
              <Route path="/home" element={<Home />} />
              <Route path="/browse" element={<Browse />} />
              <Route path="/listing/:id" element={<ListingDetail />} />
              <Route path="/new" element={<NewListing />} />
              <Route path="/needs" element={<Needs />} />
              <Route path="/activity" element={<Activity />} />
              <Route path="/remake" element={<Remake />} />
              <Route path="/seva" element={<Seva />} />
              <Route path="/admin" element={<Admin />} />
              <Route path="/profile" element={<Profile />} />
            </Route>
            <Route path="/impact" element={<ImpactRoute />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </LangProvider>
  )
}

/** The impact page is public (for the jury / anyone with the link); members see it inside the app shell. */
function ImpactRoute() {
  const { session, loading } = useAuth()
  if (loading) return <Spinner />
  if (session)
    return (
      <Layout>
        <Impact />
      </Layout>
    )
  return (
    <div className="min-h-screen bg-stone-50">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
        <Logo />
        <LangToggle />
      </header>
      <div className="mx-auto max-w-5xl px-4 pb-8">
        <Impact />
      </div>
    </div>
  )
}
