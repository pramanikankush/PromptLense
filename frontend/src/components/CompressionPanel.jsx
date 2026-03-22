const STRATEGY_COLORS = {
  REMOVE_FILLER:    { dark: 'bg-red-900/30 text-red-300 border-red-800', light: 'bg-red-100 text-red-700 border-red-200' },
  COLLAPSE_VERBOSE: { dark: 'bg-amber-900/30 text-amber-300 border-amber-800', light: 'bg-amber-100 text-amber-700 border-amber-200' },
  DEDUPLICATE:      { dark: 'bg-blue-900/30 text-blue-300 border-blue-800', light: 'bg-blue-100 text-blue-700 border-blue-200' },
  TRIM_EXAMPLES:    { dark: 'bg-violet-900/30 text-violet-300 border-violet-800', light: 'bg-violet-100 text-violet-700 border-violet-200' },
  COMPRESS_FORMAT:  { dark: 'bg-teal-900/30 text-teal-300 border-teal-800', light: 'bg-teal-100 text-teal-700 border-teal-200' },
}

export default function CompressionPanel({ compressions }) {
  const isDark = document.body.classList.contains('dark')
  if (!compressions || compressions.length === 0) return null

  const handleApply = (original, rewrite) => {
    if (window.__promptLensApplyRewrite) {
      window.__promptLensApplyRewrite(original, rewrite)
    }
  }

  return (
    <div className={`rounded-xl p-5 ${isDark ? 'bg-[#1e293b] border border-[#334155]' : 'bg-white border border-gray-200 shadow-sm'}`}>
      <h3 className={`text-sm font-semibold mb-4 flex items-center gap-2 ${isDark ? 'text-[#94a3b8]' : 'text-gray-500'}`}>
        <span>✂️</span> Compression Suggestions
      </h3>

      <div className="space-y-3">
        {compressions.map((s) => {
          const badge = STRATEGY_COLORS[s.strategy]?.[isDark ? 'dark' : 'light'] || 'bg-gray-700 text-gray-300'
          return (
            <div
              key={s.id}
              className={`rounded-lg p-4 transition-all hover:shadow-md
                ${isDark ? 'bg-[#0f172a] border border-[#334155] hover:border-[#475569]' : 'bg-gray-50 border border-gray-200 hover:border-gray-300'}`}
            >
              {/* Header */}
              <div className="flex items-center gap-3 mb-3 flex-wrap">
                <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide border ${badge}`}>
                  {s.strategy}
                </span>
                <span className={`text-lg font-bold font-mono ${isDark ? 'text-green-400' : 'text-green-600'}`}>
                  −{s.delta_tokens} tokens ({s.delta_pct}%)
                </span>
                <button
                  onClick={() => handleApply(s.original_snippet, s.rewrite)}
                  className="ml-auto px-3 py-1 text-xs font-semibold rounded-lg transition-all
                    bg-gradient-to-r from-indigo-600 to-violet-600 text-white
                    hover:from-indigo-500 hover:to-violet-500 active:scale-95"
                >
                  Apply
                </button>
              </div>

              {/* Diff view */}
              <div className="space-y-2 text-xs font-mono">
                {s.original_snippet && (
                  <div className={`rounded-lg p-3 ${isDark ? 'bg-red-950/30 border border-red-900/40' : 'bg-red-50 border border-red-200'}`}>
                    <span className={`font-sans text-[10px] font-bold uppercase mb-1 block
                      ${isDark ? 'text-red-400' : 'text-red-600'}`}>Original</span>
                    <span className={`line-through ${isDark ? 'text-red-300/70' : 'text-red-600/70'}`}>
                      {s.original_snippet.slice(0, 200)}{s.original_snippet.length > 200 ? '…' : ''}
                    </span>
                    <span className={`ml-2 ${isDark ? 'text-[#64748b]' : 'text-gray-400'}`}>
                      ({s.original_tokens} tokens)
                    </span>
                  </div>
                )}
                <div className={`rounded-lg p-3 ${isDark ? 'bg-green-950/30 border border-green-900/40' : 'bg-green-50 border border-green-200'}`}>
                  <span className={`font-sans text-[10px] font-bold uppercase mb-1 block
                    ${isDark ? 'text-green-400' : 'text-green-600'}`}>Rewrite</span>
                  <span className={isDark ? 'text-green-300' : 'text-green-700'}>
                    {s.rewrite ? s.rewrite.slice(0, 200) : '(remove entirely)'}
                    {s.rewrite?.length > 200 ? '…' : ''}
                  </span>
                  <span className={`ml-2 ${isDark ? 'text-[#64748b]' : 'text-gray-400'}`}>
                    ({s.rewrite_tokens} tokens)
                  </span>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
