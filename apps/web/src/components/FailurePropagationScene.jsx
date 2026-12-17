import { useState } from "react";
import InfrastructureIllustration from "./InfrastructureIllustration.jsx";

export default function FailurePropagationScene() {
  const [failed, setFailed] = useState(false);

  return (
    <section className="failure-scene" aria-labelledby="failure-scene-label">
      <header className="failure-scene-header">
        <span id="failure-scene-label">ILLUSTRATIVE SCENARIO</span>
        <span className={`failure-scene-state${failed ? " is-failed" : ""}`} aria-live="polite">
          {failed ? "DATABASE UNAVAILABLE" : "SERVICE MAP HEALTHY"}
        </span>
      </header>
      <InfrastructureIllustration failed={failed} />
      <div className="failure-scene-controls">
        <p>
          {failed
            ? "Direct dependencies are amber; downstream services are potential impact, not confirmed failures."
            : "Select the scenario to trace direct and indirect dependencies."}
        </p>
        <button
          className="failure-scene-toggle"
          type="button"
          aria-pressed={failed}
          onClick={() => setFailed((current) => !current)}
        >
          {failed ? "Restore healthy illustration" : "Simulate database failure"}
        </button>
      </div>
      <p className="failure-scene-note">
        Concept illustration only. The persisted, backend-connected workflow is in the interactive demo.
      </p>
    </section>
  );
}
