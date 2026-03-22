function getColor(score) {
  if (score >= 70) return { stroke: '#22c55e', text: 'text-green-400', bg: 'bg-green-900/30', border: 'border-green-800' }
  if (score >= 40) return { stroke: '#eab308', text: 'text-yellow-400', bg: 'bg-yellow-900/30', border: 'border-yellow-800' }
  return { stroke: '#ef4444', text: 'text-red-400', bg: 'bg-red-900/30', border: 'border-red-800' }
}

function getColorLight(score) {
  if (score >= 70) return { stroke: '#16a34a', text: 'text-green-600', bg: 'bg-green-50', border: 'border-green-200' }
  if (score >= 40) return { stroke: '#ca8a04', text: 'text-yellow-600', bg: 'bg-yellow-50', border: 'border-yellow-200' }
  return { stroke: '#dc2626', text: 'text-red-600', bg: 'bg-red-50', border: 'border-red-200' }
}

const BADGE_COLORS = {
  FILLER_PREAMBLE: { dark: 'bg-purple-900/40 text-purple-300 border-purple-700', light: 'bg-purple-100 text-purple-700 border-purple-200' },
  VERBOSE_INSTRUCTION: { dark: 'bg-orange-900/40 text-orange-300 border-orange-700', light: 'bg-orange-100 text-orange-700 border-orange-200' },
  REPEATED_CONTEXT: { dark: 'bg-blue-900/40 text-blue-300 border-blue-700', light: 'bg-blue-100 text-blue-700 border-blue-200' },
  EXCESSIVE_FORMAT: { dark: 'bg-pink-900/40 text-pink-300 border-pink-700', light: 'bg-pink-100 text-pink-700 border-pink-200' },
  WHITESPACE: { dark: 'bg-gray-800/60 text-gray-300 border-gray-600', light: 'bg-gray-100 text-gray-600 border-gray-300' },
}

export default function EfficiencyMeter({ efficiency }) {
  const isDark = document.body.classList.contains('dark')
  if (!efficiency) return null

  const { score, grade, waste_flags } = efficiency
  const colors = isDark ? getColor(score) : getColorLight(score)

  // SVG arc gauge
  const size = 160
  const strokeWidth = 12
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference - (score / 100) * circumference

  return (
    <div className={`rounded-xl p-5 ${isDark ? 'bg-[#1e293b] border border-[#334155]' : 'bg-white border border-gray-200 shadow-sm'}`}>
      <h3 className={`text-sm font-semibold mb-4 flex items-center gap-2 ${isDark ? 'text-[#94a3b8]' : 'text-gray-500'}`}>
        <span>📊</span> Efficiency Score
      </h3>

      {/* Gauge */}
      <div className="flex justify-center mb-4">
        <div className="relative" style={{ width: size, height: size }}>
          <svg width={size} height={size} className="-rotate-90">
            {/* Background circle */}
            <circle
              cx={size / 2} cy={size / 2} r={radius}
              fill="none"
              stroke={isDark ? '#334155' : '#e2e8f0'}
              strokeWidth={strokeWidth}
            />
            {/* Score arc */}
            <circle
              cx={size / 2} cy={size / 2} r={radius}
              fill="none"
              stroke={colors.stroke}
              strokeWidth={strokeWidth}
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              strokeLinecap="round"
              className="transition-all duration-1000 ease-out"
            />
          </svg>
          {/* Centre text */}
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className={`text-3xl font-bold ${colors.text}`}>{grade}</span>
            <span className={`text-sm ${isDark ? 'text-[#94a3b8]' : 'text-gray-500'}`}>{score}/100</span>
          </div>
        </div>
      </div>

      {/* Waste flags */}
      {waste_flags && waste_flags.length > 0 && (
        <div className="space-y-2.5">
          <h4 className={`text-xs font-semibold uppercase tracking-wide ${isDark ? 'text-[#64748b]' : 'text-gray-400'}`}>
            ⚠ Waste Flags ({waste_flags.length})
          </h4>
          {waste_flags.map((flag, i) => {
            const badgeColor = BADGE_COLORS[flag.type]?.[isDark ? 'dark' : 'light'] || 'bg-gray-700 text-gray-300'
            return (
              <div
                key={i}
                className={`rounded-lg p-3 text-xs ${isDark ? 'bg-[#0f172a] border border-[#334155]' : 'bg-gray-50 border border-gray-200'}`}
              >
                <div className="flex items-center gap-2 mb-1.5">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${badgeColor}`}>
                    {flag.type}
                  </span>
                  <span className={`ml-auto font-mono font-semibold ${isDark ? 'text-red-400' : 'text-red-600'}`}>
                    −{flag.token_cost} tokens
                  </span>
                </div>
                <p className={`mb-1 font-mono ${isDark ? 'text-[#94a3b8]' : 'text-gray-500'}`}>
                  "{flag.matched_text?.slice(0, 100)}{flag.matched_text?.length > 100 ? '…' : ''}"
                </p>
                <p className={isDark ? 'text-indigo-400' : 'text-indigo-600'}>
                  💡 {flag.suggestion}
                </p>
              </div>
            )
          })}
        </div>
      )}

      {waste_flags && waste_flags.length === 0 && (
        <p className={`text-sm text-center ${isDark ? 'text-green-400' : 'text-green-600'}`}>
          ✅ No waste detected — nice and clean!
        </p>
      )}
    </div>
  )
}
