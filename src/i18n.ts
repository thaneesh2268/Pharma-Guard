import type { DailyTimeSlot, Language, ScanStatus } from './types';

export interface TranslationStrings {
  appName: string;
  heroTitle: string;
  heroSubtitle: string;
  largeTextToggleLabel: string;
  themeToggleToDark: string;
  themeToggleToLight: string;
  scanMedicineBtn: string;
  useCamera: string;
  uploadPhoto: string;
  dropHint: string;
  orDivider: string;
  searchTabletLabel: string;
  searchTabletPlaceholder: string;
  searchTabletBtn: string;
  speakTabletBtn: string;
  listeningLabel: string;
  voiceNotSupported: string;
  searchingTabletTitle: string;
  searchingTabletSubtitle: string;
  tryExamplesLabel: string;
  previewTitle: string;
  analyzeBtn: string;
  changePhotoBtn: string;
  analyzingTitle: string;
  analyzingSubtitle: string;
  retakePhotoBtn: string;
  scanAnotherBtn: string;
  readAloudBtn: string;
  stopReadingBtn: string;
  loadingAudioBtn: string;
  printSummaryBtn: string;
  statusLabels: Record<ScanStatus, string>;
  safetyScoreLabel: string;
  outOf100: string;
  safetyChecksTitle: string;
  safetyCheckLabels: {
    expiry: string;
    batchNumber: string;
    manufacturer: string;
    spelling: string;
    printQuality: string;
  };
  safetyCheckOutcomes: {
    pass: string;
    warn: string;
    fail: string;
  };
  reasonsTitle: string;
  nextStepTitle: string;
  extractedTitle: string;
  viewJsonLabel: string;
  hideJsonLabel: string;
  notVisible: string;
  fieldLabels: {
    brandName: string;
    genericName: string;
    batchNumber: string;
    manufacturingDate: string;
    expiryDate: string;
    manufacturer: string;
    licenseNumber: string;
  };
  medicineInfoTitle: string;
  drugClassLabel: string;
  compositionLabel: string;
  usedForLabel: string;
  howToTakeLabel: string;
  sideEffectsLabel: string;
  precautionsLabel: string;
  whenToSeeDoctorLabel: string;
  storageLabel: string;
  verificationTipsTitle: string;
  tabletNotFoundTitle: string;
  interactionTitle: string;
  interactionSubtitle: string;
  interactionPlaceholder: string;
  interactionBtn: string;
  interactionChecking: string;
  interactionStatusLabels: {
    safe: string;
    caution: string;
    avoid: string;
  };
  addToDailyBtn: string;
  addedToDailyBtn: string;
  dailyMedicinesTitle: string;
  dailyMedicinesEmpty: string;
  dailyInputPlaceholder: string;
  dailyAddBtn: string;
  dailyEmptyError: string;
  dailyListenBtn: string;
  dailySlotLabels: Record<DailyTimeSlot, string>;
  takenTodayLabel: string;
  markTakenLabel: string;
  removeDailyLabel: string;
  reportBtn: string;
  reportedBtn: string;
  reportingBtn: string;
  shareWhatsappBtn: string;
  safetyDisclaimer: string;
  communityReportsTitle: string;
  reportsThisWeek: (count: number) => string;
  communityReportsSub: string;
  historyTitle: string;
  historyEmpty: string;
  historyLookupTag: string;
  clearHistoryBtn: string;
  cameraTitle: string;
  cameraCaptureBtn: string;
  cameraCancelBtn: string;
  cameraUnavailable: string;
  cameraUseUploadBtn: string;
  unclearTitle: string;
  photoTipsTitle: string;
  photoTip1: string;
  photoTip2: string;
  photoTip3: string;
  errorTitle: string;
  errorGeneric: string;
  errorTooLarge: string;
  errorInvalidFile: string;
  errorEmptyTablet: string;
  shareMessageIntro: string;
  shareScoreLabel: string;
}

export const TRANSLATIONS: Record<Language, TranslationStrings> = {
  en: {
    appName: 'Pharma-Guard',
    heroTitle: 'Check your medicine in seconds',
    heroSubtitle: 'Scan a medicine strip or box to spot warning signs, or type or speak any tablet name for full details.',
    largeTextToggleLabel: 'Large Text',
    themeToggleToDark: 'Switch to dark mode',
    themeToggleToLight: 'Switch to light mode',
    scanMedicineBtn: 'Scan Medicine',
    useCamera: 'Take Photo',
    uploadPhoto: 'Upload Photo',
    dropHint: 'Or drag and drop a photo here (JPG, PNG, WEBP)',
    orDivider: 'Or check by tablet name',
    searchTabletLabel: 'Type or speak a tablet name',
    searchTabletPlaceholder: 'e.g. Dolo 650, Thyronorm 50, Telma 40',
    searchTabletBtn: 'Get Details',
    speakTabletBtn: 'Speak',
    listeningLabel: 'Listening...',
    voiceNotSupported: 'Voice input is not supported in this browser. Please type the tablet name.',
    searchingTabletTitle: 'Looking up tablet details...',
    searchingTabletSubtitle: 'Fetching verified composition, safe usage, side effects, and pack checks.',
    tryExamplesLabel: 'Try:',
    previewTitle: 'Photo ready to check',
    analyzeBtn: 'Analyze',
    changePhotoBtn: 'Change Photo',
    analyzingTitle: 'Checking medicine label...',
    analyzingSubtitle: 'Reading printed text, dates, batch number, and checking for warning signs.',
    retakePhotoBtn: 'Retake Photo',
    scanAnotherBtn: 'New Check',
    readAloudBtn: 'Read Aloud',
    stopReadingBtn: 'Stop Reading',
    loadingAudioBtn: 'Preparing Voice...',
    printSummaryBtn: 'Print / Save',
    statusLabels: {
      likely_genuine: 'Likely Genuine',
      suspicious: 'Suspicious',
      do_not_use: 'Do Not Use',
      unclear: 'Photo Unclear',
    },
    safetyScoreLabel: 'Safety Score',
    outOf100: '/ 100',
    safetyChecksTitle: 'Label Safety Checks',
    safetyCheckLabels: {
      expiry: 'Expiry Date',
      batchNumber: 'Batch Number',
      manufacturer: 'Manufacturer',
      spelling: 'Brand Spelling',
      printQuality: 'Print Clarity',
    },
    safetyCheckOutcomes: {
      pass: 'OK',
      warn: 'Check',
      fail: 'Flagged',
    },
    reasonsTitle: 'What we noticed',
    nextStepTitle: 'What to do next',
    extractedTitle: 'Label details read from pack',
    viewJsonLabel: 'View JSON',
    hideJsonLabel: 'Hide JSON',
    notVisible: 'Not visible',
    fieldLabels: {
      brandName: 'Brand Name',
      genericName: 'Generic Name',
      batchNumber: 'Batch Number',
      manufacturingDate: 'Mfg. Date',
      expiryDate: 'Expiry Date',
      manufacturer: 'Manufacturer',
      licenseNumber: 'License Number',
    },
    medicineInfoTitle: 'Medicine Guide',
    drugClassLabel: 'Category',
    compositionLabel: 'Composition',
    usedForLabel: 'What it is used for',
    howToTakeLabel: 'How to take safely',
    sideEffectsLabel: 'Common side effects',
    precautionsLabel: 'Who should be careful',
    whenToSeeDoctorLabel: 'When to see a doctor',
    storageLabel: 'Storage',
    verificationTipsTitle: 'How to verify the physical pack',
    tabletNotFoundTitle: 'Medicine name not recognized',
    interactionTitle: 'Taking another medicine?',
    interactionSubtitle: 'Check if it is safe to take alongside this medicine.',
    interactionPlaceholder: 'Enter second tablet name (e.g. Ibuprofen)',
    interactionBtn: 'Check Together',
    interactionChecking: 'Checking...',
    interactionStatusLabels: {
      safe: 'No Major Interaction Found',
      caution: 'Use With Caution',
      avoid: 'Avoid Together — Ask Doctor',
    },
    addToDailyBtn: 'Add to My Daily List',
    addedToDailyBtn: 'Saved in Daily List',
    dailyMedicinesTitle: 'My Daily Medicines',
    dailyMedicinesEmpty: 'Add your regular tablets above or from any scan result.',
    dailyInputPlaceholder: 'Type tablet name (e.g. Telma 40)',
    dailyAddBtn: 'Save',
    dailyEmptyError: 'Please type a tablet name to save.',
    dailyListenBtn: 'Listen to List',
    dailySlotLabels: {
      morning: 'Morning',
      afternoon: 'Afternoon',
      night: 'Night',
    },
    takenTodayLabel: 'Taken today',
    markTakenLabel: 'Mark taken',
    removeDailyLabel: 'Remove',
    reportBtn: 'Report Suspicious Medicine',
    reportedBtn: 'Reported Anonymously',
    reportingBtn: 'Saving Report...',
    shareWhatsappBtn: 'Share on WhatsApp',
    safetyDisclaimer: 'PharmaGuard flags warning signs. It cannot confirm a medicine is fake. Always verify with a licensed pharmacist.',
    communityReportsTitle: 'Community Safety Watch',
    reportsThisWeek: (count: number) =>
      count === 1 ? '1 suspicious report this week' : `${count} suspicious reports this week`,
    communityReportsSub: 'Anonymous reports help warn others about questionable batches nearby.',
    historyTitle: 'Recent Checks',
    historyEmpty: 'Your last 5 scans and tablet lookups will appear here on this device.',
    historyLookupTag: 'Tablet Lookup',
    clearHistoryBtn: 'Clear History',
    cameraTitle: 'Point camera at medicine label',
    cameraCaptureBtn: 'Capture Photo',
    cameraCancelBtn: 'Cancel',
    cameraUnavailable: 'Camera access was not available here. You can upload a photo from your device instead.',
    cameraUseUploadBtn: 'Upload Photo Instead',
    unclearTitle: 'Please retake the photo',
    photoTipsTitle: 'For a clear scan',
    photoTip1: 'Hold the strip or box steady in bright light',
    photoTip2: 'Make sure batch number and expiry date are in focus',
    photoTip3: 'Avoid strong glare on shiny foil strips',
    errorTitle: 'Could not complete check',
    errorGeneric: 'Something went wrong. Please try again.',
    errorTooLarge: 'This photo is too large. Please choose a smaller image under 8 MB.',
    errorInvalidFile: 'Please select a valid image file (JPG, PNG, or WEBP).',
    errorEmptyTablet: 'Please type or speak a tablet or medicine name first.',
    shareMessageIntro: 'Pharma-Guard Medicine Check',
    shareScoreLabel: 'Safety Score',
  },
  kn: {
    appName: 'ಫಾರ್ಮಾ-ಗಾರ್ಡ್',
    heroTitle: 'ಕೆಲವೇ ಸೆಕೆಂಡುಗಳಲ್ಲಿ ನಿಮ್ಮ ಔಷಧಿಯನ್ನು ಪರಿಶೀಲಿಸಿ',
    heroSubtitle: 'ಎಚ್ಚರಿಕೆ ಚಿಹ್ನೆಗಳನ್ನು ಗುರುತಿಸಲು ಔಷಧಿ ಸ್ಟ್ರಿಪ್ ಸ್ಕ್ಯಾನ್ ಮಾಡಿ, ಅಥವಾ ಸಂಪೂರ್ಣ ಮಾಹಿತಿಗಾಗಿ ಟ್ಯಾಬ್ಲೆಟ್ ಹೆಸರನ್ನು ಟೈಪ್ ಮಾಡಿ ಅಥವಾ ಮಾತನಾಡಿ.',
    largeTextToggleLabel: 'ದೊಡ್ಡ ಅಕ್ಷರ',
    themeToggleToDark: 'ಡಾರ್ಕ್ ಮೋಡ್‌ಗೆ ಬದಲಾಯಿಸಿ',
    themeToggleToLight: 'ಲೈಟ್ ಮೋಡ್‌ಗೆ ಬದಲಾಯಿಸಿ',
    scanMedicineBtn: 'ಔಷಧಿ ಸ್ಕ್ಯಾನ್ ಮಾಡಿ',
    useCamera: 'ಫೋಟೋ ತೆಗೆಯಿರಿ',
    uploadPhoto: 'ಫೋಟೋ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ',
    dropHint: 'ಅಥವಾ ಫೋಟೋವನ್ನು ಇಲ್ಲಿ ಡ್ರಾಪ್ ಮಾಡಿ (JPG, PNG, WEBP)',
    orDivider: 'ಅಥವಾ ಟ್ಯಾಬ್ಲೆಟ್ ಹೆಸರಿನಿಂದ ಪರಿಶೀಲಿಸಿ',
    searchTabletLabel: 'ಟ್ಯಾಬ್ಲೆಟ್ ಹೆಸರನ್ನು ಟೈಪ್ ಮಾಡಿ ಅಥವಾ ಮಾತನಾಡಿ',
    searchTabletPlaceholder: 'ಉದಾ. Dolo 650, Thyronorm 50, Telma 40',
    searchTabletBtn: 'ವಿವರ ಪಡೆಯಿರಿ',
    speakTabletBtn: 'ಮಾತನಾಡಿ',
    listeningLabel: 'ಕೇಳಿಸಿಕೊಳ್ಳುತ್ತಿದೆ...',
    voiceNotSupported: 'ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಧ್ವನಿ ಹುಡುಕಾಟ ಲಭ್ಯವಿಲ್ಲ. ದಯವಿಟ್ಟು ಹೆಸರನ್ನು ಟೈಪ್ ಮಾಡಿ.',
    searchingTabletTitle: 'ಟ್ಯಾಬ್ಲೆಟ್ ವಿವರಗಳನ್ನು ಹುಡುಕಲಾಗುತ್ತಿದೆ...',
    searchingTabletSubtitle: 'ಸಂಯೋಜನೆ, ಸುರಕ್ಷಿತ ಬಳಕೆ, ಅಡ್ಡಪರಿಣಾಮಗಳು ಮತ್ತು ಪ್ಯಾಕ್ ಪರಿಶೀಲನೆಗಳನ್ನು ಪಡೆಯಲಾಗುತ್ತಿದೆ.',
    tryExamplesLabel: 'ಪ್ರಯತ್ನಿಸಿ:',
    previewTitle: 'ಪರಿಶೀಲನೆಗೆ ಫೋಟೋ ಸಿದ್ಧವಾಗಿದೆ',
    analyzeBtn: 'ವಿಶ್ಲೇಷಿಸಿ',
    changePhotoBtn: 'ಫೋಟೋ ಬದಲಾಯಿಸಿ',
    analyzingTitle: 'ಔಷಧಿ ಲೇಬಲ್ ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ...',
    analyzingSubtitle: 'ಮುದ್ರಿತ ಪಠ್ಯ, ದಿನಾಂಕಗಳು, ಬ್ಯಾಚ್ ಸಂಖ್ಯೆ ಮತ್ತು ಎಚ್ಚರಿಕೆ ಚಿಹ್ನೆಗಳನ್ನು ಓದಲಾಗುತ್ತಿದೆ.',
    retakePhotoBtn: 'ಮತ್ತೆ ಫೋಟೋ ತೆಗೆಯಿರಿ',
    scanAnotherBtn: 'ಹೊಸ ಪರಿಶೀಲನೆ',
    readAloudBtn: 'ಗಟ್ಟಿಯಾಗಿ ಓದಿ',
    stopReadingBtn: 'ಓದುವುದನ್ನು ನಿಲ್ಲಿಸಿ',
    loadingAudioBtn: 'ಧ್ವನಿ ಸಿದ್ಧವಾಗುತ್ತಿದೆ...',
    printSummaryBtn: 'ಪ್ರಿಂಟ್ / ಉಳಿಸಿ',
    statusLabels: {
      likely_genuine: 'ಅಸಲಿ ಇರಬಹುದು',
      suspicious: 'ಸಂಶಯಾಸ್ಪದ',
      do_not_use: 'ಬಳಸಬೇಡಿ',
      unclear: 'ಫೋಟೋ ಅಸ್ಪಷ್ಟವಾಗಿದೆ',
    },
    safetyScoreLabel: 'ಸುರಕ್ಷತಾ ಅಂಕ',
    outOf100: '/ 100',
    safetyChecksTitle: 'ಲೇಬಲ್ ಸುರಕ್ಷತಾ ಪರಿಶೀಲನೆಗಳು',
    safetyCheckLabels: {
      expiry: 'ಕೊನೆಯ ದಿನಾಂಕ',
      batchNumber: 'ಬ್ಯಾಚ್ ಸಂಖ್ಯೆ',
      manufacturer: 'ತಯಾರಕರು',
      spelling: 'ಹೆಸರಿನ ಕಾಗುಣಿತ',
      printQuality: 'ಮುದ್ರಣ ಸ್ಪಷ್ಟತೆ',
    },
    safetyCheckOutcomes: {
      pass: 'ಸರಿ',
      warn: 'ಪರಿಶೀಲಿಸಿ',
      fail: 'ಎಚ್ಚರಿಕೆ',
    },
    reasonsTitle: 'ನಾವು ಗಮನಿಸಿದ ಅಂಶಗಳು',
    nextStepTitle: 'ಮುಂದೆ ಏನು ಮಾಡಬೇಕು',
    extractedTitle: 'ಪ್ಯಾಕ್‌ನಿಂದ ಓದಿದ ವಿವರಗಳು',
    viewJsonLabel: 'JSON ನೋಡಿ',
    hideJsonLabel: 'JSON ಮರೆಮಾಡಿ',
    notVisible: 'ಕಾಣಿಸುತ್ತಿಲ್ಲ',
    fieldLabels: {
      brandName: 'ಬ್ರಾಂಡ್ ಹೆಸರು',
      genericName: 'ಜನರಿಕ್ ಹೆಸರು',
      batchNumber: 'ಬ್ಯಾಚ್ ಸಂಖ್ಯೆ',
      manufacturingDate: 'ತಯಾರಿಕಾ ದಿನಾಂಕ',
      expiryDate: 'ಕೊನೆಯ ದಿನಾಂಕ (Expiry)',
      manufacturer: 'ತಯಾರಕರು',
      licenseNumber: 'ಪರವಾನಗಿ ಸಂಖ್ಯೆ',
    },
    medicineInfoTitle: 'ಔಷಧಿ ಮಾಹಿತಿ',
    drugClassLabel: 'ವರ್ಗ',
    compositionLabel: 'ಸಂಯೋಜನೆ',
    usedForLabel: 'ಇದನ್ನು ಏಕೆ ಬಳಸಲಾಗುತ್ತದೆ',
    howToTakeLabel: 'ಸುರಕ್ಷಿತವಾಗಿ ಹೇಗೆ ತೆಗೆದುಕೊಳ್ಳಬೇಕು',
    sideEffectsLabel: 'ಸಾಮಾನ್ಯ ಅಡ್ಡಪರಿಣಾಮಗಳು',
    precautionsLabel: 'ಯಾರು ಜಾಗರೂಕರಾಗಿರಬೇಕು',
    whenToSeeDoctorLabel: 'ವೈದ್ಯರನ್ನು ಯಾವಾಗ ಭೇಟಿಯಾಗಬೇಕು',
    storageLabel: 'ಸಂಗ್ರಹಣೆ',
    verificationTipsTitle: 'ಅಸಲಿ ಪ್ಯಾಕ್ ಅನ್ನು ಹೇಗೆ ಗುರುತಿಸುವುದು',
    tabletNotFoundTitle: 'ಔಷಧಿಯ ಹೆಸರು ಗುರುತಿಸಲಾಗಲಿಲ್ಲ',
    interactionTitle: 'ಬೇರೆ ಔಷಧಿಯನ್ನು ತೆಗೆದುಕೊಳ್ಳುತ್ತಿದ್ದೀರಾ?',
    interactionSubtitle: 'ಈ ಔಷಧಿಯೊಂದಿಗೆ ಅದನ್ನು ತೆಗೆದುಕೊಳ್ಳುವುದು ಸುರಕ್ಷಿತವೇ ಎಂದು ಪರಿಶೀಲಿಸಿ.',
    interactionPlaceholder: 'ಎರಡನೇ ಟ್ಯಾಬ್ಲೆಟ್ ಹೆಸರು ಬರೆಯಿರಿ (ಉದಾ. Ibuprofen)',
    interactionBtn: 'ಜೊತೆಗೆ ಪರಿಶೀಲಿಸಿ',
    interactionChecking: 'ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ...',
    interactionStatusLabels: {
      safe: 'ಪ್ರಮುಖ ಅಪಾಯ ಕಂಡುಬಂದಿಲ್ಲ',
      caution: 'ಎಚ್ಚರಿಕೆಯಿಂದ ಬಳಸಿ',
      avoid: 'ಜೊತೆಗೆ ಬೇಡ — ವೈದ್ಯರನ್ನು ಕೇಳಿ',
    },
    addToDailyBtn: 'ದೈನಂದಿನ ಪಟ್ಟಿಗೆ ಸೇರಿಸಿ',
    addedToDailyBtn: 'ದೈನಂದಿನ ಪಟ್ಟಿಯಲ್ಲಿ ಉಳಿಸಲಾಗಿದೆ',
    dailyMedicinesTitle: 'ನನ್ನ ದೈನಂದಿನ ಔಷಧಿಗಳು',
    dailyMedicinesEmpty: 'ನಿಮ್ಮ ನಿಯಮಿತ ಮಾತ್ರೆಗಳನ್ನು ಮೇಲೆ ಟೈಪ್ ಮಾಡಿ ಅಥವಾ ಸ್ಕ್ಯಾನ್ ಫಲಿತಾಂಶದಿಂದ ಉಳಿಸಿ.',
    dailyInputPlaceholder: 'ಟ್ಯಾಬ್ಲೆಟ್ ಹೆಸರು ಬರೆಯಿರಿ (ಉದಾ. Telma 40)',
    dailyAddBtn: 'ಉಳಿಸಿ',
    dailyEmptyError: 'ದಯವಿಟ್ಟು ಉಳಿಸಲು ಟ್ಯಾಬ್ಲೆಟ್ ಹೆಸರನ್ನು ಟೈಪ್ ಮಾಡಿ.',
    dailyListenBtn: 'ಪಟ್ಟಿ ಕೇಳಿ',
    dailySlotLabels: {
      morning: 'ಬೆಳಿಗ್ಗೆ',
      afternoon: 'ಮಧ್ಯಾಹ್ನ',
      night: 'ರಾತ್ರಿ',
    },
    takenTodayLabel: 'ಇಂದು ತೆಗೆದುಕೊಂಡಿದ್ದೇನೆ',
    markTakenLabel: 'ತೆಗೆದುಕೊಂಡೆ ಎಂದು ಗುರುತಿಸಿ',
    removeDailyLabel: 'ತೆಗೆಯಿರಿ',
    reportBtn: 'ಸಂಶಯಾಸ್ಪದ ಔಷಧಿಯನ್ನು ವರದಿ ಮಾಡಿ',
    reportedBtn: 'ಅನಾಮಧೇಯವಾಗಿ ವರದಿಯಾಗಿದೆ',
    reportingBtn: 'ವರದಿ ಉಳಿಸಲಾಗುತ್ತಿದೆ...',
    shareWhatsappBtn: 'WhatsApp ನಲ್ಲಿ ಹಂಚಿಕೊಳ್ಳಿ',
    safetyDisclaimer: 'PharmaGuard ಎಚ್ಚರಿಕೆ ಚಿಹ್ನೆಗಳನ್ನು ತೋರಿಸುತ್ತದೆ. ಔಷಧಿ ನಕಲಿ ಎಂದು ಖಚಿತಪಡಿಸಲು ಸಾಧ್ಯವಿಲ್ಲ. ದಯವಿಟ್ಟು ಪರವಾನಗಿ ಪಡೆದ ಔಷಧಿಕಾರರನ್ನು (Pharmacist) ಸಂಪರ್ಕಿಸಿ.',
    communityReportsTitle: 'ಸಮುದಾಯ ಸುರಕ್ಷತಾ ವರದಿಗಳು',
    reportsThisWeek: (count: number) => `ಈ ವಾರ ${count} ಸಂಶಯಾಸ್ಪದ ವರದಿಗಳು`,
    communityReportsSub: 'ಅನಾಮಧೇಯ ವರದಿಗಳು ಇತರರಿಗೆ ಎಚ್ಚರಿಕೆ ನೀಡಲು ಸಹಾಯ ಮಾಡುತ್ತವೆ.',
    historyTitle: 'ಇತ್ತೀಚಿನ ಪರಿಶೀಲನೆಗಳು',
    historyEmpty: 'ನಿಮ್ಮ ಕೊನೆಯ 5 ಸ್ಕ್ಯಾನ್‌ಗಳು ಮತ್ತು ಹುಡುಕಾಟಗಳು ಇಲ್ಲಿ ಕಾಣಿಸುತ್ತವೆ.',
    historyLookupTag: 'ಟ್ಯಾಬ್ಲೆಟ್ ಮಾಹಿತಿ',
    clearHistoryBtn: 'ಇತಿಹಾಸ ಅಳಿಸಿ',
    cameraTitle: 'ಔಷಧಿ ಲೇಬಲ್ ಕಡೆ ಕ್ಯಾಮೆರಾ ಹಿಡಿಯಿರಿ',
    cameraCaptureBtn: 'ಫೋಟೋ ತೆಗೆಯಿರಿ',
    cameraCancelBtn: 'ರದ್ದುಮಾಡಿ',
    cameraUnavailable: 'ಇಲ್ಲಿ ಕ್ಯಾಮೆರಾ ಲಭ್ಯವಿಲ್ಲ. ಬದಲಾಗಿ ನಿಮ್ಮ ಸಾಧನದಿಂದ ಫೋಟೋ ಅಪ್‌ಲೋಡ್ ಮಾಡಬಹುದು.',
    cameraUseUploadBtn: 'ಫೋಟೋ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ',
    unclearTitle: 'ದಯವಿಟ್ಟು ಮತ್ತೆ ಸ್ಪಷ್ಟ ಫೋಟೋ ತೆಗೆಯಿರಿ',
    photoTipsTitle: 'ಸ್ಪಷ್ಟ ಸ್ಕ್ಯಾನ್‌ಗಾಗಿ',
    photoTip1: 'ಬೆಳಕಿನಲ್ಲಿ ಸ್ಟ್ರಿಪ್ ಅಥವಾ ಬಾಕ್ಸ್ ಅನ್ನು ಸ್ಥಿರವಾಗಿ ಹಿಡಿಯಿರಿ',
    photoTip2: 'ಬ್ಯಾಚ್ ಸಂಖ್ಯೆ ಮತ್ತು ಕೊನೆಯ ದಿನಾಂಕ ಸ್ಪಷ್ಟವಾಗಿ ಕಾಣುವಂತೆ ನೋಡಿ',
    photoTip3: 'ಹೊಳೆಯುವ ಫಾಯಿಲ್ ಮೇಲೆ ಬೆಳಕಿನ ಪ್ರತಿಫಲನ ತಪ್ಪಿಸಿ',
    errorTitle: 'ಪರಿಶೀಲನೆ ಪೂರ್ಣಗೊಳಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ',
    errorGeneric: 'ದೋಷ ಕಂಡುಬಂದಿದೆ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
    errorTooLarge: 'ಈ ಫೋಟೋ ತುಂಬಾ ದೊಡ್ಡದಾಗಿದೆ. ದಯವಿಟ್ಟು 8 MB ಗಿಂತ ಚಿಕ್ಕ ಫೋಟೋ ಆಯ್ಕೆಮಾಡಿ.',
    errorInvalidFile: 'ದಯವಿಟ್ಟು ಸರಿಯಾದ ಫೋಟೋ ಫೈಲ್ ಆಯ್ಕೆಮಾಡಿ (JPG, PNG, ಅಥವಾ WEBP).',
    errorEmptyTablet: 'ದಯವಿಟ್ಟು ಮೊದಲು ಟ್ಯಾಬ್ಲೆಟ್ ಅಥವಾ ಔಷಧಿಯ ಹೆಸರನ್ನು ಟೈಪ್ ಮಾಡಿ.',
    shareMessageIntro: 'ಫಾರ್ಮಾ-ಗಾರ್ಡ್ ಔಷಧಿ ಪರಿಶೀಲನೆ',
    shareScoreLabel: 'ಸುರಕ್ಷತಾ ಅಂಕ',
  },
  hi: {
    appName: 'फार्मा-गार्ड',
    heroTitle: 'कुछ सेकंड में अपनी दवा जांचें',
    heroSubtitle: 'चेतावनी के संकेत देखने के लिए दवा की स्ट्रिप स्कैन करें, या पूरी जानकारी के लिए टैबलेट का नाम लिखें या बोलें।',
    largeTextToggleLabel: 'बड़े अक्षर',
    themeToggleToDark: 'डार्क मोड चालू करें',
    themeToggleToLight: 'लाइट मोड चालू करें',
    scanMedicineBtn: 'दवा स्कैन करें',
    useCamera: 'फोटो खींचें',
    uploadPhoto: 'फोटो अपलोड करें',
    dropHint: 'या यहाँ फोटो ड्रॉप करें (JPG, PNG, WEBP)',
    orDivider: 'या टैबलेट के नाम से जांचें',
    searchTabletLabel: 'टैबलेट का नाम लिखें या बोलें',
    searchTabletPlaceholder: 'जैसे: Dolo 650, Thyronorm 50, Telma 40',
    searchTabletBtn: 'जानकारी पाएं',
    speakTabletBtn: 'बोलें',
    listeningLabel: 'सुन रहे हैं...',
    voiceNotSupported: 'इस ब्राउज़र में बोलकर खोजने की सुविधा नहीं है। कृपया नाम लिखें।',
    searchingTabletTitle: 'दवा की जानकारी खोजी जा रही है...',
    searchingTabletSubtitle: 'दवा के तत्व, सही इस्तेमाल, दुष्प्रभाव और पैक जांच के तरीके लाए जा रहे हैं।',
    tryExamplesLabel: 'उदाहरण:',
    previewTitle: 'जांच के लिए फोटो तैयार है',
    analyzeBtn: 'जांच करें',
    changePhotoBtn: 'फोटो बदलें',
    analyzingTitle: 'दवा का लेबल जांचा जा रहा है...',
    analyzingSubtitle: 'छपा हुआ नाम, तारीखें, बैच नंबर और चेतावनी के संकेत पढ़े जा रहे हैं।',
    retakePhotoBtn: 'दोबारा फोटो लें',
    scanAnotherBtn: 'नई जांच',
    readAloudBtn: 'सुनें (Read Aloud)',
    stopReadingBtn: 'बोलना रोकें',
    loadingAudioBtn: 'आवाज़ तैयार हो रही है...',
    printSummaryBtn: 'प्रिंट / सेव करें',
    statusLabels: {
      likely_genuine: 'संभवतः असली',
      suspicious: 'संदिग्ध',
      do_not_use: 'इस्तेमाल न करें',
      unclear: 'फोटो साफ नहीं है',
    },
    safetyScoreLabel: 'सुरक्षा स्कोर',
    outOf100: '/ 100',
    safetyChecksTitle: 'लेबल सुरक्षा जांच',
    safetyCheckLabels: {
      expiry: 'एक्सपायरी डेट',
      batchNumber: 'बैच नंबर',
      manufacturer: 'निर्माता कंपनी',
      spelling: 'नाम की स्पेलिंग',
      printQuality: 'प्रिंट की स्पष्टता',
    },
    safetyCheckOutcomes: {
      pass: 'सही',
      warn: 'जांचें',
      fail: 'चेतावनी',
    },
    reasonsTitle: 'हमने क्या देखा',
    nextStepTitle: 'आगे क्या करें',
    extractedTitle: 'पैक से पढ़ी गई जानकारी',
    viewJsonLabel: 'JSON देखें',
    hideJsonLabel: 'JSON छिपाएं',
    notVisible: 'दिखाई नहीं दे रहा',
    fieldLabels: {
      brandName: 'ब्रांड नाम',
      genericName: 'जेनेरिक नाम',
      batchNumber: 'बैच नंबर',
      manufacturingDate: 'निर्माण तिथि (Mfg)',
      expiryDate: 'समाप्ति तिथि (Expiry)',
      manufacturer: 'निर्माता कंपनी',
      licenseNumber: 'लाइसेंस नंबर',
    },
    medicineInfoTitle: 'दवा की जानकारी',
    drugClassLabel: 'श्रेणी',
    compositionLabel: 'तत्व (Composition)',
    usedForLabel: 'यह किस काम आती है',
    howToTakeLabel: 'सुरक्षित तरीके से कैसे लें',
    sideEffectsLabel: 'सामान्य दुष्प्रभाव',
    precautionsLabel: 'किसे सावधानी रखनी चाहिए',
    whenToSeeDoctorLabel: 'डॉक्टर को कब दिखाएं',
    storageLabel: 'रखने का तरीका',
    verificationTipsTitle: 'असली पैक की पहचान कैसे करें',
    tabletNotFoundTitle: 'दवा का नाम पहचाना नहीं जा सका',
    interactionTitle: 'क्या कोई दूसरी दवा भी ले रहे हैं?',
    interactionSubtitle: 'जांचें कि दोनों दवाएं एक साथ लेना सुरक्षित है या नहीं।',
    interactionPlaceholder: 'दूसरी दवा का नाम लिखें (जैसे: Ibuprofen)',
    interactionBtn: 'साथ में जांचें',
    interactionChecking: 'जांच जारी...',
    interactionStatusLabels: {
      safe: 'कोई बड़ा जोखिम नहीं मिला',
      caution: 'सावधानी के साथ लें',
      avoid: 'साथ में न लें — डॉक्टर से पूछें',
    },
    addToDailyBtn: 'दैनिक सूची में जोड़ें',
    addedToDailyBtn: 'दैनिक सूची में सहेजा गया',
    dailyMedicinesTitle: 'मेरी रोज़ की दवाइयां',
    dailyMedicinesEmpty: 'अपनी नियमित दवाएं ऊपर लिखकर जोड़ें या किसी भी स्कैन से सहेजें।',
    dailyInputPlaceholder: 'दवा का नाम लिखें (जैसे: Telma 40)',
    dailyAddBtn: 'सहेजें',
    dailyEmptyError: 'कृपया सहेजने के लिए दवा का नाम लिखें।',
    dailyListenBtn: 'सूची सुनें',
    dailySlotLabels: {
      morning: 'सुबह',
      afternoon: 'दोपहर',
      night: 'रात',
    },
    takenTodayLabel: 'आज ले ली है',
    markTakenLabel: 'ले ली निशान लगाएं',
    removeDailyLabel: 'हटाएं',
    reportBtn: 'संदिग्ध दवा की रिपोर्ट करें',
    reportedBtn: 'गुमनाम रूप से रिपोर्ट किया गया',
    reportingBtn: 'रिपोर्ट सहेजी जा रही है...',
    shareWhatsappBtn: 'WhatsApp पर शेयर करें',
    safetyDisclaimer: 'PharmaGuard केवल चेतावनी के संकेत दिखाता है। यह पुष्टि नहीं कर सकता कि दवा नकली है। हमेशा लाइसेंस प्राप्त फार्मासिस्ट से जांच कराएं।',
    communityReportsTitle: 'सामुदायिक सुरक्षा निगरानी',
    reportsThisWeek: (count: number) =>
      count === 1 ? 'इस सप्ताह 1 संदिग्ध रिपोर्ट' : `इस सप्ताह ${count} संदिग्ध रिपोर्ट`,
    communityReportsSub: 'गुमनाम रिपोर्ट दूसरों को संदिग्ध बैच से सावधान करने में मदद करती हैं।',
    historyTitle: 'हाल की जांच',
    historyEmpty: 'आपके पिछले 5 स्कैन और दवा खोज इस डिवाइस पर यहाँ दिखाई देंगे।',
    historyLookupTag: 'दवा जानकारी',
    clearHistoryBtn: 'इतिहास मिटाएं',
    cameraTitle: 'कैमरा दवा के लेबल की तरफ रखें',
    cameraCaptureBtn: 'फोटो खींचें',
    cameraCancelBtn: 'रद्द करें',
    cameraUnavailable: 'यहाँ कैमरा उपलब्ध नहीं है। आप अपने डिवाइस से फोटो अपलोड कर सकते हैं।',
    cameraUseUploadBtn: 'फोटो अपलोड करें',
    unclearTitle: 'कृपया दोबारा साफ फोटो लें',
    photoTipsTitle: 'साफ स्कैन के लिए',
    photoTip1: 'अच्छी रोशनी में स्ट्रिप या बॉक्स को स्थिर पकड़ें',
    photoTip2: 'सुनिश्चित करें कि बैच नंबर और एक्सपायरी डेट साफ दिखें',
    photoTip3: 'चमकदार रैपर पर रोशनी की चमक से बचें',
    errorTitle: 'जांच पूरी नहीं हो सकी',
    errorGeneric: 'कुछ समस्या आई। कृपया फिर से प्रयास करें।',
    errorTooLarge: 'यह फोटो बहुत बड़ी है। कृपया 8 MB से छोटी फोटो चुनें।',
    errorInvalidFile: 'कृपया एक मान्य इमेज फ़ाइल चुनें (JPG, PNG, या WEBP)।',
    errorEmptyTablet: 'कृपया पहले टैबलेट या दवा का नाम लिखें।',
    shareMessageIntro: 'फार्मा-गार्ड दवा जांच',
    shareScoreLabel: 'सुरक्षा स्कोर',
  },
};
