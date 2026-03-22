import { useState, useCallback } from 'react'
import axios from 'axios'

/**
 * Custom hook for the /analyse API call.
 * Returns { data, loading, error, analyse }.
 */
export default function useAnalysis() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const analyse = useCallback(async (prompt, callsPerDay = 1000) => {
    setLoading(true)
    setError(null)
    try {
      const res = await axios.post('/analyse', {
        prompt,
        calls_per_day: callsPerDay,
      })
      setData(res.data)
    } catch (err) {
      const msg =
        err.response?.data?.detail ||
        err.message ||
        'Failed to connect to the analysis server.'
      setError(msg)
      setData(null)
    } finally {
      setLoading(false)
    }
  }, [])

  return { data, loading, error, analyse }
}
