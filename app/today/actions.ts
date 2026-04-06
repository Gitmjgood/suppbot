'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

export async function logIntake(formData: FormData) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    throw new Error('Not authenticated')
  }

  const supplementId = formData.get('supplement_id') as string
  const amount = parseFloat(formData.get('amount') as string)
  const unit = formData.get('unit') as string

  // Validate amount
  if (isNaN(amount) || amount <= 0) {
    throw new Error('Amount must be a positive number')
  }

  // Fetch the supplement to verify the unit matches
  const { data: supplement, error: supplementError } = await supabase
    .from('supplements')
    .select('default_unit')
    .eq('id', supplementId)
    .single()

  if (supplementError || !supplement) {
    throw new Error('Supplement not found')
  }

  // Enforce unit matching
  if (supplement.default_unit !== unit) {
    throw new Error(`Unit must be ${supplement.default_unit}`)
  }

  // Insert into intake_logs
  const { error: insertError } = await supabase.from('intake_logs').insert({
    user_id: user.id,
    supplement_id: supplementId,
    amount,
    unit,
  })

  if (insertError) {
    throw new Error(`Failed to log intake: ${insertError.message}`)
  }

  // Revalidate the /today page
  revalidatePath('/today')
}

