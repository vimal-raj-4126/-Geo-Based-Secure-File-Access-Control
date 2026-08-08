export default function WorldGlobe({ className = '', size = 'lg' }) {
  return (
    <div className={`world-globe world-globe-${size} ${className}`} aria-hidden="true">
      <div className="globe-atmosphere" />
      <div className="globe-sphere">
        <div className="globe-grid">
          <span className="meridian m1" />
          <span className="meridian m2" />
          <span className="meridian m3" />
          <span className="meridian m4" />
          <span className="parallel p1" />
          <span className="parallel p2" />
          <span className="parallel p3" />
          <span className="parallel p4" />
          <span className="parallel p5" />
        </div>
        <div className="globe-continents" />
        <span className="globe-glow" />
        <span className="pin pin-a" />
        <span className="pin pin-b" />
        <span className="pin pin-c" />
      </div>
      <div className="orbit orbit-a">
        <span className="sat" />
      </div>
      <div className="orbit orbit-b">
        <span className="sat" />
      </div>
      <svg className="arc-layer" viewBox="0 0 400 400" fill="none">
        <path className="arc arc-1" d="M70 220 C140 80, 260 80, 330 180" />
        <path className="arc arc-2" d="M90 280 C170 330, 260 300, 320 220" />
        <path className="arc arc-3" d="M60 160 C150 210, 250 120, 340 150" />
      </svg>
    </div>
  );
}
