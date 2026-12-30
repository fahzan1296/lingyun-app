import React from 'react';

interface EvalGraphProps {
  evals: number[]; // White POV centipawns per ply (index 0 = startpos)
  currentPly: number;
  onSelectPly: (ply: number) => void;
}

export const EvalGraph: React.FC<EvalGraphProps> = ({
  evals,
  currentPly,
  onSelectPly,
}) => {
  const width = 420;
  const height = 96;
  const midY = height / 2;

  const clampScore = (cp: number) => {
    const c = Math.max(-700, Math.min(700, cp));
    return midY - (c / 700) * (midY - 8);
  };

  if (evals.length <= 1) {
    return (
      <div className="h-24 flex items-center justify-center border border-[#141C24]/10 dark:border-[#F5F1E8]/10 rounded-md text-xs text-[#4E5A67] dark:text-[#B8C0CC]">
        Play or load moves to chart the position evaluation curve.
      </div>
    );
  }

  const maxIdx = Math.max(1, evals.length - 1);
  const points = evals.map((cp, idx) => ({
    x: (idx / maxIdx) * width,
    y: clampScore(cp),
    ply: idx,
    cp,
  }));

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L ${width} ${midY} L 0 ${midY} Z`;

  const activePoint = points[Math.min(currentPly, points.length - 1)];

  return (
    <div className="w-full border border-[#141C24]/10 dark:border-[#F5F1E8]/10 rounded-md bg-[#FCFBF7] dark:bg-[#181B20] overflow-hidden">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-24 block cursor-pointer"
        onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
          const targetPly = Math.round(ratio * maxIdx);
          onSelectPly(targetPly);
        }}
        role="img"
        aria-label="Game evaluation history chart"
      >
        <line
          x1={0}
          y1={midY}
          x2={width}
          y2={midY}
          stroke="currentColor"
          strokeOpacity="0.18"
          strokeDasharray="3 3"
        />
        <path d={areaPath} fill="#B8965A" fillOpacity="0.18" />
        <path
          d={linePath}
          fill="none"
          stroke="#B8965A"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        {activePoint && (
          <>
            <line
              x1={activePoint.x}
              y1={0}
              x2={activePoint.x}
              y2={height}
              stroke="#C83E2B"
              strokeWidth="1"
              strokeOpacity="0.7"
            />
            <circle
              cx={activePoint.x}
              cy={activePoint.y}
              r="3.2"
              fill="#C83E2B"
            />
          </>
        )}
      </svg>
    </div>
  );
};
