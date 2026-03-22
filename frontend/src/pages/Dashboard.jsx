import { useState } from 'react'
import useAnalysis from '../hooks/useAnalysis'
import PromptEditor from '../components/PromptEditor'
import ResultsPanel from '../components/ResultsPanel'

export default function Dashboard() {
  const { data, loading, error, analyse } = useAnalysis()
  const [model, setModel] = useState('gpt4o')

  return (
    <div className="flex flex-col h-screen w-full bg-slate-50 text-slate-900 font-sans overflow-hidden">
      {/* Top Navigation Bar */}
      <header className="h-16 shrink-0 bg-white border-b border-slate-200 flex items-center justify-between px-6 z-10 shadow-sm">
        <div className="flex items-center gap-2">
          <span className="text-xl font-semibold tracking-tight text-slate-800">PromptLens</span>
          <span className="bg-blue-100 text-blue-700 text-xs font-medium px-2 py-0.5 rounded-full">Pro</span>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="relative">
            <select 
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="appearance-none bg-white border border-slate-200 text-slate-700 text-sm rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 block w-full p-2 pl-3 pr-8 shadow-sm cursor-pointer outline-none transition-shadow"
            >
              <option value="gpt4o">GPT-4o</option>
              <option value="claude_sonnet">Claude 3.5 Sonnet</option>
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-slate-500">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
            </div>
          </div>
          <div className="w-8 h-8 bg-slate-200 rounded-full flex items-center justify-center text-sm font-medium text-slate-600 border border-slate-300">
            A
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 w-full max-w-7xl mx-auto flex gap-6 p-6 overflow-hidden">
        {/* Left Column - Editor Card */}
        <div className="w-[45%] h-full flex flex-col bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <PromptEditor onAnalyse={analyse} loading={loading} />
        </div>

        {/* Right Column - Results Card */}
        <div className="w-[55%] h-full flex flex-col bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <ResultsPanel data={data} loading={loading} error={error} model={model} />
        </div>
      </main>
    </div>
  )
}
