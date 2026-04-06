'use client'

import { useRouter, useSearchParams, usePathname } from 'next/navigation'

interface DateSelectorProps {
  basePath?: string
}

export default function DateSelector({ basePath }: DateSelectorProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const pathname = usePathname()
  const selectedDate = searchParams.get('date') || new Date().toISOString().split('T')[0]
  const path = basePath || pathname

  function handleDateChange(date: string) {
    const params = new URLSearchParams(searchParams.toString())
    if (date === new Date().toISOString().split('T')[0]) {
      params.delete('date') // Remove date param if it's today
    } else {
      params.set('date', date)
    }
    router.push(`${path}?${params.toString()}`)
  }

  return (
    <div style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
      <label htmlFor="date-selector" style={{ fontWeight: '500' }}>
        Date:
      </label>
      <input
        id="date-selector"
        type="date"
        value={selectedDate}
        onChange={(e) => handleDateChange(e.target.value)}
        max={new Date().toISOString().split('T')[0]} // Don't allow future dates
        style={{
          padding: '0.5rem',
          border: '1px solid #ccc',
          borderRadius: '4px',
          fontSize: '16px',
        }}
      />
      <button
        onClick={() => {
          const today = new Date().toISOString().split('T')[0]
          handleDateChange(today)
        }}
        style={{
          padding: '0.5rem 1rem',
          backgroundColor: '#f0f0f0',
          border: '1px solid #ccc',
          borderRadius: '4px',
          cursor: 'pointer',
        }}
      >
        Today
      </button>
    </div>
  )
}


