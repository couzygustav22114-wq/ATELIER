/**
 * First beat of the opening (after the owner's reference video, played once):
 * a glowing ring draws itself up from the bottom, a drop of light pulls out
 * of its lower edge like liquid and rises to the centre, then the ring turns
 * away in 3D and dissolves until only the dot is left, which sinks and goes
 * out. The liquid neck comes from a "goo" filter (blur + alpha threshold) over
 * the ring and five moving blobs (a drop with a stem that stretches, pinches
 * off and falls back). Timing lives in redesign.css (.iorb*); the
 * last animation is "iorb-out", which IntroOverlay waits for.
 */
export function IntroOrb() {
  return (
    <div className="iorb" aria-hidden>
      <span className="iorb__lens" />
      <svg className="iorb__ring" viewBox="-100 -100 200 200" focusable="false">
        <defs>
          <filter id="iorb-goo" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="4" result="blur" />
            <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -8" />
          </filter>
        </defs>
        <g filter="url(#iorb-goo)">
          <circle className="iorb__track" cx="0" cy="0" r="78" pathLength={100} />
          <circle className="iorb__blob iorb__blob--s4" cx="0" cy="78" r="0" />
          <circle className="iorb__blob iorb__blob--s3" cx="0" cy="78" r="0" />
          <circle className="iorb__blob iorb__blob--s2" cx="0" cy="78" r="0" />
          <circle className="iorb__blob iorb__blob--s1" cx="0" cy="78" r="0" />
          <circle className="iorb__blob iorb__blob--lead" cx="0" cy="78" r="0" />
        </g>
      </svg>
      <svg className="iorb__core" viewBox="-100 -100 200 200" focusable="false">
        <circle className="iorb__halo" cx="0" cy="0" r="20" />
        <circle className="iorb__dot" cx="0" cy="0" r="12" />
      </svg>
    </div>
  );
}
