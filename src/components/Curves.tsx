// Decorative shapes that echo the long, tapered strokes of the eye logo.

/** Lets the notice at the top flow into the page below it. */
export function NoticeEdge() {
  return (
    <svg className="notice-edge" viewBox="0 0 400 40" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 0H400V6C330 0 290 14 220 26C140 40 60 36 0 12Z" />
    </svg>
  );
}

export function WelcomeWaves() {
  return (
    <svg
      className="welcome-waves"
      viewBox="0 0 400 140"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path className="ribbon" d="M-20 44C70 -14 170 112 420 18C200 140 90 22 -20 44Z" />
      <path d="M-20 74C80 34 180 142 420 52V141H-20Z" />
    </svg>
  );
}
