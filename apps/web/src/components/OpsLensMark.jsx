export default function OpsLensMark({ compact = false }) {
  return (
    <span className={`opslens-mark${compact ? " opslens-mark-compact" : ""}`}>
      <svg viewBox="0 0 40 40" aria-hidden="true">
        <path d="M7 27.5V12.5L20 5l13 7.5v15L20 35 7 27.5Z" />
        <circle cx="20" cy="20" r="7" />
        <path d="M25 25l5 5" />
      </svg>
    </span>
  );
}
