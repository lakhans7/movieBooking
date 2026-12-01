import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Accordion } from '../components/ui/Accordion'
import { Button } from '../components/ui/Button'
import { CheckIcon, ZapIcon } from '../components/ui/Icons'
import { Pill } from '../components/ui/Pill'
import { comparisonRows, faqs, pricingPlans } from '../data/pricing'
import { upgradePlan } from '../lib/billing'
import { getStoredUser, refreshUser } from '../store/authStore'

const paymentMethods = ['Amex', 'PayPal', 'Apple Pay', 'Google Pay', 'Mastercard', 'Visa', 'Discover']

export function Pricing() {
  const navigate = useNavigate()
  const [pendingPlan, setPendingPlan] = useState('')
  const [confirmedPlan, setConfirmedPlan] = useState('')
  const [error, setError] = useState('')

  const handleChoosePlan = async (planName: string) => {
    setError('')
    if (!getStoredUser()) {
      navigate(`/signup?plan=${planName.toLowerCase()}`)
      return
    }
    setPendingPlan(planName)
    try {
      await upgradePlan(planName.toLowerCase())
      await refreshUser()
      setConfirmedPlan(planName)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update your plan right now.')
    } finally {
      setPendingPlan('')
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-6 py-16">
      <div className="text-center">
        <div className="flex justify-center">
          <Pill tone="brand">
            <ZapIcon className="h-4 w-4" /> Pricing
          </Pill>
        </div>
        <h1 className="mt-6 text-3xl font-black uppercase text-black sm:text-5xl">
          Choose the plan that fits your job search
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-neutral-600">
          New Premium Credits work — 1 Premium Credit = 1 use of Job Resume Tailor, Smart
          Resume Generator or Complete Resume Audit. Use your credits however you want.
        </p>
      </div>

      <div className="mt-14 grid gap-6 lg:grid-cols-5">
        {pricingPlans.map((plan) => (
          <div
            key={plan.name}
            className="relative flex flex-col overflow-hidden rounded-2xl border-2 border-black bg-white shadow-[5px_5px_0_0_#000]"
          >
            <div className="flex items-center justify-between gap-2 bg-black px-5 py-5 text-white">
              <h3 className="text-lg font-bold">{plan.name}</h3>
              {plan.badge && (
                <span className="rounded-full bg-brand-400 px-2.5 py-1 text-[9px] font-bold uppercase leading-none text-black">
                  {plan.badge}
                </span>
              )}
            </div>
            <div className="flex flex-1 flex-col px-5 py-6">
              <p className="text-3xl font-black text-black">
                {plan.price}
                <span className="text-sm font-medium text-neutral-500">/mo</span>
              </p>
              <span className="mt-3 inline-block w-fit rounded-full bg-brand-100 px-3 py-1 text-[11px] font-bold uppercase text-brand-700">
                {plan.credits}
              </span>
              <p className="mt-4 text-xs font-bold uppercase tracking-wide text-neutral-500">
                {plan.name === 'Basic' ? 'Core toolkit' : 'Included premium suite'}
              </p>
              <p className="mt-1 text-xs text-neutral-600">{plan.toolkit}</p>
              <ul className="mt-4 flex-1 space-y-2.5">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-xs text-neutral-700">
                    <CheckIcon className="mt-0.5 h-4 w-4 flex-none text-brand-500" />
                    {f}
                  </li>
                ))}
              </ul>
              <Button
                variant={plan.badge ? 'primary' : 'dark'}
                className="mt-6 w-full"
                onClick={() => void handleChoosePlan(plan.name)}
                disabled={pendingPlan === plan.name}
              >
                {pendingPlan === plan.name
                  ? 'Updating…'
                  : confirmedPlan === plan.name
                    ? 'Plan active ✓'
                    : 'Choose plan'}
              </Button>
            </div>
          </div>
        ))}
      </div>
      {error && (
        <p className="mx-auto mt-4 max-w-md rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-center text-sm text-red-700">
          {error}
        </p>
      )}
      <p className="mx-auto mt-4 max-w-2xl text-center text-xs text-neutral-500">
        Early access: choosing a plan updates your account instantly with no charge — see our{' '}
        <Link to="/terms" className="underline">
          Terms of Service
        </Link>{' '}
        for details on billing status.
      </p>

      <div className="mt-24">
        <p className="text-center text-xs font-bold uppercase tracking-wide text-brand-500">
          No fine print.
        </p>
        <h2 className="mt-2 text-center text-2xl font-black uppercase text-black sm:text-3xl">
          Compare every difference.
        </h2>
        <p className="mx-auto mt-2 max-w-xl text-center text-sm text-neutral-600">
          Credits first, templates second, usage limits third. Everything else easy to scan.
        </p>

        <div className="mt-10 overflow-x-auto">
          <table className="w-full min-w-[720px] border-separate border-spacing-0 text-sm">
            <thead>
              <tr>
                <th className="sticky left-0 bg-white p-3 text-left font-bold text-black">
                  Plan feature
                </th>
                {pricingPlans.map((p) => (
                  <th key={p.name} className="p-3 text-center font-bold text-black">
                    {p.name}
                    <div className="text-xs font-normal text-neutral-500">{p.price}/mo</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {comparisonRows.map((row, i) => (
                <tr key={row.label} className={i % 2 === 0 ? 'bg-neutral-50' : 'bg-white'}>
                  <td className="sticky left-0 whitespace-nowrap p-3 font-medium text-black" style={{ background: 'inherit' }}>
                    {row.label}
                  </td>
                  {row.values.map((v, idx) => (
                    <td key={idx} className="p-3 text-center text-neutral-700">
                      {typeof v === 'boolean' ? (
                        v ? (
                          <CheckIcon className="mx-auto h-4 w-4 text-brand-500" />
                        ) : (
                          <span className="text-neutral-300">—</span>
                        )
                      ) : (
                        v
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="mt-16 flex flex-wrap items-center justify-center gap-3">
        {paymentMethods.map((m) => (
          <span
            key={m}
            className="rounded-lg border border-neutral-200 px-4 py-2 text-xs font-semibold text-neutral-600"
          >
            {m}
          </span>
        ))}
      </div>

      <div className="mx-auto mt-24 max-w-3xl">
        <h2 className="text-center text-2xl font-black uppercase text-black sm:text-3xl">
          Frequently Asked Questions
        </h2>
        <div className="mt-8">
          <Accordion items={faqs} />
        </div>
      </div>
    </div>
  )
}
