'use client'

import { useEffect, useState } from 'react'
import { Barcode, Check, ChevronDown, PackageCheck, Pill, ScanLine, Search, ShieldAlert, Warehouse } from 'lucide-react'
import type { AppState, Role } from '@/lib/pharmassist/types'
import { findCatalogMedicine } from '@/lib/pharmassist/rules'
import { EmptyState, PageTitle, StatusBadge, formatDateTime, getPatientName } from './common'

export function DispensingView({
  state,
  role,
  saving,
  onDispense,
}: {
  state: AppState
  role: Role
  saving: boolean
  onDispense: (prescriptionId: string, medicineId: string, barcode: string) => void
}) {
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState('')
  const [selectedMedicineId, setSelectedMedicineId] = useState('')
  const [barcode, setBarcode] = useState('')
  const approved = state.prescriptions.filter((item) => item.status === 'Approved for Dispensing' && item.patientId.toLowerCase().includes(search.toLowerCase()))
  const selected = approved.find((item) => item.id === selectedId) ?? approved[0]
  const patient = selected ? state.patients.find((item) => item.id === selected.patientId) : undefined
  const remaining = selected?.medicines.filter((medicine) => !state.dispensingHistory.some((record) => record.prescriptionId === selected.id && record.medicineId === medicine.id)) ?? []
  const selectedMedicine = remaining.find((medicine) => medicine.id === selectedMedicineId) ?? remaining[0]
  const catalog = selectedMedicine ? findCatalogMedicine(selectedMedicine.name) : undefined
  const compartment = catalog ? state.cabinet.find((item) => item.barcode === catalog.barcode) : undefined
  const barcodeMatches = Boolean(barcode.trim() && catalog?.barcode === barcode.trim())
  const canDispense = role === 'Pharmacist' && Boolean(selected && patient && selectedMedicine && barcodeMatches && compartment && compartment.quantity > 0)

  useEffect(() => {
    setBarcode('')
  }, [selected?.id, selectedMedicine?.id])
  const lowStock = state.cabinet.filter((item) => item.quantity <= item.lowAt)
  const history = [...state.dispensingHistory].sort((a, b) => b.dispensedAt.localeCompare(a.dispensedAt)).slice(0, 8)

  return (
    <div className="pa-content-stack">
      <PageTitle eyebrow="DISPENSE · BARCODE VALIDATION" title="Smart dispensing" description="Select an approved prescription, match the product barcode, and confirm stock in the smart cabinet." action={<span className="pa-live-indicator"><span /> Cabinet online</span>} />
      {role !== 'Pharmacist' ? <div className="pa-inline-notice notice-blue">Dispensing actions are available in the Pharmacist demo role. Switch roles above to continue.</div> : null}
      <div className="pa-dispense-grid">
        <section className="pa-panel pa-approved-list" aria-labelledby="approved-title">
          <div className="pa-panel-heading"><div><div className="pa-eyebrow">VERIFIED ORDERS</div><h2 id="approved-title">Ready to dispense <span className="pa-count-pill">{approved.length}</span></h2></div></div>
          <label className="pa-list-search pa-list-search-full"><Search /><input aria-label="Search approved prescriptions by patient ID" placeholder="Search patient ID" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
          {approved.length ? <div className="pa-approved-orders">{approved.map((item) => <button type="button" key={item.id} className={`pa-approved-order ${selected?.id === item.id ? 'pa-approved-order-active' : ''}`} onClick={() => { setSelectedId(item.id); setSelectedMedicineId(''); setBarcode('') }}><span className="pa-approved-order-icon"><Pill /></span><span className="pa-approved-order-copy"><strong>{getPatientName(state.patients, item.patientId)}</strong><span>{item.patientId} · {item.id}</span><span>{item.medicines.map((medicine) => medicine.name).join(', ')}</span></span><ChevronDown /></button>)}</div> : <EmptyState title="No orders ready" description="Verified and approved orders will appear here." icon={<PackageCheck />} />}
          <div className="pa-list-bottom"><span>Patient lookup</span><strong>Search by patient ID</strong></div>
        </section>

        <section className="pa-dispense-detail">
          {selected && patient && selectedMedicine ? <>
            <div className="pa-panel pa-dispense-order-card">
              <div className="pa-panel-heading"><div><div className="pa-eyebrow">DISPENSE ORDER</div><h2>{selected.id}</h2></div><StatusBadge status={selected.status} /></div>
              <div className="pa-patient-summary"><div className="pa-patient-summary-icon"><span>{patient.name.split(' ').map((part) => part[0]).join('')}</span></div><div className="pa-patient-summary-main"><strong>{patient.name}</strong><span>{patient.id} · {patient.age} years · {patient.sex}</span></div><div className="pa-dispense-verified"><Check /> Identity on order</div></div>
              <div className="pa-dispense-medicine"><div><span>Medicine</span><strong>{selectedMedicine.name} <span>{selectedMedicine.strength}</span></strong><small>{selectedMedicine.dosage} · {selectedMedicine.frequency} · {selectedMedicine.route}</small></div><label className="pa-field pa-medicine-select"><span>Order line</span><select value={selectedMedicine.id} onChange={(event) => { setSelectedMedicineId(event.target.value); setBarcode('') }}>{remaining.map((medicine) => <option value={medicine.id} key={medicine.id}>{medicine.name} · {medicine.strength}</option>)}</select></label></div>
              <div className="pa-scan-panel"><div className="pa-scan-panel-heading"><div className="pa-scan-icon"><Barcode /></div><div><strong>Medicine barcode match</strong><span>Use a scanner or enter the printed demo code.</span></div><StatusBadge status={barcodeMatches ? 'pass' : 'neutral'}>{barcodeMatches ? 'MATCHED' : 'WAITING'}</StatusBadge></div><label className="pa-field"><span>Scanned medicine barcode</span><div className="pa-input-with-icon"><ScanLine /><input value={barcode} onChange={(event) => setBarcode(event.target.value)} placeholder="Enter barcode from package" autoComplete="off" /></div></label><div className="pa-scan-reference">Expected demo code <code>{catalog?.barcode ?? 'Not in demo catalog'}</code></div>{barcode && !barcodeMatches ? <div className="pa-inline-error"><ShieldAlert />Barcode does not match the selected medicine.</div> : null}</div>
              <div className="pa-cabinet-match"><div className="pa-cabinet-icon"><Warehouse /></div><div><span>Smart cabinet compartment</span><strong>{compartment ? `${compartment.location} · ${compartment.medicineName} ${compartment.strength}` : 'No configured compartment'}</strong></div><div className={compartment && compartment.quantity > compartment.lowAt ? 'pa-stock-good' : 'pa-stock-low'}>{compartment ? `${compartment.quantity} units` : 'Unavailable'}</div></div>
              <div className="pa-dispense-actions"><span>{remaining.length} medicine{remaining.length === 1 ? '' : 's'} remaining on this order</span><button type="button" className="pa-button pa-button-primary" disabled={!canDispense || saving} onClick={() => selected && selectedMedicine && onDispense(selected.id, selectedMedicine.id, barcode.trim())}><PackageCheck /> Confirm dispense</button></div>
            </div>
          </> : <div className="pa-panel pa-dispense-empty"><EmptyState title="Select an approved prescription" description="An order must pass medication verification before it can be dispensed." icon={<PackageCheck />} /></div>}
        </section>
      </div>

      <div className="pa-bottom-two-col">
        <section className="pa-panel" aria-labelledby="cabinet-title"><div className="pa-panel-heading"><div><div className="pa-eyebrow">CONNECTED CABINET · DEMO INVENTORY</div><h2 id="cabinet-title">Compartment status</h2></div><span className="pa-stock-summary">{lowStock.length} low stock</span></div><div className="pa-cabinet-table">{state.cabinet.slice(0, 6).map((item) => <div className="pa-cabinet-row" key={item.id}><span className="pa-cabinet-location">{item.location}</span><span className="pa-cabinet-name"><strong>{item.medicineName}</strong><small>{item.strength} · {item.barcode}</small></span><span className={item.quantity <= item.lowAt ? 'pa-quantity-low' : 'pa-quantity-good'}>{item.quantity} units</span><span className={`pa-stock-pill ${item.quantity <= item.lowAt ? 'stock-low' : 'stock-ok'}`}>{item.quantity <= item.lowAt ? 'Low' : 'In stock'}</span></div>)}</div></section>
        <section className="pa-panel" aria-labelledby="dispense-history-title"><div className="pa-panel-heading"><div><div className="pa-eyebrow">FULFILLMENT LOG</div><h2 id="dispense-history-title">Recent dispensing</h2></div><span className="pa-count-pill">{state.dispensingHistory.length}</span></div>{history.length ? <div className="pa-history-list">{history.map((record) => <div className="pa-history-row" key={record.id}><span className="pa-history-check"><Check /></span><span><strong>{record.medicineName}</strong><small>{record.patientId} · {record.prescriptionId} · {record.dispensedBy}</small></span><time>{formatDateTime(record.dispensedAt)}</time></div>)}</div> : <div className="pa-empty-inline">No medicine has been dispensed yet.</div>}</section>
      </div>
    </div>
  )
}
