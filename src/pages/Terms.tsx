import { ContentPage } from '../components/layout/ContentPage'

export function Terms() {
  return (
    <ContentPage title="Terms of Service" subtitle="Last updated September 2026">
      <p>By creating an account and using ResumeBlue, you agree to the terms below.</p>

      <h2>Your account</h2>
      <p>
        You're responsible for keeping your login credentials secure and for the accuracy of the
        information on resumes you create. You must be at least 16 years old to use ResumeBlue.
      </p>

      <h2>Plans and billing</h2>
      <p>
        ResumeBlue is currently in early access. Plan upgrades on the Pricing page change your
        account's feature limits immediately, but real payment collection is not yet live —
        no card is charged. Once billing is enabled, this section will be updated with real
        payment, renewal, and cancellation terms before any charge is made.
      </p>

      <h2>Acceptable use</h2>
      <ul>
        <li>Don't use ResumeBlue to create fraudulent or misleading credentials.</li>
        <li>Don't attempt to bypass plan limits, extract other users' data, or abuse the AI features (e.g. automated bulk requests).</li>
        <li>Don't upload content you don't have the right to use.</li>
      </ul>

      <h2>Your content</h2>
      <p>
        You own what you create on ResumeBlue. We only use your resume content to provide the
        service to you (rendering, exporting, and the AI features you explicitly trigger).
      </p>

      <h2>Service availability</h2>
      <p>
        ResumeBlue is provided "as is" during this early-access period. Features — especially
        AI-powered ones that depend on a third-party provider — may occasionally be unavailable.
      </p>

      <h2>Changes</h2>
      <p>We may update these terms as the product evolves. Material changes will be reflected here with an updated date.</p>
    </ContentPage>
  )
}
