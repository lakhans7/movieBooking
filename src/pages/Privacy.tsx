import { ContentPage } from '../components/layout/ContentPage'

export function Privacy() {
  return (
    <ContentPage title="Privacy Policy" subtitle="Last updated September 2026">
      <p>
        This policy explains what ResumeBlue collects, why, and how it's stored. We've kept it
        short and specific rather than filling it with boilerplate.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li>Account info: your name, email address, and a securely hashed password (we never store your actual password).</li>
        <li>Resume content you create or upload: personal details, work history, education, skills, and any photo you add.</li>
        <li>Basic usage data needed to enforce plan limits (e.g. how many uploads or LinkedIn imports you've used this month).</li>
      </ul>

      <h2>How AI features work</h2>
      <p>
        When you use "Get AI suggestions," "Check ATS Score," or the automatic resume optimizer,
        the relevant resume text is sent to our server, which forwards it to our AI provider
        (Groq) to generate a response. That text is used only to generate your result — it is not
        used to train models, and it is not shared with anyone else.
      </p>

      <h2>What we don't do</h2>
      <ul>
        <li>We don't sell your data to third parties.</li>
        <li>We don't share your resume content with employers, recruiters, or anyone else without your action (e.g. downloading and sending it yourself).</li>
      </ul>

      <h2>Where your data lives</h2>
      <p>
        Your account and resumes are stored in our database, tied to your account only. You can
        delete individual resumes at any time from your dashboard. To request full account
        deletion, contact us (see the Contact page).
      </p>

      <h2>Questions</h2>
      <p>If anything here is unclear, reach out — see the Contact page for how.</p>
    </ContentPage>
  )
}
