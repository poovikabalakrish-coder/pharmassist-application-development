'use client'

import { useEffect, useRef, useState, type DragEvent, type FormEvent } from 'react'
import { AlertTriangle, Check, FileImage, ImageUp, RotateCcw, ShieldAlert, UploadCloud } from 'lucide-react'
import type { AppState, MedicationOrder, Role, PrescriptionStatus } from '@/lib/pharmassist/types'
import { runPrescriptionRecognition } from '@/lib/pharmassist/recognition-provider'
import { PageTitle } from './common'

type ExtractedFields = {
  patientId: string
  name: string
  strength: string
  dosage: string
  frequency: string
  duration: string
  route: string
  instructions: string
}

const demoFields: ExtractedFields = {
  patientId: 'PT-2042', name: 'Lisinopril', strength: '10 mg', dosage: '1 tablet',
  frequency: 'Once daily', duration: '30 days', route: 'Oral', instructions: 'Take at the same time each day.',
}

export function RecognitionView({
  state,
  role,
  saving,
  onCreate,
}: {
  state: AppState
  role: Role
  saving: boolean
  onCreate: (input: { patientId: string; medicines: MedicationOrder[]; note: string }, status: PrescriptionStatus) => Promise<boolean>
}) {
  const fileInput = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState('')
  const [fields, setFields] = useState<ExtractedFields | null>(null)
  const [error, setError] = useState('')
  const [dragging, setDragging] = useState(false)
  const [processing, setProcessing] = useState(false)
  const [extractionNote, setExtractionNote] = useState('')
  const isDoctor = role === 'Doctor'

  useEffect(() => {
    if (!file) { setPreview(''); return }
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  function acceptFile(nextFile?: File) {
    if (!nextFile) return
    if (!nextFile.type.startsWith('image/')) { setError('Choose an image file such as PNG, JPG, or WebP.'); return }
    if (nextFile.size > 8 * 1024 * 1024) { setError('Image must be 8 MB or smaller for this prototype.'); return }
    setError('')
    setFields(null)
    setFile(nextFile)
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault()
    setDragging(false)
    acceptFile(event.dataTransfer.files[0])
  }

  async function processImage() {
    if (!file) return
    setProcessing(true)
    const result = await runPrescriptionRecognition(file)
    setExtractionNote(result.mode === 'demo' ? result.reason : 'Provider fields returned for professional review.')
    setFields(result.mode === 'provider' ? result.fields : { ...demoFields })
    setProcessing(false)
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!isDoctor || !fields) return
    const medicine: MedicationOrder = {
      id: `MED-${Math.random().toString(36).slice(2, 9)}`,
      name: fields.name.trim(), strength: fields.strength.trim(), dosage: fields.dosage.trim(),
      frequency: fields.frequency.trim(), duration: fields.duration.trim(), route: fields.route,
      instructions: fields.instructions.trim(),
    }
    if (await onCreate({ patientId: fields.patientId, medicines: [medicine], note: 'Handwritten image demo: sample fields were manually confirmed by the prescribing professional.' }, 'Awaiting Verification')) {
      setFields(null)
      setFile(null)
      setError('')
    }
  }

  function update(field: keyof ExtractedFields, value: string) {
    setFields((current) => current ? { ...current, [field]: value } : current)
  }

  return (
    <div className="pa-content-stack">
      <PageTitle eyebrow="PRESCRIBE · IMAGE ASSIST" title="AI prescription recognition" description="Upload an image, review a clearly labeled demo sample, and confirm every field before the doctor submits it." />
      <div className="pa-inline-notice notice-amber"><ShieldAlert aria-hidden="true" /><div><strong>Demo extraction mode · no OCR service is configured.</strong><span>The uploaded image is only previewed locally. Sample values are not read from the image and must be checked or corrected by a doctor.</span></div></div>
      {!isDoctor ? <div className="pa-inline-notice notice-blue">Only approved doctors can confirm extracted fields and submit an order.</div> : null}
      <div className="pa-recognition-grid">
        <section className="pa-panel pa-upload-panel" aria-labelledby="upload-title">
          <div className="pa-panel-heading"><div><div className="pa-eyebrow">STEP 01 · IMAGE INPUT</div><h2 id="upload-title">Handwritten prescription</h2></div><span className="pa-file-limit">Image · max 8 MB</span></div>
          <div className={`pa-dropzone ${dragging ? 'pa-dropzone-active' : ''} ${preview ? 'pa-dropzone-has-image' : ''}`} onDragOver={(event) => { event.preventDefault(); setDragging(true) }} onDragLeave={() => setDragging(false)} onDrop={handleDrop}>
            <input ref={fileInput} type="file" accept="image/*" className="pa-hidden-input" aria-label="Upload handwritten prescription image" onChange={(event) => acceptFile(event.target.files?.[0])} />
            {preview ? <div className="pa-image-preview"><img src={preview} alt="Uploaded handwritten prescription preview" /><div className="pa-image-overlay"><FileImage aria-hidden="true" /><div><strong>{file?.name}</strong><span>{file ? `${(file.size / 1024).toFixed(0)} KB · local preview only` : ''}</span></div><button type="button" className="pa-icon-button" aria-label="Remove uploaded image" onClick={() => { setFile(null); setFields(null) }}><RotateCcw /></button></div></div> : <div className="pa-drop-content"><div className="pa-upload-icon"><UploadCloud aria-hidden="true" /></div><strong>Drop prescription image here</strong><span>or choose an image from your device</span><button type="button" className="pa-button pa-button-light" onClick={() => fileInput.current?.click()}><ImageUp /> Choose image</button><small>PNG, JPG, and WebP are supported.</small></div>}
          </div>
          {error ? <div className="pa-inline-error" role="alert"><AlertTriangle />{error}</div> : null}
          {file && !fields ? <div className="pa-demo-process"><div><strong>Sample extraction is ready to load</strong><span>This action does not analyze the uploaded image.</span></div><button type="button" className="pa-button pa-button-primary" disabled={processing} onClick={processImage}>{processing ? 'Preparing sample…' : 'Load demo sample'} <Check /></button></div> : null}
          <div className="pa-upload-footnote"><span className="pa-secure-icon"><ShieldAlert aria-hidden="true" /></span><span>Do not upload real patient records. This prototype previews the selected file in your browser and does not store the image.</span></div>
        </section>

        <section className="pa-panel pa-extraction-panel" aria-labelledby="extraction-title">
          <div className="pa-panel-heading"><div><div className="pa-eyebrow">STEP 02 · DOCTOR CONFIRMATION</div><h2 id="extraction-title">Review prescription details</h2></div>{fields ? <span className="pa-demo-label">SAMPLE DATA</span> : null}</div>
          {fields ? (
            <form onSubmit={submit} className="pa-extraction-form">
              <div className="pa-inline-notice notice-blue notice-compact"><AlertTriangle aria-hidden="true" /><span>{extractionNote || 'Every value below is a sample, not an image recognition result.'} Confirm or correct each field.</span></div>
              <label className="pa-field"><span>Patient ID <b>*</b></span><select required value={fields.patientId} onChange={(event) => update('patientId', event.target.value)}>{state.patients.map((patient) => <option key={patient.id} value={patient.id}>{patient.id} · {patient.name}</option>)}</select></label>
              <div className="pa-field-row pa-field-row-two">
                <label className="pa-field"><span>Medicine name <b>*</b></span><input required value={fields.name} onChange={(event) => update('name', event.target.value)} /></label>
                <label className="pa-field"><span>Strength <b>*</b></span><input required value={fields.strength} onChange={(event) => update('strength', event.target.value)} /></label>
                <label className="pa-field"><span>Dosage <b>*</b></span><input required value={fields.dosage} onChange={(event) => update('dosage', event.target.value)} /></label>
                <label className="pa-field"><span>Frequency <b>*</b></span><input required value={fields.frequency} onChange={(event) => update('frequency', event.target.value)} /></label>
                <label className="pa-field"><span>Duration <b>*</b></span><input required value={fields.duration} onChange={(event) => update('duration', event.target.value)} /></label>
                <label className="pa-field"><span>Route <b>*</b></span><select value={fields.route} onChange={(event) => update('route', event.target.value)}><option>Oral</option><option>Topical</option><option>Intravenous</option><option>Other</option></select></label>
              </div>
              <label className="pa-field"><span>Instructions</span><textarea rows={2} value={fields.instructions} onChange={(event) => update('instructions', event.target.value)} /></label>
              <div className="pa-form-actions"><span>Submitting assigns a new prescription ID.</span><button className="pa-button pa-button-primary" type="submit" disabled={!isDoctor || saving}>Doctor confirms &amp; submits <Check /></button></div>
            </form>
          ) : <div className="pa-extraction-empty"><div className="pa-empty-illustration"><FileImage aria-hidden="true" /></div><strong>Details will appear here</strong><p>Upload an image and load the clearly labeled sample fields to review an end-to-end confirmation workflow.</p></div>}
        </section>
      </div>
    </div>
  )
}
