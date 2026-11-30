/**
 * Logo « Hub » : une plateforme centrale et quatre nœuds, comme la tour de contrôle et ses quatre espaces.
 * Même tracé que public/favicon.svg et les icônes d'application.
 */
export const LogoMark = ({ size = 32, title }: { size?: number; title?: string }) => (
  <svg viewBox="0 0 120 120" width={size} height={size} role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true} className="shrink-0">
    <rect width="120" height="120" rx="27" fill="rgb(var(--surface-2))" stroke="rgb(var(--line) / 0.1)" strokeWidth="2" />
    <svg x="16" y="16" width="88" height="88" viewBox="0 0 64 64">
      <path d="M15 15L24.5 24.5M49 15L39.5 24.5M49 49L39.5 39.5M15 49L24.5 39.5" stroke="rgb(var(--accent))" strokeWidth="2.6" strokeLinecap="round" opacity=".55" />
      <polygon points="32,19 43.3,25.5 43.3,38.5 32,45 20.7,38.5 20.7,25.5" fill="none" stroke="rgb(var(--accent))" strokeWidth="3.4" strokeLinejoin="round" />
      <polygon points="32,25.5 37.5,32 32,38.5 26.5,32" fill="rgb(var(--accent))" />
      <g fill="rgb(var(--ink))">
        <circle cx="13" cy="13" r="4.4" />
        <circle cx="51" cy="13" r="4.4" />
        <circle cx="51" cy="51" r="4.4" />
        <circle cx="13" cy="51" r="4.4" />
      </g>
    </svg>
  </svg>
);
