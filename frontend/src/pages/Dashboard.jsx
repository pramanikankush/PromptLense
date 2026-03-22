import { useState, useCallback } from 'react'
import useAnalysis from '../hooks/useAnalysis'
import PromptEditor from '../components/PromptEditor'
import TokenHeatmap from '../components/TokenHeatmap'
import CostChart from '../components/CostChart'
import EfficiencyMeter from '../components/EfficiencyMeter'
import CompressionPanel from '../components/CompressionPanel'

/* Skeleton loader component */
function Skeleton({ height = 200 }) {
  const isDark = document.body.classList.contains('dark')
  return (
    <div
      className={`rounded-xl animate-pulse ${isDark ? 'bg-[#1e293b]' : 'bg-gray-200'}`}
      style={{ height }}
    />
  )
}

export default function Dashboard() {
  const { data, loading, error, analyse } = useAnalysis()
  const [dark, setDark] = useState(true)

  const toggleTheme = useCallback(() => {
    setDark((prev) => {
      const next = !prev
      document.body.classList.toggle('dark', next)
      document.body.classList.toggle('light', !next)
      return next
    })
  }, [])

  return (
    <div className="min-h-screen">
      {/* ── Header ─────────────────────────────────────────────────────── */}
      <header className={`sticky top-0 z-50 backdrop-blur-xl border-b
        ${dark ? 'bg-[#0f172a]/80 border-[#1e293b]' : 'bg-white/80 border-gray-200'}`}>
        <div className="max-w-[1440px] mx-auto px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-2xl">🔍</span>
            <h1 className="text-xl font-bold bg-gradient-to-r from-indigo-400 to-violet-400 bg-clip-text text-transparent">
              PromptLens
            </h1>
            <span className={`text-xs px-2 py-0.5 rounded-full border
              ${dark ? 'border-[#334155] text-[#64748b]' : 'border-gray-300 text-gray-400'}`}>
              v1.0
            </span>
          </div>

          <button
            onClick={toggleTheme}
            className={`p-2 rounded-lg transition-all text-lg
              ${dark ? 'hover:bg-[#1e293b]' : 'hover:bg-gray-100'}`}
            title="Toggle theme"
          >
            {dark ? '☀️' : '🌙'}
          </button>
        </div>
      </header>

      {/* ── Main content ───────────────────────────────────────────────── */}
      <main className="max-w-[1440px] mx-auto px-6 py-6">
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Left column — editor */}
          <div className="lg:w-[40%] w-full">
            <div className={`rounded-2xl p-5 sticky top-20
              ${dark ? 'bg-[#1e293b] border border-[#334155]' : 'bg-white border border-gray-200 shadow-sm'}`}>
              <PromptEditor onAnalyse={analyse} analysisData={data} />

              {/* Stats row */}
              {data && (
                <div className={`mt-4 pt-4 border-t grid grid-cols-2 gap-3
                  ${dark ? 'border-[#334155]' : 'border-gray-200'}`}>
                  <Stat label="Tokens" value={data.token_count.toLocaleString()} icon="🪙" dark={dark} />
                  <Stat label="Words" value={data.word_count.toLocaleString()} icon="📝" dark={dark} />
                  <Stat label="Tok/Word" value={data.tokens_per_word} icon="📐" dark={dark} />
                  <Stat label="Chars" value={data.char_count.toLocaleString()} icon="🔤" dark={dark} />
                </div>
              )}
            </div>
          </div>

          {/* Right column — results */}
          <div className="lg:w-[60%] w-full space-y-5">
            {/* Error state */}
            {error && (
              <div className={`rounded-xl p-5 text-center border
                ${dark ? 'bg-red-950/30 border-red-900/40 text-red-400' : 'bg-red-50 border-red-200 text-red-600'}`}>
                <p className="text-lg mb-1">⚠️ Analysis Failed</p>
                <p className="text-sm opacity-80">{error}</p>
                <p className={`text-xs mt-2 ${dark ? 'text-[#64748b]' : 'text-gray-400'}`}>
                  Make sure the backend is running on port 8000
                </p>
              </div>
            )}

            {/* Loading skeletons */}
            {loading && (
              <>
                <Skeleton height={120} />
                <Skeleton height={300} />
                <Skeleton height={250} />
                <Skeleton height={200} />
              </>
            )}

            {/* Empty state */}
            {!data && !loading && !error && (
              <div className={`rounded-2xl p-12 text-center border-2 border-dashed
                ${dark ? 'border-[#334155] text-[#475569]' : 'border-gray-300 text-gray-400'}`}>
                <p className="text-5xl mb-4">🧠</p>
                <p className="text-lg font-medium mb-2">Paste a prompt and click Analyse</p>
                <p className="text-sm">
                  Get token counts, cost estimates, efficiency scores, and compression suggestions
                </p>
              </div>
            )}

            {/* Results */}
            {data && !loading && (
              <>
                <TokenHeatmap tokenSpans={data.token_spans} />
                <CostChart costData={data.cost} modelRecommendation={data.model_recommendation} />
                <EfficiencyMeter efficiency={data.efficiency} />
                <CompressionPanel compressions={data.compressions} />
              </>
            )}
          </div>
        </div>
      </main>

      {/* ── Footer ───────────────────────────────────────────────────── */}
      <footer className={`mt-12 py-6 text-center text-xs border-t
        ${dark ? 'border-[#1e293b] text-[#475569]' : 'border-gray-200 text-gray-400'}`}>
        PromptLens — Analyse your LLM prompts locally. No API calls to external LLMs.
      </footer>
    </div>
  )
}

function Stat({ label, value, icon, dark }) {
  return (
    <div className={`rounded-lg px-3 py-2 ${dark ? 'bg-[#0f172a]' : 'bg-gray-50'}`}>
      <p className={`text-[10px] font-semibold uppercase tracking-wide ${dark ? 'text-[#64748b]' : 'text-gray-400'}`}>
        {icon} {label}
      </p>
      <p className={`text-lg font-bold ${dark ? 'text-[#f1f5f9]' : 'text-gray-800'}`}>{value}</p>
    </div>
  )
}
