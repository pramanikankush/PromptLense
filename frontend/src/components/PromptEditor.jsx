import { useState, useEffect, useRef, useCallback } from 'react'

const TEST_PROMPTS = {
  't1_simple': 'What is the capital of France?',
  't2_rag': `You are a helpful research assistant. Use ONLY the provided documents to answer the user's question. If the answer is not in the documents, say "I don't have enough information."

--- Document 1: Cloud Computing Overview ---
Cloud computing has revolutionized how businesses deploy and manage their IT infrastructure. The three main service models are Infrastructure as a Service (IaaS), Platform as a Service (PaaS), and Software as a Service (SaaS). IaaS provides virtualized computing resources over the internet, giving businesses access to servers, storage, and networking without maintaining physical hardware. Major cloud providers like AWS, Azure, and Google Cloud Platform offer extensive IaaS solutions. Cloud computing enables organizations to scale their operations dynamically, reducing capital expenditure and improving operational efficiency.

--- Document 2: Cloud Migration Strategies ---
Cloud computing has revolutionized how businesses deploy and manage their IT infrastructure. The three main service models are Infrastructure as a Service (IaaS), Platform as a Service (PaaS), and Software as a Service (SaaS). When planning a cloud migration, organizations typically choose from six common strategies known as the "6 Rs": Rehosting, Replatforming, Repurchasing, Refactoring, Retaining, and Retiring. Rehosting is the fastest approach.

--- User Question ---
What are the main cloud computing service models and which migration strategy is fastest?`,
  't3_multishot': `Classify the sentiment of the following text as Positive, Negative, or Neutral.

Example 1:
Input: "I absolutely love this new phone! The camera quality is incredible."
Output: Positive

Example 2:
Input: "The service was terrible and the food was cold."
Output: Negative

Example 3:
Input: "I went to the store and bought some groceries."
Output: Neutral

Example 4:
Input: "This is the best day of my life, everything went perfectly!"
Output: Positive

Example 5:
Input: "The product broke after just two days of use, very disappointed."
Output: Negative

Example 6:
Input: "The meeting has been rescheduled to next Thursday at 3 PM."
Output: Neutral

Now classify the following:
Input: "The new software update fixed some bugs but introduced new ones."
Output:`,
  't4_system': `As an AI language model, I want you to act as a senior enterprise customer support agent for TechCorp Solutions. Please note that you are the first point of contact for all enterprise-tier clients.

It is important to note that you must always follow these behavioural rules:

1. Please always remember to ensure that you greet the customer warmly.
2. Please make sure to always verify the customer's identity.
3. You should always ensure that you check the knowledge base before escalating.
4. Please always remember to ensure that you document every interaction in the CRM system.
5. You must always make sure to remember to use the customer's name throughout the conversation.
6. Please always try to ensure that you offer at least two alternative solutions.
7. You should always remember to kindly ensure that you set clear expectations about timelines.
8. Please make sure to always remember to ensure that you end every conversation by asking if there is anything else you can help with.

It is important to note that customer satisfaction is our top priority.`,
  't5_summarise': 'The Evolution of Large Language Models… (long article — load from test_prompts/t5_summarise.txt)\n\nPlease summarise the above document in 3 concise bullet points.',
}

export default function PromptEditor({ onAnalyse, analysisData }) {
  const [prompt, setPrompt] = useState('')
  const [callsPerDay, setCallsPerDay] = useState(1000)
  const [liveTokenEst, setLiveTokenEst] = useState(0)
  const textareaRef = useRef(null)
  const debounceRef = useRef(null)

  // Auto-grow textarea
  useEffect(() => {
    const el = textareaRef.current
    if (el) {
      el.style.height = 'auto'
      el.style.height = Math.max(200, el.scrollHeight) + 'px'
    }
  }, [prompt])

  // Debounced client-side token estimate (chars / 4)
  useEffect(() => {
    clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      setLiveTokenEst(Math.ceil(prompt.length / 4))
    }, 300)
    return () => clearTimeout(debounceRef.current)
  }, [prompt])

  const handleAnalyse = useCallback(() => {
    if (prompt.trim()) onAnalyse(prompt, callsPerDay)
  }, [prompt, callsPerDay, onAnalyse])

  const handleLoadTest = useCallback((key) => {
    if (TEST_PROMPTS[key]) {
      setPrompt(TEST_PROMPTS[key])
    }
  }, [])

  // Called from CompressionPanel "Apply" button
  const applyRewrite = useCallback((original, rewrite) => {
    setPrompt((prev) => prev.replace(original, rewrite || ''))
  }, [])

  // Expose applyRewrite via ref-like pattern
  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.__promptLensApplyRewrite = applyRewrite
    }
  }, [applyRewrite])

  const isDark = document.body.classList.contains('dark')

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className="flex items-center gap-3 mb-3 flex-wrap">
        <select
          onChange={(e) => handleLoadTest(e.target.value)}
          defaultValue=""
          className={`px-3 py-1.5 rounded-lg text-sm font-medium cursor-pointer transition-all
            ${isDark
              ? 'bg-[#1e293b] border border-[#334155] text-[#94a3b8] hover:border-[#6366f1]'
              : 'bg-white border border-gray-300 text-gray-600 hover:border-indigo-400'}`}
        >
          <option value="" disabled>📂 Load test prompt…</option>
          <option value="t1_simple">t1 — Simple question</option>
          <option value="t2_rag">t2 — RAG prompt</option>
          <option value="t3_multishot">t3 — Multi-shot</option>
          <option value="t4_system">t4 — System prompt</option>
          <option value="t5_summarise">t5 — Summarise</option>
        </select>

        <div className="flex items-center gap-2 ml-auto">
          <label className={`text-xs ${isDark ? 'text-[#94a3b8]' : 'text-gray-500'}`}>
            Calls/day:
          </label>
          <input
            type="number"
            min={1}
            value={callsPerDay}
            onChange={(e) => setCallsPerDay(Number(e.target.value) || 1)}
            className={`w-20 px-2 py-1 rounded-lg text-sm text-center focus:outline-none
              focus:ring-2 focus:ring-indigo-500 transition
              ${isDark
                ? 'bg-[#0f172a] border border-[#334155] text-[#f1f5f9]'
                : 'bg-white border border-gray-300 text-gray-800'}`}
          />
        </div>
      </div>

      {/* Textarea */}
      <textarea
        ref={textareaRef}
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
        placeholder="Paste your LLM prompt here…"
        className={`w-full min-h-[200px] rounded-xl p-4 text-sm leading-relaxed resize-none
          focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all font-mono
          ${isDark
            ? 'bg-[#0f172a] border border-[#334155] text-[#f1f5f9] placeholder-[#475569]'
            : 'bg-white border border-gray-300 text-gray-800 placeholder-gray-400'}`}
      />

      {/* Footer */}
      <div className="flex items-center justify-between mt-3">
        <div className={`text-xs space-x-4 ${isDark ? 'text-[#94a3b8]' : 'text-gray-500'}`}>
          <span>{prompt.length.toLocaleString()} chars</span>
          <span>~{liveTokenEst.toLocaleString()} tokens (est)</span>
        </div>
        <button
          onClick={handleAnalyse}
          disabled={!prompt.trim()}
          className="px-6 py-2.5 rounded-xl text-sm font-semibold transition-all
            bg-gradient-to-r from-indigo-600 to-violet-600 text-white
            hover:from-indigo-500 hover:to-violet-500 shadow-lg shadow-indigo-500/25
            active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100"
        >
          🔍 Analyse
        </button>
      </div>
    </div>
  )
}
