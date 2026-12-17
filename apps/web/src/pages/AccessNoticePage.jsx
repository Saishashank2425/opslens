import OpsLensMark from "../components/OpsLensMark.jsx";

export default function AccessNoticePage({ registration = false }) {
  return (
    <main className="access-page">
      <a className="marketing-brand" href="/" aria-label="OpsLens home">
        <OpsLensMark />
        <span>OpsLens</span>
      </a>
      <section className="access-notice">
        <p className="marketing-kicker">ASSESSMENT DEMO</p>
        <h1>{registration ? "Create account" : "Sign in"}</h1>
        <p>
          Account authentication is not configured in this assessment build.
          The interactive demo is available without an account and uses an
          isolated simulated workspace.
        </p>
        <a className="button button-marketing-primary" href="/app?view=demo">
          Continue to demo <span aria-hidden="true">→</span>
        </a>
        <a className="access-back-link" href="/">Back to OpsLens</a>
      </section>
    </main>
  );
}
