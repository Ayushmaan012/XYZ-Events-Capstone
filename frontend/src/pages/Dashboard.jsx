import { useEffect, useState } from 'react'
import { ArrowUpRight, CalendarDays, CheckCircle2, ClipboardList, Users, Ticket, Clock3 } from 'lucide-react'
import { Link } from 'react-router-dom'
import api from '../api'
import { useAuth } from '../auth'
import { getError } from '../api'

function Stat({ label, value, note, icon: Icon, tone }) {
  return <div className="stat-card"><div className={`stat-icon ${tone}`}><Icon size={19}/></div><div className="stat-label">{label}</div><div className="stat-value">{value ?? '—'}</div><div className="stat-note">{note}</div></div>
}
export function Dashboard() {
  const { user, hasRole } = useAuth()
  const manager = hasRole('SuperAdmin', 'EventOrganiser')
  const [stats, setStats] = useState(null)
  const [events, setEvents] = useState([])
  const [bookings, setBookings] = useState([])
  const [error, setError] = useState('')
  useEffect(() => {
    if (manager) api.get('/reports/dashboard').then(r => setStats(r.data)).catch(e => setError(getError(e)))
    api.get('/events').then(r => setEvents(r.data)).catch(e => setError(getError(e)))
    if (!manager) api.get('/bookings/mine').then(r => setBookings(r.data)).catch(() => {})
  }, [manager])
  return <div className="page-stack">
    <div className="welcome-row"><div><span className="eyebrow">YOUR EVENT COMMAND CENTRE</span><h2>Good to see you, {user?.fullName?.split(' ')[0]} <span className="wave">✦</span></h2><p className="muted">{manager ? 'Here is what is happening across your events.' : 'Find something inspiring to attend next.'}</p></div><Link to="/events" className="btn btn-primary"><CalendarDays size={17}/>{manager ? 'Manage events' : 'Explore events'}</Link></div>
    {error && <div className="alert error">{error}</div>}
    {manager ? <div className="stats-grid">
      <Stat label="Total events" value={stats?.totalEvents} note="Across all statuses" icon={CalendarDays} tone="purple"/>
      <Stat label="Published events" value={stats?.publishedEvents} note="Visible to participants" icon={CheckCircle2} tone="green"/>
      <Stat label="Total bookings" value={stats?.totalBookings} note="Including cancelled" icon={Ticket} tone="orange"/>
      <Stat label="Confirmed seats" value={stats?.confirmedBookings} note="Active registrations" icon={Users} tone="blue"/>
    </div> : <div className="stats-grid">
      <Stat label="Upcoming events" value={events.filter(e => new Date(e.startAtUtc) > new Date()).length} note="Available to explore" icon={CalendarDays} tone="purple"/>
      <Stat label="My bookings" value={bookings.length} note="All booking records" icon={Ticket} tone="blue"/>
      <Stat label="Confirmed" value={bookings.filter(b => b.status === 'Confirmed').length} note="Your reserved seats" icon={CheckCircle2} tone="green"/>
      <Stat label="Waitlisted" value={bookings.filter(b => b.status === 'Waitlisted').length} note="Waiting for a seat" icon={Clock3} tone="orange"/>
    </div>}
    <div className="section-heading"><div><span className="eyebrow">WHAT'S ON</span><h3>{manager ? 'Recently available events' : 'Upcoming events'}</h3></div><Link to="/events" className="text-link">View all <ArrowUpRight size={15}/></Link></div>
    <div className="event-grid">{events.slice(0, 3).map(event => <EventMini key={event.id} event={event}/>)}
      {!events.length && <div className="empty-state">No published events yet. Check back soon.</div>}
    </div>
    {manager && <div className="insight-banner"><div className="insight-icon"><ClipboardList/></div><div><b>Keep your event operations on track</b><p>Review registrations, monitor capacity and download your event report.</p></div><Link to="/reports" className="btn btn-light">Open reports <ArrowUpRight size={16}/></Link></div>}
  </div>
}
function EventMini({ event }) {
  return <Link to="/events" className="event-mini"><div className="event-art"><span>{event.category || 'EVENT'}</span><CalendarDays size={34}/></div><div className="event-mini-body"><div className="event-date">{new Date(event.startAtUtc).toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'})}</div><b>{event.title}</b><p>{event.venue}</p><div className="event-mini-foot"><span>{event.confirmedCount}/{event.capacity} seats</span><span className="text-link">Details <ArrowUpRight size={14}/></span></div></div></Link>
}
