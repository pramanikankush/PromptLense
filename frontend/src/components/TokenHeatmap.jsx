import { useState } from 'react'

const BG_COLORS_DARK = {
  1: 'rgba(34, 197, 94, 0.15)',    // green
  2: 'rgba(234, 179, 8, 0.20)',    // yellow
  3: 'rgba(239, 68, 68, 0.20)',    // red
}
const BG_COLORS_LIGHT = {
  1: 'rgba(34, 197, 94, 0.20)',
  2: 'rgba(234, 179, 8, 0.25)',
  3: 'rgba(239, 68, 68, 0.25)',
}

function getColor(tokenCount, isDark) {
  const map = isDark ? BG_COLORS_DARK : BG_COLORS_LIGHT
  if (tokenCount <= 1) return map[1]
  if (tokenCount === 2) return map[2]
  return map[3]
}

export default function TokenHeatmap({ tokenSpans }) {
  const [tooltip, setTooltip] = useState(null)
  const isDark = document.body.classList.contains('dark')

  if (!tokenSpans || tokenSpans.length === 0) return null

  return (
    <div className={`rounded-xl p-5 ${isDark ? 'bg-[#1e293b] border border-[#334155]' : 'bg-white border border-gray-200 shadow-sm'}`}>
      <h3 className={`text-sm font-semibold mb-3 flex items-center gap-2 ${isDark ? 'text-[#94a3b8]' : 'text-gray-500'}`}>
        <span>🎨</span> Token Heatmap
        <span className="ml-auto flex items-center gap-3 text-xs font-normal">
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded inline-block" style={{ background: getColor(1, isDark) }} /> 1 token
          </span>
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded inline-block" style={{ background: getColor(2, isDark) }} /> 2 tokens
          </span>
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded inline-block" style={{ background: getColor(3, isDark) }} /> 3+ tokens
          </span>
        </span>
      </h3>

      <div className="flex flex-wrap gap-1 leading-relaxed relative font-mono text-sm">
        {tokenSpans.map((span, i) => (
          <span
            key={i}
            className="px-1 py-0.5 rounded cursor-pointer transition-all hover:scale-105 relative"
            style={{ backgroundColor: getColor(span.token_count, isDark) }}
            onMouseEnter={() => setTooltip({ index: i, count: span.token_count })}
            onMouseLeave={() => setTooltip(null)}
          >
            {span.word}
            {tooltip?.index === i && (
              <span className={`absolute -top-8 left-1/2 -translate-x-1/2 px-2 py-1 rounded text-xs
                font-sans whitespace-nowrap z-10 shadow-lg
                ${isDark ? 'bg-[#0f172a] text-[#f1f5f9] border border-[#334155]' : 'bg-gray-800 text-white'}`}>
                {span.token_count} token{span.token_count !== 1 ? 's' : ''}
              </span>
            )}
          </span>
        ))}
      </div>
    </div>
  )
}
