import { apiFetch, clearToken, setToken } from '../lib/api'

export interface AuthUser {
  id: string
  email: string
  name: string
  plan: string
  credits: number
  uploadsUsed: number
  linkedinImportsUsed: number
}

const USER_KEY = 'resume-blue-user'

export function getStoredUser(): AuthUser | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(USER_KEY)
    return raw ? (JSON.parse(raw) as AuthUser) : null
  } catch {
    return null
  }
}

function setStoredUser(user: AuthUser) {
  window.localStorage.setItem(USER_KEY, JSON.stringify(user))
}

export function clearStoredUser() {
  window.localStorage.removeItem(USER_KEY)
  clearToken()
}

export type AuthResult = { ok: true; user: AuthUser } | { ok: false; message: string }

export async function signIn(email: string, password: string): Promise<AuthResult> {
  try {
    const result = await apiFetch<{ token: string; user: AuthUser }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })
    setToken(result.token)
    setStoredUser(result.user)
    return { ok: true, user: result.user }
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : 'Sign in failed.' }
  }
}

export async function signUp(email: string, password: string, name: string): Promise<AuthResult> {
  try {
    const result = await apiFetch<{ token: string; user: AuthUser }>('/auth/signup', {
      method: 'POST',
      body: JSON.stringify({ email, password, name }),
    })
    setToken(result.token)
    setStoredUser(result.user)
    return { ok: true, user: result.user }
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : 'Sign up failed.' }
  }
}

export async function signInWithGoogle(credential: string): Promise<AuthResult> {
  try {
    const result = await apiFetch<{ token: string; user: AuthUser }>('/auth/google', {
      method: 'POST',
      body: JSON.stringify({ credential }),
    })
    setToken(result.token)
    setStoredUser(result.user)
    return { ok: true, user: result.user }
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : 'Google sign-in failed.' }
  }
}

// Pulls fresh plan/credits/usage from the server (call after anything that changes them —
// upgrading, consuming a premium-audit credit, using an upload/LinkedIn-import slot — since
// the cached copy in localStorage is only a snapshot from the last sign-in).
export async function refreshUser(): Promise<AuthUser | null> {
  try {
    const result = await apiFetch<{ user: AuthUser }>('/auth/me')
    setStoredUser(result.user)
    return result.user
  } catch {
    clearStoredUser()
    return null
  }
}
