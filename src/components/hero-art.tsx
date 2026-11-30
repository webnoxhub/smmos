// Animated illustration for the home page: a planner card, floating post chips and a paper plane on a path.
export function HeroArt() {
  const cell = (x: number, y: number, c: string, d = 0) => (
    <rect key={`${x}-${y}`} x={x} y={y} width="26" height="20" rx="6" fill={c} className="art-pulse" style={{ animationDelay: `${d}s` }} />
  );
  const muted = "color-mix(in srgb, var(--muted) 18%, transparent)";
  return (
    <svg viewBox="0 0 520 440" className="h-auto w-full overflow-visible" role="img" aria-label="A content calendar with posts moving to social platforms">
      <defs>
        <linearGradient id="ha-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#6366F1" /><stop offset="1" stopColor="#7C3AED" /></linearGradient>
        <filter id="ha-blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="28" /></filter>
        <filter id="ha-shadow" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="10" stdDeviation="14" floodColor="#4F46E5" floodOpacity=".18" /></filter>
        <path id="ha-path" d="M150 330 C 210 250, 300 300, 350 190 S 430 110, 440 80" />
      </defs>

      <g filter="url(#ha-blur)">
        <circle cx="130" cy="120" r="90" fill="#6366F1" opacity=".35" className="art-drift" />
        <circle cx="410" cy="330" r="100" fill="#7C3AED" opacity=".28" className="art-drift" style={{ animationDelay: "-5s" }} />
        <circle cx="400" cy="90" r="60" fill="#2563EB" opacity=".22" className="art-drift" style={{ animationDelay: "-8s" }} />
      </g>

      <use href="#ha-path" fill="none" stroke="#6366F1" strokeWidth="2" strokeLinecap="round" className="art-dash" opacity=".55" />

      <g className="art-float" filter="url(#ha-shadow)">
        <rect x="90" y="120" width="300" height="230" rx="22" style={{ fill: "var(--card)", stroke: "var(--border)" }} />
        <rect x="90" y="120" width="300" height="48" rx="22" fill="url(#ha-g)" />
        <rect x="90" y="146" width="300" height="22" fill="url(#ha-g)" />
        <circle cx="114" cy="144" r="5" fill="#fff" opacity=".8" /><circle cx="132" cy="144" r="5" fill="#fff" opacity=".5" /><circle cx="150" cy="144" r="5" fill="#fff" opacity=".3" />
        <rect x="290" y="138" width="76" height="12" rx="6" fill="#fff" opacity=".35" />
        {[0, 1, 2, 3].map((r) => [0, 1, 2, 3, 4, 5, 6].map((c) => {
          const x = 108 + c * 38, y = 186 + r * 36;
          const key = r * 7 + c;
          if (key === 4) return cell(x, y, "#2563EB", 0.2);
          if (key === 9) return cell(x, y, "#16A34A", 0.9);
          if (key === 12) return cell(x, y, "#D97706", 1.5);
          if (key === 17) return cell(x, y, "#2563EB", 2.1);
          if (key === 23) return cell(x, y, "#16A34A", 0.5);
          return <rect key={key} x={x} y={y} width="26" height="20" rx="6" fill={muted} />;
        }))}
      </g>

      <g className="art-float-b" filter="url(#ha-shadow)">
        <rect x="360" y="52" width="130" height="58" rx="16" style={{ fill: "var(--card)", stroke: "var(--border)" }} />
        <circle cx="386" cy="81" r="14" fill="#2563EB" opacity=".15" /><path d="m380 81 5 5 9-10" stroke="#2563EB" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="408" y="70" width="60" height="9" rx="4.5" style={{ fill: "var(--foreground)" }} opacity=".75" />
        <rect x="408" y="86" width="40" height="7" rx="3.5" fill={muted} />
      </g>

      <g className="art-float-c" filter="url(#ha-shadow)">
        <rect x="26" y="262" width="138" height="58" rx="16" style={{ fill: "var(--card)", stroke: "var(--border)" }} />
        <circle cx="52" cy="291" r="14" fill="#16A34A" opacity=".16" /><circle cx="52" cy="291" r="6" fill="#16A34A" />
        <rect x="74" y="280" width="64" height="9" rx="4.5" style={{ fill: "var(--foreground)" }} opacity=".75" />
        <rect x="74" y="296" width="44" height="7" rx="3.5" fill={muted} />
      </g>

      <g className="art-float" filter="url(#ha-shadow)" style={{ animationDelay: "-3s" }}>
        <rect x="340" y="318" width="150" height="62" rx="16" style={{ fill: "var(--card)", stroke: "var(--border)" }} />
        <path d="m366 336 3.4 7.2 7.6.9-5.6 5.2 1.5 7.5-6.9-3.8-6.9 3.8 1.5-7.5-5.6-5.2 7.6-.9z" fill="#7C3AED" transform="translate(2 -4) scale(.9)" />
        <rect x="392" y="332" width="76" height="9" rx="4.5" style={{ fill: "var(--foreground)" }} opacity=".75" />
        <rect x="392" y="348" width="52" height="7" rx="3.5" fill={muted} />
      </g>

      <g>
        <path d="M-12 8 14 0 -2 -9 -4 -1z" fill="url(#ha-g)" stroke="#fff" strokeWidth="1.5" strokeLinejoin="round" />
        <animateMotion dur="6s" repeatCount="indefinite" rotate="auto"><mpath href="#ha-path" /></animateMotion>
      </g>
    </svg>
  );
}
