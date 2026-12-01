import { useEffect, useRef, useState } from 'react'
import { signInWithGoogle } from '../../store/authStore'

// Google Identity Services loads its script async (see index.html) and attaches itself to
// `window.google` — there's no official first-party TS package for this, so the minimal shape
// we actually call is declared by hand here rather than pulling in a whole types dependency.
declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: { client_id: string; callback: (response: { credential: string }) => void }) => void
          renderButton: (parent: HTMLElement, options: Record<string, unknown>) => void
        }
      }
    }
  }
}

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined

export const isGoogleSignInConfigured = Boolean(CLIENT_ID)

export function GoogleSignInButton({
  onSuccess,
  onError,
}: {
  onSuccess: () => void
  onError: (message: string) => void
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [scriptReady, setScriptReady] = useState(false)

  useEffect(() => {
    if (!CLIENT_ID) return
    if (window.google) {
      setScriptReady(true)
      return
    }
    // The GSI <script> tag is async/deferred, so it may not have finished loading yet — poll
    // briefly rather than assuming it's ready by the time this component mounts.
    const interval = window.setInterval(() => {
      if (window.google) {
        setScriptReady(true)
        window.clearInterval(interval)
      }
    }, 100)
    const timeout = window.setTimeout(() => window.clearInterval(interval), 5000)
    return () => {
      window.clearInterval(interval)
      window.clearTimeout(timeout)
    }
  }, [])

  useEffect(() => {
    if (!scriptReady || !CLIENT_ID || !containerRef.current || !window.google) return

    window.google.accounts.id.initialize({
      client_id: CLIENT_ID,
      callback: async (response) => {
        const result = await signInWithGoogle(response.credential)
        if (!result.ok) {
          onError(result.message)
          return
        }
        onSuccess()
      },
    })
    window.google.accounts.id.renderButton(containerRef.current, {
      theme: 'outline',
      size: 'large',
      width: 360,
      text: 'continue_with',
    })
  }, [scriptReady, onError, onSuccess])

  if (!CLIENT_ID) return null

  return <div ref={containerRef} className="flex justify-center" />
}
