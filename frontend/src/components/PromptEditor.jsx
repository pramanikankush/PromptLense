import { useState, useEffect, useRef, useCallback } from 'react'

export default function PromptEditor({ onAnalyse, loading }) {
  const [prompt, setPrompt] = useState('')
  const [callsPerDay, setCallsPerDay] = useState(1000)
  const [liveTokenEst, setLiveTokenEst] = useState(0)
  const debounceRef = useRef(null)

  useEffect(() => {
    clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      setLiveTokenEst(Math.ceil(prompt.length / 4))
    }, 300)
    return () => clearTimeout(debounceRef.current)
  }, [prompt])

  const handleAnalyse = useCallback(() => {
    if (prompt.trim() && !loading) {
      onAnalyse(prompt, callsPerDay)
    }
  }, [prompt, callsPerDay, onAnalyse, loading])

  return (
    <>
      <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
        <h2 className="text-sm font-semibold text-slate-800">Prompt Editor</h2>
        <div className="flex gap-2">
           <button className="p-1.5 text-slate-400 hover:text-slate-600 rounded-md transition-colors" title="Settings">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
           </button>
        </div>
      </div>

      <textarea
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
        placeholder="Type or paste your prompt here..."
        className="flex-1 w-full bg-transparent border-none outline-none resize-none p-6 font-mono text-sm leading-relaxed text-slate-800 placeholder:text-slate-400 focus:ring-0"
        spellCheck="false"
      />

      <div className="shrink-0 flex items-center justify-between px-6 py-4 border-t border-slate-100 bg-slate-50/50">
        <div className="font-sans text-xs text-slate-500 font-medium space-x-4">
          <span>{prompt.length.toLocaleString()} chars</span>
          <span>~{liveTokenEst.toLocaleString()} tokens</span>
        </div>
        
        <button
          onClick={handleAnalyse}
          disabled={!prompt.trim() || loading}
          className="bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm px-5 py-2 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-sm flex items-center gap-2"
        >
          {loading ? (
            <>
              <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Analysing...
            </>
          ) : (
             <>
               Analyse Prompt
               <svg className="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3"></path></svg>
             </>
          )}
        </button>
      </div>
    </>
  )
}
