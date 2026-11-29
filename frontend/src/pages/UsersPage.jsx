import { useEffect, useState } from 'react'
import { Shield, UserCheck, UserX, Users } from 'lucide-react'
import api, { getError } from '../api'
export function UsersPage(){
  const [users,setUsers]=useState([]),[error,setError]=useState(''),[message,setMessage]=useState('')
  async function load(){const {data}=await api.get('/admin/users');setUsers(data)}
  useEffect(()=>{load().catch(e=>setError(getError(e)))},[])
  async function role(id,role){try{await api.patch(`/admin/users/${id}/role`,{role});setMessage(`Role changed to ${role}.`);await load()}catch(e){setError(getError(e))}}
  async function active(id){try{await api.patch(`/admin/users/${id}/active`);await load()}catch(e){setError(getError(e))}}
  return <div className="page-stack"><div className="page-intro-row"><div><h2>People & permissions</h2><p className="muted">Manage access levels for everyone in your event workspace.</p></div><div className="count-chip"><Users size={16}/>{users.length} users</div></div>
    {error&&<div className="alert error">{error}</div>}{message&&<div className="alert success">{message}</div>}
    <div className="table-card"><div className="table-scroll"><table><thead><tr><th>USER</th><th>JOINED</th><th>ROLE</th><th>ACCOUNT</th><th>CHANGE ROLE</th></tr></thead><tbody>{users.map(u=><tr key={u.id}><td><div className="user-cell"><div className="avatar avatar-table">{u.fullName?.[0]}</div><div><b>{u.fullName}</b><small>{u.email}</small></div></div></td><td>{new Date(u.createdAtUtc).toLocaleDateString('en-IN')}</td><td><span className="role-chip"><Shield size={13}/>{u.roles.join(', ')}</span></td><td><button className={`status-toggle ${u.isActive?'enabled':'disabled'}`} onClick={()=>active(u.id)}>{u.isActive?<><UserCheck size={14}/> Active</>:<><UserX size={14}/> Disabled</>}</button></td><td><select className="role-select" value={u.roles[0]||'Participant'} onChange={e=>role(u.id,e.target.value)}><option>Participant</option><option>EventOrganiser</option><option>SuperAdmin</option></select></td></tr>)}</tbody></table></div>{!users.length&&<div className="empty-state">No users found.</div>}</div>
    <div className="notice"><Shield size={17}/><div><b>Access control matters</b><p>New registrations always receive the Participant role. Only a Super Admin can assign elevated permissions.</p></div></div>
  </div>
}
