export function Marchio({ href }: { href: string }) {
  return (
    <a className="marchio" href={href}>
      <svg viewBox="170 404 710 220" aria-hidden="true">
        <g fill="none" strokeLinecap="round" strokeWidth="88">
          <path d="M214 580H226M338 580H350" stroke="var(--matita)" />
          <path className="tratto" d="M462 580H612" stroke="var(--fresco)" />
        </g>
        <circle
          className="p"
          cx="770"
          cy="514"
          r="110"
          fill="var(--inchiostro)"
        />
      </svg>
      <span>MediFlow</span>
    </a>
  );
}
