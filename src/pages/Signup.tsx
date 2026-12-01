import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { GoogleSignInButton, isGoogleSignInConfigured } from '../components/auth/GoogleSignInButton'
import { Button } from '../components/ui/Button'
import { upgradePlan } from '../lib/billing'
import { signUp } from '../store/authStore'

export function Signup() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const requestedPlan = searchParams.get('plan')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setLoading(true)
    const result = await signUp(email, password, name)

    if (!result.ok) {
      setLoading(false)
      setError(result.message)
      return
    }

    // Completes the "pick a plan on Pricing while signed out" flow: signing up applies the
    // plan they picked instead of silently dropping it and leaving them on Free.
    if (requestedPlan) {
      await upgradePlan(requestedPlan).catch(() => {})
    }
    setLoading(false)
    navigate('/dashboard')
  }

  async function handleGoogleSuccess() {
    if (requestedPlan) {
      await upgradePlan(requestedPlan).catch(() => {})
    }
    navigate('/dashboard')
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--app-bg)] px-6 py-10">
      <div className="w-full max-w-md rounded-3xl border-2 border-black bg-white p-8 shadow-[8px_8px_0_0_rgba(0,0,0,0.12)]">
        <div className="mb-6 text-center">
          <p className="text-xs font-black uppercase tracking-[0.22em] text-brand-600">ResumeBlue</p>
          <h1 className="mt-3 text-3xl font-black text-black">Create your account</h1>
          <p className="mt-2 text-sm text-neutral-600">
            {requestedPlan
              ? `You'll start on the ${requestedPlan} plan.`
              : 'Free to start — upgrade any time to unlock AI tools and premium templates.'}
          </p>
        </div>

        <form className="space-y-4" onSubmit={handleSubmit}>
          <label className="block text-sm font-semibold text-neutral-700">
            <span className="mb-1.5 block">Full name</span>
            <input
              aria-label="Full name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="w-full rounded-xl border border-neutral-300 px-3 py-2.5 text-sm text-black outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-200"
            />
          </label>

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
              placeholder="At least 6 characters"
              className="w-full rounded-xl border border-neutral-300 px-3 py-2.5 text-sm text-black outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-200"
            />
          </label>

          {error ? (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
          ) : null}

          <Button type="submit" className="w-full" size="lg" disabled={loading}>
            {loading ? 'Creating account…' : 'Create account'}
          </Button>
        </form>

        {isGoogleSignInConfigured && (
          <>
            <div className="my-5 flex items-center gap-3 text-xs font-semibold uppercase text-neutral-400">
              <span className="h-px flex-1 bg-neutral-200" />
              or
              <span className="h-px flex-1 bg-neutral-200" />
            </div>
            <GoogleSignInButton onSuccess={handleGoogleSuccess} onError={setError} />
          </>
        )}

        <div className="mt-6 flex items-center justify-between text-sm text-neutral-600">
          <Link to="/" className="font-semibold text-brand-600 hover:underline">
            Back to home
          </Link>
          <Link to="/login" className="font-semibold text-brand-600 hover:underline">
            Already have an account?
          </Link>
        </div>
      </div>
    </div>
  )
}
