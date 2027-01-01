import { useState } from 'react'
import type { Profile } from '../types'

interface Props {
  onSave: (p: Profile) => void
  onCancel?: () => void
}

// Shown alone, centred, until the active profile has a username and FIO key.
export function Onboarding({ onSave, onCancel }: Props) {
  const [user, setUser] = useState('')
  const [key, setKey] = useState('')
  const ready = user.trim() !== '' && key.trim() !== ''
  return (
    <div className="onboarding">
      <form
        className="menu-body form"
        onSubmit={(e) => { e.preventDefault(); if (ready) onSave({ user: user.trim(), key: key.trim() }) }}
      >
        <h3>Welcome to Prunco</h3>
        <p className="muted">Enter your Prosperous Universe username and FIO API key. They are stored only in this browser.</p>
        <label>Username<input autoFocus value={user} onChange={(e) => setUser(e.target.value)} autoComplete="off" /></label>
        <label>FIO key<input type="password" value={key} onChange={(e) => setKey(e.target.value)} autoComplete="off" /></label>
        <div className="row">
          <button type="submit" disabled={!ready}>Save</button>
          {onCancel && <button type="button" onClick={onCancel}>Cancel</button>}
        </div>
      </form>
    </div>
  )
}
