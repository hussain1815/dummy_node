export function FlowBackground() {
  return (
    <div className="flow-bg" aria-hidden>
      <svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="flowGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%"  stopColor="#18B6C6" stopOpacity="0" />
            <stop offset="50%" stopColor="#18B6C6" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#08777C" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="flowGrad2" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%"  stopColor="#08777C" stopOpacity="0" />
            <stop offset="50%" stopColor="#08777C" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#18B6C6" stopOpacity="0" />
          </linearGradient>
        </defs>
        {Array.from({ length: 7 }).map((_, i) => (
          <path
            key={i}
            className="flow-line"
            d={`M -50 ${80 + i * 70} C 200 ${20 + i * 60}, 600 ${160 + i * 40}, 850 ${100 + i * 60}`}
            fill="none"
            stroke={i % 2 === 0 ? 'url(#flowGrad)' : 'url(#flowGrad2)'}
            strokeWidth="1.2"
            style={{ animationDelay: `${i * -1.3}s` }}
          />
        ))}
      </svg>
    </div>
  );
}
