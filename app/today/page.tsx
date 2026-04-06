import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import IntakeForm from './IntakeForm'
import { signOut } from '../login/actions'
import Navigation from '@/components/Navigation'
import DateSelector from './DateSelector'

// Get today's date in UTC (YYYY-MM-DD format)
function getTodayUTC(): string {
  const now = new Date()
  const year = now.getUTCFullYear()
  const month = String(now.getUTCMonth() + 1).padStart(2, '0')
  const day = String(now.getUTCDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

// Convert date string (YYYY-MM-DD) to UTC format
function parseDate(dateString: string): string {
  // If date is in YYYY-MM-DD format, return as is (assuming it's already in UTC date format)
  return dateString
}

// Determine phase from phase_schedule for a given date
async function getPhaseForDate(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  date: string
): Promise<string> {
  const { data: schedule, error } = await supabase
    .from('phase_schedule')
    .select('phase_id')
    .eq('date', date)
    .eq('user_id', userId)
    .maybeSingle()

  if (error || !schedule) {
    return 'LONGEVITY'
  }

  return schedule.phase_id
}

interface SupplementData {
  id: string
  name: string
  default_unit: string
  total_today: number
  target_min: number | null
  target_max: number | null
  status: 'Under' | 'On track' | 'Over' | 'No target'
}

interface TodayPageProps {
  searchParams: { date?: string }
}

export default async function TodayPage({ searchParams }: TodayPageProps) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  // Get selected date from URL params, default to today
  const selectedDate = searchParams.date ? parseDate(searchParams.date) : getTodayUTC()
  const phase = await getPhaseForDate(supabase, user.id, selectedDate)

  // Load supplements (RLS will filter by user if needed)
  const { data: supplements, error: supplementsError } = await supabase
    .from('supplements')
    .select('id, name, default_unit')
    .order('name')

  if (supplementsError) {
    throw new Error(`Failed to load supplements: ${supplementsError.message}`)
  }

  // Load phase targets for today's phase
  const { data: phaseTargets, error: targetsError } = await supabase
    .from('phase_targets')
    .select('supplement_id, target_min, target_max')
    .eq('phase_id', phase)
    .eq('user_id', user.id)

  if (targetsError) {
    throw new Error(`Failed to load phase targets: ${targetsError.message}`)
  }

  // Create a map of supplement_id -> targets
  const targetsMap = new Map(
    (phaseTargets || []).map((t: any) => [
      t.supplement_id,
      { min: t.target_min, max: t.target_max },
    ])
  )

  // Load daily totals from the view for the selected date
  const { data: dailyTotals, error: totalsError } = await supabase
    .from('daily_intake_totals')
    .select('supplement_id, total_amount')
    .eq('date_utc', selectedDate)
    .eq('user_id', user.id)

  if (totalsError) {
    throw new Error(`Failed to load daily totals: ${totalsError.message}`)
  }

  // Create a map of supplement_id -> total
  const totalsMap = new Map(
    (dailyTotals || []).map((t: any) => [t.supplement_id, t.total_amount])
  )

  // Combine data and determine status, then filter out zero quantity items
  const supplementData: SupplementData[] = (supplements || [])
    .map((sup: any) => {
      const total = totalsMap.get(sup.id) || 0
      const targets = targetsMap.get(sup.id)
      const min = targets?.min ?? null
      const max = targets?.max ?? null

      let status: 'Under' | 'On track' | 'Over' | 'No target'
      if (min === null && max === null) {
        status = 'No target'
      } else if (max !== null && total > max) {
        status = 'Over'
      } else if (min !== null && total < min) {
        status = 'Under'
      } else {
        status = 'On track'
      }

      return {
        id: sup.id,
        name: sup.name,
        default_unit: sup.default_unit,
        total_today: total,
        target_min: min,
        target_max: max,
        status,
      }
    })
    .filter((sup) => sup.total_today > 0) // Only show supplements with quantity > 0

  // Format date for display
  const displayDate = new Date(selectedDate + 'T00:00:00Z').toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: '0 20px' }}>
      <Navigation />
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <h1>Intake for {displayDate}</h1>
        <form action={signOut}>
          <button type="submit" style={{ padding: '0.5rem 1rem', cursor: 'pointer' }}>
            Sign Out
          </button>
        </form>
      </div>

      <DateSelector />

      <div style={{ marginBottom: '1rem', padding: '0.5rem', backgroundColor: '#f0f0f0' }}>
        <strong>Phase:</strong> {phase}
      </div>

      <div style={{ marginBottom: '2rem' }}>
        <h2>Quick Add Intake</h2>
        <IntakeForm supplements={supplements || []} />
      </div>

      <div>
        <h2>Supplement Status</h2>
        <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '1rem' }}>
          <thead>
            <tr style={{ borderBottom: '2px solid #333' }}>
              <th style={{ textAlign: 'left', padding: '0.75rem' }}>Supplement</th>
              <th style={{ textAlign: 'right', padding: '0.75rem' }}>Today&apos;s Total</th>
              <th style={{ textAlign: 'right', padding: '0.75rem' }}>Target Min</th>
              <th style={{ textAlign: 'right', padding: '0.75rem' }}>Target Max</th>
              <th style={{ textAlign: 'center', padding: '0.75rem' }}>Status</th>
            </tr>
          </thead>
          <tbody>
            {supplementData.map((sup) => (
              <tr key={sup.id} style={{ borderBottom: '1px solid #ddd' }}>
                <td style={{ padding: '0.75rem' }}>{sup.name}</td>
                <td style={{ textAlign: 'right', padding: '0.75rem' }}>
                  {sup.total_today.toFixed(2)} {sup.default_unit}
                </td>
                <td style={{ textAlign: 'right', padding: '0.75rem' }}>
                  {sup.target_min !== null ? `${sup.target_min} ${sup.default_unit}` : '-'}
                </td>
                <td style={{ textAlign: 'right', padding: '0.75rem' }}>
                  {sup.target_max !== null ? `${sup.target_max} ${sup.default_unit}` : '-'}
                </td>
                <td style={{ textAlign: 'center', padding: '0.75rem' }}>
                  <span
                    style={{
                      padding: '0.25rem 0.5rem',
                      borderRadius: '4px',
                      backgroundColor:
                        sup.status === 'Over'
                          ? '#ffcccc'
                          : sup.status === 'Under'
                          ? '#ffffcc'
                          : sup.status === 'On track'
                          ? '#ccffcc'
                          : '#e0e0e0',
                    }}
                  >
                    {sup.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

