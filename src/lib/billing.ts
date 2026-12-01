import { apiFetch } from './api'
import type { AuthUser } from '../store/authStore'

// NOT a real payment flow yet — see Terms of Service. This calls the API's sandbox upgrade
// endpoint, which changes the account's plan/credits immediately with no payment collected.
// It exists so plan-based feature gating is real and demoable end-to-end while a real
// payment processor integration is pending.
export async function upgradePlan(plan: string): Promise<AuthUser> {
  const result = await apiFetch<{ user: AuthUser; sandbox: true }>('/billing/upgrade', {
    method: 'POST',
    body: JSON.stringify({ plan }),
  })
  return result.user
}

// Enforces the plan's monthly upload/LinkedIn-import limits server-side — throws (with a
// human-readable message) if the account is out of quota for the month.
export async function consumeUsage(kind: 'upload' | 'linkedin-import'): Promise<void> {
  await apiFetch(`/billing/usage/${kind}`, { method: 'POST' })
}
