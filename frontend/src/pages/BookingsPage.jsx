import { useEffect, useState } from 'react'
import { CalendarDays, Clock3, MapPin, Ticket, XCircle } from 'lucide-react'
import api, { getError } from '../api'
export function BookingsPage(){
  const [items,setItems]=useState([]),[error,setError]=useState(''),[message,setMessage]=useState('')
  async function load(){const {data}=await api.get('/bookings/mine');setItems(data)}
  useEffect(()=>{load().catch(e=>setError(getError(e)))},[])
  async function cancel(id){if(!confirm('Cancel this booking?'))return;try{await api.patch(`/bookings/${id}/cancel`);setMessage('Booking cancelled.');await load()}catch(e){setError(getError(e))}}
  return <div className="page-stack"><div className="page-intro-row"><div><h2>Your registrations</h2><p className="muted">All your confirmed seats, waitlist entries and past bookings in one place.</p></div><div className="count-chip"><Ticket size={16}/>{items.length} records</div></div>
    {error&&<div className="alert error">{error}</div>}{message&&<div className="alert success">{message}</div>}
    <div className="table-card"><div className="table-scroll"><table><thead><tr><th>EVENT</th><th>DATE & VENUE</th><th>BOOKED ON</th><th>STATUS</th><th></th></tr></thead><tbody>{items.map(b=><tr key={b.id}><td><b>{b.eventTitle}</b><small>Booking #{b.id}</small></td><td>{new Date(b.startAtUtc).toLocaleDateString('en-IN')}<small>{b.venue}</small></td><td>{new Date(b.bookedAtUtc).toLocaleDateString('en-IN')}</td><td><span className={`status status-${b.status.toLowerCase()}`}>{b.status}</span></td><td>{b.status!=='Cancelled'&&<button className="btn btn-danger-ghost btn-sm" onClick={()=>cancel(b.id)}><XCircle size={14}/> Cancel</button>}</td></tr>)}</tbody></table></div>{!items.length&&<div className="empty-state"><Ticket/><b>No bookings yet</b><p>When you register for an event, it will appear here.</p></div>}</div>
  </div>
}
