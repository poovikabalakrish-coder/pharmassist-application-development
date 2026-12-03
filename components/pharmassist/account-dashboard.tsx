import { HeartPulse } from 'lucide-react'
import { listAccessRequests, updateAccess } from '@/lib/pharmassist/admin-actions'
import { getPatientData } from '@/lib/pharmassist/patient-data'
import { SignOut } from './sign-out'

export async function AccountDashboard({ name, role, status }: { name: string; role: string; status: string }) {
  const requests = status === 'approved' && role === 'Admin' ? await listAccessRequests() : []
  const data = status === 'approved' && role === 'Patient' ? await getPatientData() : null
  return <main className="account-page"><header className="account-header"><div className="auth-brand"><HeartPulse aria-hidden="true" /><span>PHARMASSIST</span></div><SignOut /></header><div className="account-content">
    <p className="auth-kicker">YOUR WORKSPACE</p><h1>Welcome, {name}</h1>
    {status !== 'approved' ? <section className="account-panel"><h2>Access {status === 'rejected' ? 'not approved' : 'pending'}</h2><p>An administrator must review your account before you can access the workspace.</p></section> : role === 'Patient' ? <>
      {!data ? <section className="account-panel"><h2>Patient record unavailable</h2><p>Ask your administrator to link your approved account to a patient record.</p></section> : <>
        <section className="account-panel"><h2>My health profile</h2><p>{data.patient.name} · {data.patient.id}</p><p><strong>Allergies:</strong> {data.patient.allergies.join(', ') || 'None recorded'}</p><p><strong>Current medications:</strong> {data.patient.currentMedications.join(', ') || 'None recorded'}</p><p><strong>Conditions:</strong> {data.patient.conditions.join(', ') || 'None recorded'}</p></section>
        <section className="account-panel"><h2>My prescriptions</h2>{data.prescriptions.length ? data.prescriptions.map((order) => <article className="account-order" key={order.id}><h3>{order.medicines.map((medicine) => medicine.name).join(', ')}</h3><p>{order.id} · {order.status} · {order.prescribedBy}</p>{order.medicines.map((medicine) => <p key={medicine.id}>{medicine.strength} · {medicine.dosage} · {medicine.frequency} · {medicine.duration} · {medicine.route}{medicine.instructions ? ` · ${medicine.instructions}` : ''}</p>)}</article>) : <p>No approved prescriptions to display.</p>}</section>
      </>}
    </> : role === 'Admin' ? <section className="account-panel"><h2>Account access</h2><p>Verify each person&apos;s identity and role independently before granting access. Patient accounts must be linked to the correct patient ID.</p>{requests.map((request) => <form className="account-request" key={request.userId} action={updateAccess}><input type="hidden" name="userId" value={request.userId} /><div><strong>{request.name}</strong><p>{request.email}</p></div><label>Role<select name="role" defaultValue={request.role}><option>Patient</option><option>Doctor</option><option>Pharmacist</option><option>Nurse</option><option>Admin</option></select></label><label>Status<select name="status" defaultValue={request.status}><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option></select></label><label>Patient ID<input name="patientId" defaultValue={request.patientId ?? ''} maxLength={40} /></label><button type="submit" className="auth-submit">Save</button></form>)}</section> : <section className="account-panel"><h2>Staff workspace temporarily unavailable</h2><p>The existing demo workflows are disabled while server-side role checks are being implemented. Your account is approved as {role}.</p></section>}
    <p className="auth-footer">Engineering prototype · Not for clinical use · Synthetic records only</p>
  </div></main>
}
