import { useEffect, useState } from 'react'
import { CalendarDays, MapPin, Users, Plus, Search, X, Pencil, Send, Ban, ClipboardList } from 'lucide-react'
import api, { getError } from '../api'
import { useAuth } from '../auth'

const blank = { title:'', description:'', category:'Technology', venue:'', startAtUtc:'', endAtUtc:'', capacity:50 }
export function EventsPage() {
  const { hasRole } = useAuth()
  const manager = hasRole('SuperAdmin','EventOrganiser')
  const [events,setEvents] = useState([])
  const [query,setQuery] = useState('')
  const [showForm,setShowForm] = useState(false)
  const [editing,setEditing] = useState(null)
  const [form,setForm] = useState(blank)
  const [error,setError] = useState('')
  const [message,setMessage] = useState('')
  const [busy,setBusy] = useState(false)
  async function load(){ const {data}=await api.get('/events', {params:{includeDrafts:manager}}); setEvents(data) }
  useEffect(()=>{load().catch(e=>setError(getError(e)))},[])
  function openCreate(){setEditing(null);setForm(blank);setShowForm(true);setError('')}
  function openEdit(e){setEditing(e.id);setForm({...e,startAtUtc:e.startAtUtc.slice(0,16),endAtUtc:e.endAtUtc.slice(0,16)});setShowForm(true);setError('')}
  async function save(e){
    e.preventDefault();setBusy(true);setError('');setMessage('')
    try{
      const payload={...form,capacity:Number(form.capacity),startAtUtc:new Date(form.startAtUtc).toISOString(),endAtUtc:new Date(form.endAtUtc).toISOString()}
      if(editing) await api.put(`/events/${editing}`,payload); else await api.post('/events',payload)
      setShowForm(false);setMessage(editing?'Event updated.':'Event created as draft.');await load()
    }catch(err){setError(getError(err))}finally{setBusy(false)}
  }
  async function action(id,kind){
    setError('');setMessage('')
    try{await api.patch(`/events/${id}/${kind}`);setMessage(kind==='publish'?'Event published.':'Event cancelled.');await load()}
    catch(e){setError(getError(e))}
  }
  const visible=events.filter(e=>`${e.title} ${e.category} ${e.venue}`.toLowerCase().includes(query.toLowerCase()))
  return <div className="page-stack">
    <div className="page-intro-row"><div><h2>{manager?'Events workspace':'Find your next event'}</h2><p className="muted">{manager?'Create experiences, publish events and keep track of capacity.':'Explore published events and reserve your place.'}</p></div>{manager&&<button className="btn btn-primary" onClick={openCreate}><Plus size={17}/> Create event</button>}</div>
    {error&&<div className="alert error">{error}</div>}{message&&<div className="alert success">{message}</div>}
    <div className="toolbar"><div className="search-box"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search events, categories or venues…"/></div><span className="muted small">{visible.length} event{visible.length!==1?'s':''}</span></div>
    <div className="events-list">{visible.map(event=><EventCard key={event.id} event={event} manager={manager} onEdit={openEdit} onAction={action} onRefresh={load}/>)}
      {!visible.length&&<div className="empty-state"><CalendarDays size={28}/><b>No events found</b><p>Try another search or create a new event.</p></div>}
    </div>
    {showForm&&<div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&setShowForm(false)}><div className="modal"><div className="modal-head"><div><span className="eyebrow">{editing?'UPDATE EVENT':'NEW EVENT'}</span><h3>{editing?'Edit event':'Create an event'}</h3></div><button className="icon-button" onClick={()=>setShowForm(false)}><X/></button></div>
      {error&&<div className="alert error">{error}</div>}
      <form className="form-grid" onSubmit={save}>
        <label className="span-2">Event title<input required maxLength="160" value={form.title} onChange={e=>setForm({...form,title:e.target.value})} placeholder="e.g. Future of Cloud Engineering"/></label>
        <label>Category<select value={form.category} onChange={e=>setForm({...form,category:e.target.value})}>{['Technology','Workshop','Conference','Training','Webinar','Hackathon','Cultural','Other'].map(x=><option>{x}</option>)}</select></label>
        <label>Venue<input required value={form.venue} onChange={e=>setForm({...form,venue:e.target.value})} placeholder="Venue or online"/></label>
        <label>Starts at<input required type="datetime-local" value={form.startAtUtc} onChange={e=>setForm({...form,startAtUtc:e.target.value})}/></label>
        <label>Ends at<input required type="datetime-local" value={form.endAtUtc} onChange={e=>setForm({...form,endAtUtc:e.target.value})}/></label>
        <label>Seat capacity<input required type="number" min="1" max="100000" value={form.capacity} onChange={e=>setForm({...form,capacity:e.target.value})}/></label>
        <label className="span-2">Description<textarea rows="4" value={form.description} onChange={e=>setForm({...form,description:e.target.value})} placeholder="Tell participants what this event is about…"/></label>
        <div className="modal-actions span-2"><button type="button" className="btn btn-ghost" onClick={()=>setShowForm(false)}>Cancel</button><button className="btn btn-primary" disabled={busy}>{busy?'Saving…':'Save as draft'}</button></div>
      </form>
    </div></div>}
  </div>
}
function EventCard({event,manager,onEdit,onAction,onRefresh}){
  const {hasRole}=useAuth()
  const [feedback,setFeedback]=useState('')
  const [busy,setBusy]=useState(false)
  async function book(){
    setBusy(true);setFeedback('')
    try{const {data}=await api.post(`/bookings/${event.id}`);setFeedback(data.message);await onRefresh()}
    catch(e){setFeedback(getError(e))}finally{setBusy(false)}
  }
  const full=event.confirmedCount>=event.capacity
  return <article className="event-card"><div className="event-card-art"><div className="art-orbit"/><span>{event.category}</span><CalendarDays size={38}/></div><div className="event-card-content"><div className="event-card-top"><span className={`status status-${event.status.toLowerCase()}`}>{event.status}</span><span className="event-date">{new Date(event.startAtUtc).toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'})}</span></div><h3>{event.title}</h3><p className="event-description">{event.description||'More details will be announced soon.'}</p><div className="event-meta"><span><MapPin size={15}/>{event.venue}</span><span><Users size={15}/>{event.confirmedCount} / {event.capacity} seats</span></div>
    <div className="capacity-track"><div style={{width:`${Math.min(100,event.confirmedCount/event.capacity*100)}%`}}/></div>
    {feedback&&<div className="inline-feedback">{feedback}</div>}
    <div className="event-card-actions">{manager?<><button className="btn btn-outline btn-sm" onClick={()=>onEdit(event)}><Pencil size={14}/> Edit</button>{event.status==='Draft'&&<button className="btn btn-primary btn-sm" onClick={()=>onAction(event.id,'publish')}><Send size={14}/> Publish</button>}{event.status==='Published'&&<button className="btn btn-danger-ghost btn-sm" onClick={()=>onAction(event.id,'cancel')}><Ban size={14}/> Cancel event</button>}<button className="btn btn-ghost btn-sm" onClick={()=>api.get(`/bookings/event/${event.id}`).then(({data})=>setFeedback(`${data.length} registrations: ${data.map(b=>`${b.participantName} (${b.status})`).join(', ')||'none yet'}`)).catch(e=>setFeedback(getError(e)))}><ClipboardList size={14}/> Attendees</button></>:hasRole('Participant')&&<button className="btn btn-primary btn-sm" disabled={busy||event.status!=='Published'} onClick={book}>{busy?'Processing…':full?'Join waitlist':'Register now'}</button>}</div>
  </div></article>
}
