const SEVERITY_CONFIG = {
  high: { label: 'High', className: 'bg-red-500 text-white' },
  medium: { label: 'Medium', className: 'bg-amber-400 text-black' },
  low: { label: 'Low', className: 'bg-blue-400 text-white' },
} as const

interface IssueCardProps {
  severity: 'low' | 'medium' | 'high'
  description: string
  line?: string
}

export function IssueCard({ severity, description, line }: IssueCardProps) {
  const { label, className } = SEVERITY_CONFIG[severity]

  return (
    <div className="rounded-lg border border-gray-700 bg-gray-800/60 p-3 space-y-2">
      <div className="flex items-center gap-2">
        <span className={`rounded px-2 py-0.5 text-xs font-semibold ${className}`}>
          {label}
        </span>
        {line && (
          <span className="font-mono text-xs text-gray-400 bg-gray-700 rounded px-1.5 py-0.5">
            {line}
          </span>
        )}
      </div>
      <p className="text-sm text-gray-200">{description}</p>
    </div>
  )
}
