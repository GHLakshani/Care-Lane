// Demo data, mirroring backend/database/seeders/DatabaseSeeder.php. All doctors and patients are fictional.
export const SPECIALTIES = [
  { id: 1, name: 'General Practice', slug: 'general-practice' },
  { id: 2, name: 'Paediatrics', slug: 'paediatrics' },
  { id: 3, name: 'Cardiology', slug: 'cardiology' },
  { id: 4, name: 'Dermatology', slug: 'dermatology' },
  { id: 5, name: 'Gynaecology', slug: 'gynaecology' },
  { id: 6, name: 'ENT', slug: 'ent' },
];

// schedules: [weekday (0 = Sun), start, end, slot minutes]
export const DOCTORS = [
  { id: 1, specialty_id: 1, name: 'Dr. Nadeesha Wijesinghe', qualifications: 'MBBS (Colombo), DFM', fee: 2500, experience_years: 12, languages: ['English', 'Sinhala'],
    bio: 'Family doctor for everyday illness, check-ups, vaccinations and long-term conditions such as diabetes and blood pressure.',
    schedules: [[1, '08:00', '12:00', 15], [2, '08:00', '12:00', 15], [3, '14:00', '18:00', 15], [4, '08:00', '12:00', 15], [5, '08:00', '12:00', 15], [6, '09:00', '12:00', 15]],
    look: { skin: '#c68a5e', hair: '#1f1a17', style: 'long', coat: '#ffffff' } },
  { id: 2, specialty_id: 2, name: 'Dr. Arjun Selvarajah', qualifications: 'MBBS, MD (Paed)', fee: 3500, experience_years: 15, languages: ['English', 'Tamil', 'Sinhala'],
    bio: 'Consultant paediatrician caring for newborns to teenagers, including growth checks, allergies and childhood asthma.',
    schedules: [[1, '16:00', '19:00', 20], [3, '16:00', '19:00', 20], [6, '09:00', '13:00', 20]],
    look: { skin: '#8d5a3b', hair: '#191513', style: 'short', coat: '#ffffff' } },
  { id: 3, specialty_id: 3, name: 'Dr. Shehani Gunawardena', qualifications: 'MBBS, MD, MRCP (UK)', fee: 4500, experience_years: 18, languages: ['English', 'Sinhala'],
    bio: 'Consultant cardiologist for chest pain, palpitations, high blood pressure and heart health screening, with ECG on site.',
    schedules: [[2, '15:00', '18:00', 20], [4, '15:00', '18:00', 20]],
    look: { skin: '#b97c55', hair: '#2b211c', style: 'bun', coat: '#ffffff' } },
  { id: 4, specialty_id: 4, name: 'Dr. Imran Haniffa', qualifications: 'MBBS, MD (Derm)', fee: 4000, experience_years: 10, languages: ['English', 'Tamil'],
    bio: 'Treats acne, eczema, psoriasis, hair loss and skin checks for moles.',
    schedules: [[1, '09:00', '12:00', 20], [5, '15:00', '18:00', 20]],
    look: { skin: '#a8714c', hair: '#141110', style: 'beard', coat: '#ffffff' } },
  { id: 5, specialty_id: 5, name: 'Dr. Kumudini Rajapaksha', qualifications: 'MBBS, MS (O&G), MRCOG', fee: 4500, experience_years: 20, languages: ['English', 'Sinhala'],
    bio: "Women's health, antenatal care, menstrual problems and fertility advice.",
    schedules: [[2, '09:00', '12:00', 20], [4, '09:00', '12:00', 20], [6, '14:00', '17:00', 20]],
    look: { skin: '#c99068', hair: '#3a2a22', style: 'bob', coat: '#ffffff' } },
  { id: 6, specialty_id: 6, name: 'Dr. Pradeep Fonseka', qualifications: 'MBBS, MS (ENT)', fee: 3800, experience_years: 14, languages: ['English', 'Sinhala'],
    bio: 'Ear, nose and throat specialist for sinus problems, hearing loss, tonsils and snoring.',
    schedules: [[3, '09:00', '12:00', 20], [5, '09:00', '12:00', 20]],
    look: { skin: '#b07650', hair: '#6d6a68', style: 'short', coat: '#ffffff' } },
];

export const PATIENTS = ['Kavindi Silva', 'Mohamed Rizan', 'Tharushi Perera', 'Nimal Jayasuriya', 'Priya Nadarajah', 'Chamath Bandara', 'Anjali de Mel', 'Ruwan Herath'];
