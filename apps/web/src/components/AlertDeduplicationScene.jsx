import { useState } from "react";

export default function AlertDeduplicationScene() {
  const [occurrences, setOccurrences] = useState(3);

  return (
    <div className="dedupe-scene">
      <p className="dedupe-scene-label">ILLUSTRATIVE ALERT GROUPING</p>
      <div className="dedupe-visual">
        <ol className="alert-stack" aria-label="Repeated API timeout alerts">
          {[1, 2, 3].map((number) => (
            <li key={number}>
              <span>API timeout</span>
              <small>Repeat {String(number).padStart(2, "0")}</small>
            </li>
          ))}
          {occurrences > 3 && (
            <li className="alert-stack-extra" key={`additional-repeats-${occurrences}`}>
              <span>+ {occurrences - 3} more repeat{occurrences === 4 ? "" : "s"}</span>
            </li>
          )}
        </ol>
        <span className="dedupe-arrow" aria-hidden="true">→</span>
        <div className="incident-record incident-record-updated" key={occurrences} aria-live="polite">
          <span className="incident-record-mark" aria-hidden="true" />
          <strong>1 active incident</strong>
          <span>{occurrences} alert occurrences</span>
          <small>One service · one fingerprint</small>
        </div>
      </div>
      <button
        className="dedupe-add-alert"
        type="button"
        onClick={() => setOccurrences((current) => current + 1)}
      >
        Add an illustrative repeat alert
      </button>
      <p className="dedupe-scene-note" aria-live="polite">
        One active incident remains. Example interaction only; this is not live product data.
      </p>
    </div>
  );
}
