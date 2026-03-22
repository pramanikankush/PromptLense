import { useState } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts'

const MODEL_COLORS = {
  gpt4o: '#3b82f6',
  claude_sonnet: '#f59e0b',
}

const MODEL_LABELS = {
  gpt4o: 'GPT-4o',
  claude_sonnet: 'Claude Sonnet',
}

function formatUSD(val) {
  if (val === undefined || val === null) return '$0.0000'
  if (val < 0.001) return `$${val.toFixed(8)}`
  if (val < 1) return `$${val.toFixed(6)}`
  return `$${val.toFixed(4)}`
}

export default function CostChart({ costData, modelRecommendation }) {
  const [mode, setMode] = useState('per_call')  // per_call | monthly
  const isDark = document.body.classList.contains('dark')

  if (!costData) return null

  const models = Object.keys(costData)

  const chartData = [100, 500, 2000].map((out) => {
    const row = { name: `${out} output tokens` }
    models.forEach((m) => {
      if (mode === 'per_call') {
        row[m] = costData[m][`out_${out}`]
      } else {
        row[m] = costData[m][`monthly_${out}`]
      }
    })
    return row
  })

  const recLabel = modelRecommendation === 'gpt-4o' ? 'GPT-4o' : 'Claude Sonnet'

  return (
    <div className={`rounded-xl p-5 ${isDark ? 'bg-[#1e293b] border border-[#334155]' : 'bg-white border border-gray-200 shadow-sm'}`}>
      <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
        <h3 className={`text-sm font-semibold flex items-center gap-2 ${isDark ? 'text-[#94a3b8]' : 'text-gray-500'}`}>
          <span>💰</span> Cost Estimate
        </h3>

        <div className="flex items-center gap-3">
          {/* Recommendation badge */}
          <span className={`text-xs px-2.5 py-1 rounded-full font-medium
            ${isDark ? 'bg-green-900/40 text-green-400 border border-green-800' : 'bg-green-100 text-green-700 border border-green-200'}`}>
            👑 Recommended: {recLabel}
          </span>

          {/* Toggle */}
          <div className={`flex rounded-lg overflow-hidden text-xs font-medium border
            ${isDark ? 'border-[#334155]' : 'border-gray-300'}`}>
            <button
              onClick={() => setMode('per_call')}
              className={`px-3 py-1.5 transition-all
                ${mode === 'per_call'
                  ? 'bg-indigo-600 text-white'
                  : isDark ? 'bg-[#0f172a] text-[#94a3b8]' : 'bg-gray-100 text-gray-600'}`}
            >
              Per Call
            </button>
            <button
              onClick={() => setMode('monthly')}
              className={`px-3 py-1.5 transition-all
                ${mode === 'monthly'
                  ? 'bg-indigo-600 text-white'
                  : isDark ? 'bg-[#0f172a] text-[#94a3b8]' : 'bg-gray-100 text-gray-600'}`}
            >
              Monthly
            </button>
          </div>
        </div>
      </div>

      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={chartData} margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#334155' : '#e2e8f0'} />
          <XAxis dataKey="name" tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 11 }} />
          <YAxis tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 11 }} tickFormatter={formatUSD} />
          <Tooltip
            contentStyle={{
              backgroundColor: isDark ? '#1e293b' : '#fff',
              border: `1px solid ${isDark ? '#334155' : '#e2e8f0'}`,
              borderRadius: 8,
              color: isDark ? '#f1f5f9' : '#0f172a',
              fontSize: 12,
            }}
            formatter={(value) => formatUSD(value)}
          />
          <Legend wrapperStyle={{ fontSize: 12, color: isDark ? '#94a3b8' : '#64748b' }} />
          {models.map((m) => (
            <Bar
              key={m}
              dataKey={m}
              name={MODEL_LABELS[m] || m}
              fill={MODEL_COLORS[m] || '#888'}
              radius={[4, 4, 0, 0]}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
