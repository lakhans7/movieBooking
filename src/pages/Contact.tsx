import { ContentPage } from '../components/layout/ContentPage'

export function Contact() {
  return (
    <ContentPage title="Contact us" subtitle="We're a small early-access team — real humans read this.">
      <p>
        Questions about your account, a bug you've run into, or a data deletion request — email
        us and we'll get back to you.
      </p>
      <p>
        <a href="mailto:support@resumeblue.io" className="font-bold text-brand-600 hover:underline">
          support@resumeblue.io
        </a>
      </p>
      <p className="text-neutral-500">
        We aim to respond within 2 business days. For account-specific issues, include the email
        address you signed up with.
      </p>
    </ContentPage>
  )
}
