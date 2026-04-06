'use client'

import { useState } from 'react'
import { logIntake } from './actions'

interface Supplement {
  id: string
  name: string
  default_unit: string
}

interface IntakeFormProps {
  supplements: Supplement[]
}

export default function IntakeForm({ supplements }: IntakeFormProps) {
  const [selectedSupplementId, setSelectedSupplementId] = useState<string>(
    supplements[0]?.id || ''
  )
  const [amount, setAmount] = useState<string>('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const selectedSupplement = supplements.find((s) => s.id === selectedSupplementId)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    setLoading(true)

    if (!selectedSupplement) {
      setError('Please select a supplement')
      setLoading(false)
      return
    }

    if (!amount || parseFloat(amount) <= 0) {
      setError('Please enter a valid amount')
      setLoading(false)
      return
    }

    try {
      const formData = new FormData()
      formData.append('supplement_id', selectedSupplementId)
      formData.append('amount', amount)
      formData.append('unit', selectedSupplement.default_unit)

      await logIntake(formData)

      // Reset form on success
      setAmount('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }

  if (supplements.length === 0) {
    return <div>No supplements found. Please add supplements first.</div>
  }

  return (
    <form
      onSubmit={handleSubmit}
      style={{ display: 'flex', flexDirection: 'column', gap: '1rem', maxWidth: '400px' }}
    >
      <div>
        <label htmlFor="supplement" style={{ display: 'block', marginBottom: '0.5rem' }}>
          Supplement
        </label>
        <select
          id="supplement"
          value={selectedSupplementId}
          onChange={(e) => setSelectedSupplementId(e.target.value)}
          style={{ width: '100%', padding: '0.5rem', boxSizing: 'border-box' }}
        >
          {supplements.map((sup) => (
            <option key={sup.id} value={sup.id}>
              {sup.name} ({sup.default_unit})
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="amount" style={{ display: 'block', marginBottom: '0.5rem' }}>
          Amount ({selectedSupplement?.default_unit})
        </label>
        <input
          id="amount"
          type="number"
          step="0.01"
          min="0.01"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          required
          style={{ width: '100%', padding: '0.5rem', boxSizing: 'border-box' }}
        />
      </div>

      {error && <div style={{ color: 'red' }}>{error}</div>}

      <button
        type="submit"
        disabled={loading}
        style={{ padding: '0.75rem', cursor: loading ? 'not-allowed' : 'pointer' }}
      >
        {loading ? 'Adding...' : 'Add Intake'}
      </button>
    </form>
  )
}

