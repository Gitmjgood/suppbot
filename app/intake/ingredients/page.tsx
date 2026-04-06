'use client'

import { useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import Navigation from '@/components/Navigation'
import DateSelector from '@/components/DateSelector'

interface IngredientTotal {
  ingredient_id: string
  ingredient_name: string
  total_amount: number
  unit: string
}

export default function IngredientsPage() {
  const searchParams = useSearchParams()
  const [ingredients, setIngredients] = useState<IngredientTotal[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Get selected date from URL params, default to today
  const selectedDate = searchParams.get('date') || new Date().toISOString().slice(0, 10)

  useEffect(() => {
    loadIngredientTotals(selectedDate)
  }, [selectedDate])

  async function loadIngredientTotals(date: string) {
    const supabase = createClient()
    const dateStart = `${date}T00:00:00.000Z`
    const dateEnd = `${date}T23:59:59.999Z`

    try {
      // Load intake from intake_logs for the selected date
      const { data: intakeData, error: intakeError } = await supabase
        .from('intake_logs')
        .select('supplement_id, amount')
        .gte('created_at', dateStart)
        .lte('created_at', dateEnd)
        .gt('amount', 0)

      if (intakeError) {
        console.error('Error loading intake:', intakeError)
        setError(`Error loading intake: ${intakeError.message}`)
        setLoading(false)
        return
      }

      if (!intakeData || intakeData.length === 0) {
        setIngredients([])
        setLoading(false)
        return
      }

      // Load supplement_ingredients for all supplements in today's intake
      const supplementIds = [...new Set(intakeData.map((row) => row.supplement_id))]
      
      const { data: supplementIngredients, error: siError } = await supabase
        .from('supplement_ingredients')
        .select('supplement_id, ingredient_id, amount_per_serving, unit')
        .in('supplement_id', supplementIds)

      if (siError) {
        console.error('Error loading supplement_ingredients:', siError)
        setError(`Error loading supplement ingredients: ${siError.message}`)
        setLoading(false)
        return
      }

      if (!supplementIngredients || supplementIngredients.length === 0) {
        setIngredients([])
        setLoading(false)
        return
      }

      // Load all ingredient names
      const ingredientIds = [...new Set(supplementIngredients.map((si) => si.ingredient_id))]
      
      const { data: ingredientData, error: ingredientError } = await supabase
        .from('ingredients')
        .select('id, name, standard_unit')
        .in('id', ingredientIds)

      if (ingredientError) {
        console.error('Error loading ingredients:', ingredientError)
        setError(`Error loading ingredients: ${ingredientError.message}`)
        setLoading(false)
        return
      }

      if (!ingredientData || ingredientData.length === 0) {
        setIngredients([])
        setLoading(false)
        return
      }

      // Create map for quick lookup
      const ingredientMap = new Map(
        ingredientData.map((ing) => [ing.id, { name: ing.name, standard_unit: ing.standard_unit }])
      )

      // Calculate totals
      // Formula: total_amount = SUM(intake.amount * supplement_ingredients.amount_per_serving)
      const totalsMap = new Map<string, { amount: number; unit: string }>()

      intakeData.forEach((intake) => {
        const relatedSI = supplementIngredients.filter((si) => si.supplement_id === intake.supplement_id)
        
        relatedSI.forEach((si) => {
          const ingredient = ingredientMap.get(si.ingredient_id)
          if (!ingredient) return

          // Calculate: intake amount * amount per serving
          const totalAmount = intake.amount * si.amount_per_serving
          const existing = totalsMap.get(si.ingredient_id)

          if (existing) {
            // Sum amounts (assuming same unit)
            totalsMap.set(si.ingredient_id, {
              amount: existing.amount + totalAmount,
              unit: ingredient.standard_unit,
            })
          } else {
            totalsMap.set(si.ingredient_id, {
              amount: totalAmount,
              unit: ingredient.standard_unit,
            })
          }
        })
      })

      // Convert to array and filter out zero values, then sort
      const ingredientTotals: IngredientTotal[] = Array.from(totalsMap.entries())
        .filter(([, total]) => total.amount > 0)
        .map(([ingredientId, total]) => {
          const ingredient = ingredientMap.get(ingredientId)!
          return {
            ingredient_id: ingredientId,
            ingredient_name: ingredient.name,
            total_amount: total.amount,
            unit: total.unit,
          }
        })
        .sort((a, b) => a.ingredient_name.localeCompare(b.ingredient_name))

      setIngredients(ingredientTotals)
      setError(null)
    } catch (err) {
      console.error('Unexpected error:', err)
      setError(err instanceof Error ? err.message : 'An unexpected error occurred')
    } finally {
      setLoading(false)
    }
  }

  function formatNumber(num: number): string {
    if (num >= 1000) {
      return num.toLocaleString('en-US', { maximumFractionDigits: 0 })
    }
    return num.toString()
  }

  // Format date for display
  const displayDate = new Date(selectedDate + 'T00:00:00Z').toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: '0 20px', fontFamily: 'sans-serif' }}>
      <Navigation />
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <h1>Ingredient Totals for {displayDate}</h1>
      </div>

      <DateSelector />

      {error && (
        <div style={{ padding: '1rem', backgroundColor: '#ffebee', color: '#c62828', marginTop: '1rem', borderRadius: '4px' }}>
          <strong>Error:</strong> {error}
        </div>
      )}

      {loading ? (
        <p>Loading...</p>
      ) : ingredients.length === 0 ? (
        <p style={{ opacity: 0.6, fontStyle: 'italic' }}>No ingredients consumed on this date</p>
      ) : (
        <div style={{ marginTop: '24px' }}>
          <ul style={{ listStyle: 'none', padding: 0 }}>
            {ingredients.map((ing) => (
              <li
                key={ing.ingredient_id}
                style={{
                  padding: '12px 0',
                  borderBottom: '1px solid #eee',
                  fontSize: '16px',
                }}
              >
                <strong>{ing.ingredient_name}</strong> — {formatNumber(ing.total_amount)} {ing.unit}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
