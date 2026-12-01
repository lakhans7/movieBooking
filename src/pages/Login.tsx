import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { GoogleSignInButton, isGoogleSignInConfigured } from '../components/auth/GoogleSignInButton'
import { Button } from '../components/ui/Button'
import { signIn } from '../store/authStore'

export function Login() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('demo@resumeblue.com')
  const [password, setPassword] = useState('demo123')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setLoading(true)
    const result = await signIn(email, password)
    setLoading(false)

    if (!result.ok) {
      setError(result.message)
      return
    }

    navigate('/dashboard')
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--app-bg)] px-6 py-10">
      <div className="w-full max-w-md rounded-3xl border-2 border-black bg-white p-8 shadow-[8px_8px_0_0_rgba(0,0,0,0.12)]">
        <div className="mb-6 text-center">
          <p className="text-xs font-black uppercase tracking-[0.22em] text-brand-600">ResumeBlue</p>
          <h1 className="mt-3 text-3xl font-black text-black">Welcome back</h1>
          <p className="mt-2 text-sm text-neutral-600">Sign in to continue building your resume.</p>
        </div>

        <form className="space-y-4" onSubmit={handleSubmit}>
          <label className="block text-sm font-semibold text-neutral-700">
            <span className="mb-1.5 block">Email</span>
            <input
              aria-label="Email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="w-full rounded-xl border border-neutral-300 px-3 py-2.5 text-sm text-black outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-200"
            />
          </label>

          <label className="block text-sm font-semibold text-neutral-700">
            <span className="mb-1.5 block">Password</span>
            <input
              aria-label="Password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="w-full rounded-xl border border-neutral-300 px-3 py-2.5 text-sm text-black outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-200"
            />
          </label>

          {error ? (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
          ) : null}

          <Button type="submit" className="w-full" size="lg" disabled={loading}>
            {loading ? 'Signing in…' : 'Sign in'}
          </Button>
        </form>

        {isGoogleSignInConfigured && (
          <>
            <div className="my-5 flex items-center gap-3 text-xs font-semibold uppercase text-neutral-400">
              <span className="h-px flex-1 bg-neutral-200" />
              or
              <span className="h-px flex-1 bg-neutral-200" />
            </div>
            <GoogleSignInButton onSuccess={() => navigate('/dashboard')} onError={setError} />
          </>
        )}

        <div className="mt-6 flex items-center justify-between text-sm text-neutral-600">
          <Link to="/" className="font-semibold text-brand-600 hover:underline">
            Back to home
          </Link>
          <Link to="/signup" className="font-semibold text-brand-600 hover:underline">
            Create an account
          </Link>
        </div>
        <p className="mt-3 text-center text-xs font-medium text-neutral-400">
          Demo: demo@resumeblue.com / demo123
        </p>
      </div>
    </div>
  )
}
