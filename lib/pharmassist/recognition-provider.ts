export interface RecognizedPrescriptionFields {
  patientId: string
  name: string
  strength: string
  dosage: string
  frequency: string
  duration: string
  route: string
  instructions: string
}

export interface PrescriptionRecognitionProvider {
  recognize(image: File): Promise<RecognizedPrescriptionFields>
}

export type RecognitionResult =
  | { mode: 'provider'; fields: RecognizedPrescriptionFields }
  | { mode: 'demo'; reason: string }

export async function runPrescriptionRecognition(
  image: File,
  provider?: PrescriptionRecognitionProvider,
): Promise<RecognitionResult> {
  if (!provider) {
    return {
      mode: 'demo',
      reason: `No OCR provider is configured for ${image.name}. The image was not analyzed.`,
    }
  }

  return { mode: 'provider', fields: await provider.recognize(image) }
}
