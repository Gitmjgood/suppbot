'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import Navigation from '@/components/Navigation'

interface Supplement {
  id: string
  name: string
  default_unit: string
}

interface SupplementGoal {
  supplement_id: string
  goal_amount: number | null
}

export default function GoalsPage() {
  const [supplements, setSupplements] = useState<Supplement[]>([])
  const [goals, setGoals] = useState<Map<string, number | null>>(new Map())
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    const supabase = createClient()
    
    // Load supplements
    const { data: supplementsData, error: supplementsError } = await supabase
      .from('supplements')
      .select('id, name, default_unit')
      .order('name')

    if (supplementsError) {
      setError(`Error loading supplements: ${supplementsError.message}`)
      setLoading(false)
      return
    }

    if (supplementsData) {
      setSupplements(supplementsData)
    }

    // Get current user
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      setError('Not authenticated')
      setLoading(false)
      return
    }

    // Load existing goals - assuming a user_supplement_goals table
    // If table doesn't exist, we'll handle the error gracefully
    const { data: goalsData, error: goalsError } = await supabase
      .from('user_supplement_goals')
      .select('supplement_id, goal_amount')
      .eq('user_id', user.id)

    if (goalsError) {
      // If table doesn't exist, start with empty goals
      console.log('Goals table not found or error:', goalsError.message)
      const emptyGoals = new Map<string, number | null>()
      supplementsData?.forEach((sup) => emptyGoals.set(sup.id, null))
      setGoals(emptyGoals)
    } else if (goalsData) {
      const goalsMap = new Map<string, number | null>()
      supplementsData?.forEach((sup) => {
        const goal = goalsData.find((g) => g.supplement_id === sup.id)
        goalsMap.set(sup.id, goal?.goal_amount ?? null)
      })
      setGoals(goalsMap)
    }

    setLoading(false)
  }

  async function saveGoal(supplementId: string, amount: number | null) {
    const supabase = createClient()
    setSaving(supplementId)
    setError(null)

    try {
      // Get current user
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        throw new Error('Not authenticated')
      }

      // Upsert the goal
      const { error: upsertError } = await supabase
        .from('user_supplement_goals')
        .upsert(
          {
            user_id: user.id,
            supplement_id: supplementId,
            goal_amount: amount,
          },
          {
            onConflict: 'user_id,supplement_id',
          }
        )

      if (upsertError) {
        throw new Error(upsertError.message)
      }

      // Update local state
      const newGoals = new Map(goals)
      newGoals.set(supplementId, amount)
      setGoals(newGoals)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save goal')
    } finally {
      setSaving(null)
    }
  }

  function handleGoalChange(supplementId: string, value: string) {
    const numValue = value === '' ? null : parseFloat(value)
    if (value !== '' && (isNaN(numValue!) || numValue! < 0)) {
      return // Invalid input, ignore
    }
    saveGoal(supplementId, numValue)
  }

  if (loading) {
    return (
      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '0 20px', fontFamily: 'sans-serif' }}>
        <Navigation />
        <h1>Supplement Goals</h1>
        <p>Loading...</p>
      </div>
    )
  }

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: '0 20px', fontFamily: 'sans-serif' }}>
      <Navigation />
      <h1>Supplement Goals</h1>
      <p style={{ opacity: 0.7, marginBottom: '2rem' }}>
        Set your daily target for each supplement
      </p>

      {error && (
        <div style={{ padding: '1rem', backgroundColor: '#ffebee', color: '#c62828', marginBottom: '1rem', borderRadius: '4px' }}>
          <strong>Error:</strong> {error}
        </div>
      )}

      <div style={{ marginTop: '2rem' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '2px solid #333' }}>
              <th style={{ textAlign: 'left', padding: '12px' }}>Supplement</th>
              <th style={{ textAlign: 'right', padding: '12px' }}>Daily Goal</th>
              <th style={{ textAlign: 'left', padding: '12px' }}>Unit</th>
            </tr>
          </thead>
          <tbody>
            {supplements.map((sup) => {
              const currentGoal = goals.get(sup.id) ?? null
              const isSaving = saving === sup.id

              return (
                <tr key={sup.id} style={{ borderBottom: '1px solid #ddd' }}>
                  <td style={{ padding: '12px' }}>{sup.name}</td>
                  <td style={{ textAlign: 'right', padding: '12px' }}>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      defaultValue={currentGoal !== null ? currentGoal.toString() : ''}
                      onBlur={(e) => handleGoalChange(sup.id, e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.currentTarget.blur()
                        }
                      }}
                      placeholder="0"
                      disabled={isSaving}
                      style={{
                        width: '100px',
                        padding: '6px 8px',
                        textAlign: 'right',
                        border: '1px solid #ccc',
                        borderRadius: '4px',
                        opacity: isSaving ? 0.6 : 1,
                      }}
                    />
                    {isSaving && <span style={{ marginLeft: '8px', fontSize: '12px', opacity: 0.6 }}>Saving...</span>}
                  </td>
                  <td style={{ padding: '12px' }}>{sup.default_unit}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

