import InfrastructureIllustration from "../components/InfrastructureIllustration.jsx";
import OpsLensMark from "../components/OpsLensMark.jsx";
import FailurePropagationScene from "../components/FailurePropagationScene.jsx";
import AlertDeduplicationScene from "../components/AlertDeduplicationScene.jsx";

const documentation = [
  {
    label: "Architecture",
    href: "https://github.com/Saishashank2425/opslens/blob/main/docs/architecture.md",
  },
  {
    label: "API reference",
    href: "https://github.com/Saishashank2425/opslens/blob/main/docs/api-reference.md",
  },
  {
    label: "Testing guide",
    href: "https://github.com/Saishashank2425/opslens/blob/main/docs/testing.md",
  },
  {
    label: "Developer guide",
    href: "https://github.com/Saishashank2425/opslens/blob/main/docs/developer-guide.md",
  },
];

export default function MarketingPage() {
  return (
    <div className="marketing-site">
      <header className="marketing-header">
        <a className="marketing-brand" href="/" aria-label="OpsLens home">
          <OpsLensMark />
          <span>OpsLens</span>
        </a>
        <nav className="marketing-nav" aria-label="Main navigation">
          <a href="#product">Product</a>
          <a href="#solutions">Solutions</a>
          <a href="#how-it-works">How it works</a>
          <a href="#documentation">Documentation</a>
          <a href="#about">About</a>
        </nav>
        <div className="marketing-actions">
          <a className="marketing-signin" href="/signin">Sign in</a>
          <a className="button button-marketing-primary" href="/app?view=demo">
            Launch demo
          </a>
        </div>
        <details className="mobile-menu">
          <summary aria-label="Open navigation menu">
            <span />
            <span />
            <span />
          </summary>
          <nav aria-label="Mobile navigation">
            <a href="#product">Product</a>
            <a href="#solutions">Solutions</a>
            <a href="#how-it-works">How it works</a>
            <a href="#documentation">Documentation</a>
          <a href="#about">About</a>
            <a href="/signin">Sign in</a>
            <a className="button button-marketing-primary" href="/app?view=demo">
              Launch demo
            </a>
          </nav>
        </details>
      </header>

      <main>
        <section className="marketing-hero" id="product">
          <div className="marketing-hero-copy">
            <p className="marketing-kicker">Detect. Understand. Resolve.</p>
            <h1>Understand <em>infrastructure failures</em> before they spread.</h1>
            <p className="marketing-lede">
              Visualize service dependencies, understand incident impact and recover
              with guided remediation from a single workspace.
            </p>
            <div className="marketing-hero-actions">
              <a className="button button-marketing-primary" href="/app?view=demo">
                Explore interactive demo <span aria-hidden="true">→</span>
              </a>
              <a className="marketing-text-link" href="#how-it-works">
                See how it works <span aria-hidden="true">↓</span>
              </a>
            </div>
            <p className="marketing-hero-note">
              No account or cloud credentials required. Every recovery action is simulated.
            </p>
          </div>
          <div className="marketing-hero-art">
            <div className="art-caption"><span>DEPENDENCY MAP</span><span>DEMO ENVIRONMENT</span></div>
            <InfrastructureIllustration />
          </div>
        </section>

        <section className="marketing-story marketing-story-impact" aria-labelledby="impact-title">
          <div className="story-copy">
            <p className="marketing-kicker">01 / SERVICE IMPACT</p>
            <h2 id="impact-title">One failure. Multiple consequences.</h2>
            <p>
              When a shared database becomes unavailable, the first alert is only
              the beginning. OpsLens traces registered dependencies to show which
              services could be affected, and how far the impact may travel.
            </p>
            <a className="marketing-text-link" href="/app?view=demo">
              Trace an impact path <span aria-hidden="true">→</span>
            </a>
          </div>
          <div className="story-visual story-visual-impact">
            <FailurePropagationScene />
            <div className="impact-key">
              <span><i className="key-failed" />Failed service</span>
              <span><i className="key-direct" />Direct dependency</span>
              <span><i className="key-potential" />Potential downstream impact</span>
            </div>
          </div>
        </section>

        <section className="marketing-story marketing-story-map" aria-labelledby="map-title">
          <div className="story-visual map-explainer">
            <div className="map-path-label">CHECKOUT REQUEST</div>
            <div className="map-path">
              <span className="map-node">Storefront</span>
              <span className="map-connector" aria-hidden="true" />
              <span className="map-node">Checkout API</span>
              <span className="map-connector" aria-hidden="true" />
              <span className="map-node map-node-dependency">Database</span>
            </div>
            <p>Each connection represents a dependency your team has registered.</p>
          </div>
          <div className="story-copy">
            <p className="marketing-kicker">02 / SERVICE CONTEXT</p>
            <h2 id="map-title">See how your infrastructure connects.</h2>
            <p>
              A readable service map turns undocumented assumptions into
              explicit relationships. Direct and indirect dependencies make
              triage faster without claiming that a potential impact is a
              confirmed outage.
            </p>
            <p className="story-technical-note">
              OpsLens uses breadth-first traversal to report downstream services by shortest dependency depth.
            </p>
            <a className="marketing-text-link" href="/app">
              Open the service catalog <span aria-hidden="true">→</span>
            </a>
          </div>
        </section>

        <section className="dedupe-section" aria-labelledby="dedupe-title">
          <div className="dedupe-copy">
            <p className="marketing-kicker">03 / ALERT CONSOLIDATION</p>
            <h2 id="dedupe-title">Focus on incidents, not repeated alerts.</h2>
            <p>
              Stable, service-scoped fingerprints group recurring active alerts
              into one incident. Responders see the occurrence count and each
              repeat in the timeline, rather than triaging identical reports
              as separate work.
            </p>
          </div>
          <AlertDeduplicationScene />
        </section>

        <section className="recovery-section" id="how-it-works" aria-labelledby="recovery-title">
          <div className="recovery-heading">
            <p className="marketing-kicker">04 / GUIDED RECOVERY</p>
            <h2 id="recovery-title">From detection to recovery.</h2>
            <p>
              OpsLens recommends a predefined playbook. A person reviews and
              approves it. Execution and health verification remain simulated
              in this local assessment build.
            </p>
          </div>
          <ol className="recovery-flow">
            {["Detect", "Analyze", "Recommend", "Approve", "Execute", "Verify", "Resolve"].map(
              (step, index) => (
                <li key={step}>
                  <span>{String(index + 1).padStart(2, "0")}</span>
                  <strong>{step}</strong>
                  {index < 6 && <i aria-hidden="true" />}
                </li>
              ),
            )}
          </ol>
          <p className="simulation-disclaimer">
            The recommendation comes from predefined rules. Execution is recorded in the demo only; no infrastructure is modified.
          </p>
        </section>

        <section className="solutions-section" id="solutions" aria-labelledby="solutions-title">
          <div className="solutions-heading">
            <p className="marketing-kicker">05 / WHO IT HELPS</p>
            <h2 id="solutions-title">Infrastructure clarity for the teams that need it.</h2>
          </div>
          <div className="solutions-list">
            <article>
              <span>01</span>
              <div><h3>Support engineers</h3><p>Connect an alert to the services and teams that may be affected.</p></div>
            </article>
            <article>
              <span>02</span>
              <div><h3>Junior DevOps engineers</h3><p>Follow a visible investigation path and review recovery steps before acting.</p></div>
            </article>
            <article>
              <span>03</span>
              <div><h3>Small engineering teams</h3><p>Keep service relationships, incident history and response metrics in one place.</p></div>
            </article>
            <article>
              <span>04</span>
              <div><h3>Operations managers</h3><p>Translate technical dependencies into a clear view of what may be affected and what is still unknown.</p></div>
            </article>
          </div>
        </section>

        <section className="demo-invitation" id="experience" aria-labelledby="demo-title">
          <div>
            <p className="marketing-kicker">06 / EXPERIENCE OPSLENS</p>
            <h2 id="demo-title">Know what failed. Understand what&apos;s affected. Take the next step.</h2>
            <p>
              Walk through an e-commerce incident, observe the blast radius,
              consolidate a duplicate alert and test a simulated recovery.
              The demo writes only to its isolated demo records.
            </p>
          </div>
          <a className="button button-marketing-primary" href="/app?view=demo">
            Launch the interactive demo <span aria-hidden="true">→</span>
          </a>
        </section>

        <section className="documentation-section" id="documentation" aria-labelledby="docs-title">
          <div>
            <p className="marketing-kicker">ENGINEERING NOTES</p>
            <h2 id="docs-title">Built to be read as well as used.</h2>
          </div>
          <nav aria-label="Product documentation">
            {documentation.map((item) => (
              <a href={item.href} key={item.href}>{item.label}<span aria-hidden="true">↗</span></a>
            ))}
          </nav>
        </section>
        <section className="documentation-section" id="about">
          <div className="story-copy">
            <p className="marketing-kicker">ABOUT OPSLENS</p>
            <h2>Built by Anthadupula Sai Shashank</h2>
            <p>I’m a computer science student at JNTUH, Hyderabad. I built OpsLens to help small teams trace failures across services and practice recovery safely.</p>
          </div>
        </section>
      </main>

      <footer className="marketing-footer">
        <a className="marketing-brand" href="/" aria-label="OpsLens home">
          <OpsLensMark compact />
          <span>OpsLens</span>
        </a>
        <span>Detect. Understand. Resolve.</span>
        <nav className="marketing-footer-nav" aria-label="Footer navigation">
          <a href="#product">Product</a>
          <a href="#solutions">Solutions</a>
          <a href="#documentation">Documentation</a>
          <a href="#about">About</a>
          <a href="/app?view=demo">Launch demo</a>
          <a href="/signin">Sign in</a>
        </nav>
        <span>Independent assessment project · Simulated demo only</span>
      </footer>
    </div>
  );
}
