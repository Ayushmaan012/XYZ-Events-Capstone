import { useEffect,useState } from 'react'
import { Download, FileSpreadsheet } from 'lucide-react'
import api,{getError} from '../api'
export function ReportsPage(){
  const [rows,setRows]=useState([]),[error,setError]=useState('')
  useEffect(()=>{api.get('/reports/events').then(r=>setRows(r.data)).catch(e=>setError(getError(e)))},[])
  function exportCsv(){
    const header=['Event','Status','Capacity','Confirmed','Waitlisted','Cancelled']
    const body=rows.map(r=>[r.title,r.status,r.capacity,r.confirmed,r.waitlisted,r.cancelled])
    const csv=[header,...body].map(row=>row.map(v=>`"${String(v??'').replaceAll('"','""')}"`).join(',')).join('\n')
    const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8;'}))
    const a=document.createElement('a');a.href=url;a.download='xyz-events-report.csv';a.click();URL.revokeObjectURL(url)
  }
  return <div className="page-stack"><div className="page-intro-row"><div><h2>Event performance</h2><p className="muted">A clear view of registrations, available seats and waitlist demand.</p></div><button className="btn btn-outline" onClick={exportCsv} disabled={!rows.length}><Download size={16}/> Export CSV</button></div>
    {error&&<div className="alert error">{error}</div>}
    <div className="report-summary"><div><FileSpreadsheet/><span>EVENTS IN REPORT</span><b>{rows.length}</b></div><div><span>CONFIRMED REGISTRATIONS</span><b>{rows.reduce((a,r)=>a+r.confirmed,0)}</b></div><div><span>WAITLISTED PARTICIPANTS</span><b>{rows.reduce((a,r)=>a+r.waitlisted,0)}</b></div><div><span>CANCELLED BOOKINGS</span><b>{rows.reduce((a,r)=>a+r.cancelled,0)}</b></div></div>
    <div className="table-card"><div className="table-heading"><div><h3>Event-wise breakdown</h3><p>Registration status and capacity for each event.</p></div></div><div className="table-scroll"><table><thead><tr><th>EVENT</th><th>STATUS</th><th>CAPACITY</th><th>CONFIRMED</th><th>WAITLIST</th><th>CANCELLED</th><th>UTILISATION</th></tr></thead><tbody>{rows.map(r=><tr key={r.eventId}><td><b>{r.title}</b></td><td><span className={`status status-${r.status.toLowerCase()}`}>{r.status}</span></td><td>{r.capacity}</td><td>{r.confirmed}</td><td>{r.waitlisted}</td><td>{r.cancelled}</td><td><div className="util-cell"><div className="capacity-track"><div style={{width:`${Math.min(100,r.confirmed/r.capacity*100)}%`}}/></div><small>{Math.round(r.confirmed/r.capacity*100)}%</small></div></td></tr>)}</tbody></table></div>{!rows.length&&<div className="empty-state">No event report data yet.</div>}</div>
  </div>
}
