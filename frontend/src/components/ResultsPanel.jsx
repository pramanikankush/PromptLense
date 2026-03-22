function getScoreBg(score) {
  if (score >= 70) return 'text-emerald-600 bg-emerald-50 border-emerald-200'
  if (score >= 40) return 'text-amber-600 bg-amber-50 border-amber-200'
  return 'text-rose-600 bg-rose-50 border-rose-200'
}

export default function ResultsPanel({ data, loading, error, model }) {
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center px-6">
        <div className="w-12 h-12 bg-rose-100 rounded-full flex items-center justify-center mb-4 text-rose-600">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
        </div>
        <h3 className="text-lg font-semibold text-slate-900 mb-1">Analysis Failed</h3>
        <p className="text-sm text-slate-500">{error}</p>
      </div>
    )
  }

  if (!data || loading) {
    return (
      <div className={`flex flex-col items-center justify-center h-full text-center px-6 ${loading ? 'opacity-50' : ''}`}>
        <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mb-4 text-slate-400">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg>
        </div>
        <h3 className="text-lg font-semibold text-slate-900 mb-1">
          {loading && data ? 'Processing...' : 'Ready to analyse'}
        </h3>
        <p className="text-sm text-slate-500">Paste a prompt on the left and press Analyse to view metrics.</p>
      </div>
    )
  }

  // Derived metrics
  const tokens = data.token_count || 0
  const costVal = data.cost?.[model]?.out_1000 || 0
  const score = data.efficiency?.score || 0
  
  const compressions = data.compressions || []
  const savedTokens = compressions.reduce((acc, c) => acc + c.delta_tokens, 0)
  
  // SUGGESTIONS DEDUPLICATION
  const wasteFlags = data.efficiency?.waste_flags || []
  
  const rawSuggestions = [
    ...wasteFlags.map(f => f.suggestion),
    ...compressions.map(c => `Replace verbose phrasing with "${c.rewrite || 'a shorter alternative'}" to save ${c.delta_tokens} tokens.`)
  ]
  const uniqueSuggestions = [...new Set(rawSuggestions)].filter(Boolean)

  return (
    <div className="w-full h-full flex flex-col pt-6">
      <div className="px-6 flex items-center justify-between mb-4">
        <h2 className="text-sm font-semibold text-slate-800">Analysis Results</h2>
        <span className="bg-slate-100 text-slate-600 text-xs font-medium px-2.5 py-1 rounded border border-slate-200">
          {model === 'claude_sonnet' ? 'Claude 3.5 Sonnet' : 'GPT-4o'}
        </span>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-2 gap-4 px-6 shrink-0">
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">Tokens</p>
          <p className="text-2xl font-semibold text-slate-900">{tokens.toLocaleString()}</p>
        </div>
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">Cost / 1K Req</p>
          <p className="text-2xl font-semibold text-slate-900">${costVal.toFixed(4)}</p>
        </div>
        <div className={`border rounded-xl p-4 ${getScoreBg(score)}`}>
          <p className="text-xs font-medium uppercase tracking-wider mb-1 opacity-80">Efficiency Score</p>
          <p className="text-2xl font-semibold">{score}/100</p>
        </div>
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">Potential Savings</p>
          <p className="text-2xl font-semibold text-blue-600">{savedTokens > 0 ? `-${savedTokens} tokens` : '0 tokens'}</p>
        </div>
      </div>

      {/* Suggestions List */}
      <div className="flex-1 overflow-y-auto px-6 pb-6 mt-6 border-t border-slate-100 pt-6">
        <h3 className="text-sm font-semibold text-slate-800 mb-4">Suggestions</h3>
        
        {uniqueSuggestions.length > 0 ? (
          <ul className="space-y-3">
            {uniqueSuggestions.map((text, i) => (
              <li key={i} className="flex gap-3 text-sm text-slate-700 bg-white border border-slate-200 p-4 rounded-lg shadow-sm">
                <svg className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                <span>{text}</span>
              </li>
            ))}
          </ul>
        ) : (
          <div className="text-sm text-slate-500 bg-slate-50 border border-slate-200 p-4 rounded-lg flex items-center gap-2">
            <svg className="w-5 h-5 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
            No suggestions! Your prompt is fully optimized.
          </div>
        )}
      </div>
    </div>
  )
}
