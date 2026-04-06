'use client'

import { useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'
import Navigation from '@/components/Navigation'
import DateSelector from '@/components/DateSelector'

interface IntakeRow {
  id: string
  supplement_id: string
  amount: number
  unit: string
  created_at: string
  supplements: {
    name: string
  }
}

export default function IntakePage() {
  const searchParams = useSearchParams()
  const [intakeRows, setIntakeRows] = useState<IntakeRow[]>([])
  const [loading, setLoading] = useState(true)

  // Get selected date from URL params, default to today
  const selectedDate = searchParams.get('date') || new Date().toISOString().slice(0, 10)

  useEffect(() => {
    loadIntakeForDate(selectedDate)
  }, [selectedDate])

  async function loadIntakeForDate(date: string) {
    const supabase = createClient()
    const dateStart = `${date}T00:00:00.000Z`
    const dateEnd = `${date}T23:59:59.999Z`

    const { data, error } = await supabase
      .from('intake_logs')
      .select(`
        id,
        supplement_id,
        amount,
        unit,
        created_at,
        supplements ( name )
      `)
      .gte('created_at', dateStart)
      .lte('created_at', dateEnd)
      .gt('amount', 0) // Only show rows where amount > 0
      .order('created_at', { ascending: false })

    if (!error && data) {
      setIntakeRows(data as IntakeRow[])
    }
    setLoading(false)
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
        <h1>Intake for {displayDate}</h1>
      </div>

      <DateSelector />

      {loading ? (
        <p>Loading...</p>
      ) : intakeRows.length === 0 ? (
        <p style={{ opacity: 0.6, fontStyle: 'italic' }}>No intake logged for this date</p>
      ) : (
        <div>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid #333' }}>
                <th style={{ textAlign: 'left', padding: '12px' }}>Supplement</th>
                <th style={{ textAlign: 'right', padding: '12px' }}>Amount</th>
                <th style={{ textAlign: 'left', padding: '12px' }}>Unit</th>
              </tr>
            </thead>
            <tbody>
              {intakeRows.map((row) => (
                <tr key={row.id} style={{ borderBottom: '1px solid #ddd' }}>
                  <td style={{ padding: '12px' }}>{row.supplements.name}</td>
                  <td style={{ textAlign: 'right', padding: '12px' }}>{row.amount}</td>
                  <td style={{ padding: '12px' }}>{row.unit}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

