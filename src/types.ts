export type Language = 'en' | 'kn' | 'hi';

export type ThemeMode = 'light' | 'dark';

export type ScanStatus = 'likely_genuine' | 'suspicious' | 'do_not_use' | 'unclear';

export type CheckOutcome = 'pass' | 'warn' | 'fail';

export type DailyTimeSlot = 'morning' | 'afternoon' | 'night';

export interface DailyMedicineItem {
  id: string;
  name: string;
  subtitle: string;
  slot: DailyTimeSlot;
  lastTakenDate: string | null;
}

export interface SafetyChecks {
  expiry: CheckOutcome;
  batchNumber: CheckOutcome;
  manufacturer: CheckOutcome;
  spelling: CheckOutcome;
  printQuality: CheckOutcome;
}

export interface ExtractedMedicineData {
  brandName: string | null;
  genericName: string | null;
  batchNumber: string | null;
  manufacturingDate: string | null;
  expiryDate: string | null;
  manufacturer: string | null;
  licenseNumber: string | null;
}

export interface MedicineInfo {
  usedFor: string;
  howToTake?: string;
  sideEffects: string;
  precautions?: string;
  whenToSeeDoctor: string;
  storage?: string;
}

export interface AnalysisResult {
  imageQuality: 'clear' | 'unclear';
  status: ScanStatus;
  safetyScore: number | null;
  reasons: string[];
  nextStep: string;
  unclearReason: string | null;
  extracted: ExtractedMedicineData;
  safetyChecks?: SafetyChecks;
  medicineInfo: MedicineInfo | null;
  language: Language;
}

export interface TabletLookupResult {
  recognized: boolean;
  query: string;
  brandName: string;
  genericName: string;
  drugClass: string;
  composition: string;
  usedFor: string;
  howToTake: string;
  sideEffects: string;
  precautions: string;
  whenToSeeDoctor: string;
  storage: string;
  verificationTips: string[];
  unrecognizedReason: string | null;
  language: Language;
}

export interface InteractionResult {
  status: 'safe' | 'caution' | 'avoid';
  medicineA: string;
  medicineB: string;
  summary: string;
  details: string[];
  advice: string;
}

export interface ScanHistoryItem {
  id: string;
  kind?: 'scan' | 'lookup';
  scannedAt: string;
  thumbnailDataUrl: string;
  result?: AnalysisResult;
  lookupResult?: TabletLookupResult;
  reported?: boolean;
}
