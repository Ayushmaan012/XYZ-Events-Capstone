import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Activity, ArrowRight, CalendarDays, ShieldCheck, Users } from 'lucide-react'
import { useAuth } from '../auth'
import { getError } from '../api'

export function AuthPage({ mode }) {
  const isRegister = mode === 'register'
  const { login, register } = useAuth()
  const nav = useNavigate()
  const [form, setForm] = useState({ fullName: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const update = e => setForm({ ...form, [e.target.name]: e.target.value })
  async function submit(e) {
    e.preventDefault(); setError(''); setBusy(true)
    try {
      if (isRegister) await register(form.fullName, form.email, form.password)
      else await login(form.email, form.password)
      nav('/')
    } catch (err) { setError(getError(err)) } finally { setBusy(false) }
  }
  return <div className="auth-layout">
    <div className="auth-visual"><div className="auth-brand"><div className="brand-mark"><Activity/></div><b>XYZ Events</b></div><div className="visual-copy"><span className="pill-light">EVENT MANAGEMENT, REIMAGINED</span><h1>Bring people<br/>together. <em>Better.</em></h1><p>One simple workspace to discover events, manage registrations and create experiences worth remembering.</p><div className="visual-stats"><div><CalendarDays/><b>Events</b><small>Plan with clarity</small></div><div><Users/><b>People</b><small>Stay connected</small></div><div><ShieldCheck/><b>Control</b><small>Secure by design</small></div></div></div><div className="visual-foot">XYZ EVENTS PVT LTD <span>•</span> YOUR EVENTS, IN ONE PLACE</div></div>
    <div className="auth-panel"><div className="auth-card"><div className="mobile-auth-brand"><div className="brand-mark"><Activity/></div><b>XYZ Events</b></div><span className="eyebrow">{isRegister ? 'CREATE YOUR ACCOUNT' : 'WELCOME BACK'}</span><h2>{isRegister ? 'Join the community' : 'Sign in to your workspace'}</h2><p className="muted">{isRegister ? 'Create an account to discover and book events.' : 'Enter your details to access your event workspace.'}</p>
      {error && <div className="alert error">{error}</div>}
      <form onSubmit={submit} className="form-stack">
        {isRegister && <label>Full name<input name="fullName" value={form.fullName} onChange={update} placeholder="Your full name" required minLength="2"/></label>}
        <label>Email address<input type="email" name="email" value={form.email} onChange={update} placeholder="you@example.com" required/></label>
        <label>Password<input type="password" name="password" value={form.password} onChange={update} placeholder="At least 8 characters" required minLength="8"/></label>
        <button className="btn btn-primary btn-wide" disabled={busy}>{busy ? 'Please wait…' : isRegister ? 'Create account' : 'Sign in'} <ArrowRight size={17}/></button>
      </form>
      <p className="auth-switch">{isRegister ? 'Already have an account?' : 'New to XYZ Events?'} <Link to={isRegister ? '/login' : '/register'}>{isRegister ? 'Sign in' : 'Create account'}</Link></p>
      <div className="auth-note"><ShieldCheck size={16}/> Your account is protected with secure authentication.</div>
    </div></div>
  </div>
}
