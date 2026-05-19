interface ScoreGaugeProps {
  score: number
}

export function ScoreGauge({ score }: ScoreGaugeProps) {
  const radius = 45
  const circumference = 2 * Math.PI * radius
  const offset = circumference * (1 - score / 10)
  const stroke = score < 4 ? '#ef4444' : score <= 7 ? '#facc15' : '#22c55e'

  return (
    <div className="flex flex-col items-center gap-2">
      <svg width="120" height="120" viewBox="0 0 120 120">
        <circle
          cx="60" cy="60" r={radius}
          fill="none"
          stroke="#374151"
          strokeWidth="10"
        />
        <circle
          cx="60" cy="60" r={radius}
          fill="none"
          stroke={stroke}
          strokeWidth="10"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform="rotate(-90 60 60)"
          style={{ transition: 'stroke-dashoffset 0.5s ease' }}
        />
        <text
          x="60" y="60"
          textAnchor="middle"
          dominantBaseline="central"
          fill="white"
          fontSize="22"
          fontWeight="bold"
        >
          {score % 1 === 0 ? score.toString() : score.toFixed(1)}
        </text>
      </svg>
      <span className="text-sm text-gray-400">Quality Score</span>
    </div>
  )
}
