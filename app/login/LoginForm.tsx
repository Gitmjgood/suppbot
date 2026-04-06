'use client'

import { useState } from 'react'

interface LoginFormProps {
  signIn: (formData: FormData) => Promise<void>
  signUp: (formData: FormData) => Promise<void>
}

export default function LoginForm({ signIn, signUp }: LoginFormProps) {
  const [isSignUp, setIsSignUp] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(formData: FormData) {
    setError(null)
    setLoading(true)
    try {
      if (isSignUp) {
        await signUp(formData)
      } else {
        await signIn(formData)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      setLoading(false)
    }
  }

  return (
    <form action={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <div>
        <label htmlFor="email" style={{ display: 'block', marginBottom: '0.5rem' }}>
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          style={{ width: '100%', padding: '0.5rem', boxSizing: 'border-box' }}
        />
      </div>
      <div>
        <label htmlFor="password" style={{ display: 'block', marginBottom: '0.5rem' }}>
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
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
        {loading ? 'Loading...' : isSignUp ? 'Sign Up' : 'Sign In'}
      </button>
      <button
        type="button"
        onClick={() => setIsSignUp(!isSignUp)}
        style={{ padding: '0.5rem', cursor: 'pointer' }}
      >
        {isSignUp ? 'Already have an account? Sign in' : "Don't have an account? Sign up"}
      </button>
    </form>
  )
}

