/**
 * Module de persistance localStorage et données fictives de démonstration
 * Cabinet de Dermatologie — Dr Khalid Debbagh, Safi
 */

const STORAGE_KEYS = {
  PATIENTS: 'cabinet_debbagh_patients_v1',
  APPOINTMENTS: 'cabinet_debbagh_appointments_v1',
  CONSULTATIONS: 'cabinet_debbagh_consultations_v1',
  SESSION: 'cabinet_debbagh_session_v1',
  INITIALIZED: 'cabinet_debbagh_initialized_v1',
};

/**
 * Informations générales du cabinet médical
 */
export const CABINET_INFO = {
  doctorName: 'Dr Khalid Debbagh',
  specialty: 'Dermatologue',
  fullSpecialty: 'Dermatologie, Vénéréologie & Esthétique Médicale',
  city: 'Safi',
  address: '42 Avenue Mohammed V, Résidence Al Amal, 2e étage, 46000 Safi, Maroc',
  phone: '05 24 62 45 10',
  mobile: '06 61 48 92 30',
  email: 'contact@cabinet-debbagh-safi.ma',
  inpe: 'INPE : 041028934',
  hoursSummary: 'Lundi au vendredi, 09h00 – 17h00',
  slotDurationMinutes: 30,
  openingDays: [1, 2, 3, 4, 5], // 1 = Lundi ... 5 = Vendredi
  startHour: 9,
  endHour: 17,
};

/**
 * Motifs de consultation dermatologique proposés aux patients
 */
export const CONSULTATION_MOTIFS = [
  'Consultation dermatologique générale',
  'Suivi acné et soins du visage',
  'Dépistage et contrôle des grains de beauté',
  'Eczéma, psoriasis ou allergie cutanée',
  'Dermatologie pédiatrique',
  'Chute de cheveux et cuir chevelu',
  'Cryothérapie (verrues, lésions bénignes)',
  'Renouvellement d’ordonnance',
];

/**
 * Génère une date ISO (YYYY-MM-DD) relative à aujourd'hui,
 * en ajustant éventuellement vers un jour ouvré (lundi-vendredi) si demandé.
 */
function getRelativeDate(offsetDays = 0, snapToWeekday = false) {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + offsetDays);

  if (snapToWeekday) {
    const day = date.getDay();
    if (day === 6) date.setDate(date.getDate() + 2);
    if (day === 0) date.setDate(date.getDate() + 1);
  }

  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Génère un identifiant unique lisible
 */
export function generateId(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Jeu de données fictives réalistes pour tester toutes les fonctionnalités
 */
function createSeedData() {
  const today = getRelativeDate(0, false);
  const tomorrow = getRelativeDate(1, true);
  const inTwoDays = getRelativeDate(2, true);
  const yesterday = getRelativeDate(-1, false);
  const lastWeek = getRelativeDate(-7, false);
  const twoWeeksAgo = getRelativeDate(-14, false);

  const patients = [
    {
      id: 'pat_1',
      fullName: 'Youssef El Amrani',
      phone: '06 61 23 45 89',
      birthDate: '1992-04-18',
      email: 'youssef.elamrani@exemple.ma',
      city: 'Safi',
      allergies: 'Aucune allergie connue',
      notes: 'Peau à tendance acnéique, suivi trimestriel.',
      createdAt: twoWeeksAgo,
    },
    {
      id: 'pat_2',
      fullName: 'Fatima Zahra Benali',
      phone: '06 72 84 19 02',
      birthDate: '1986-11-03',
      email: 'fz.benali@exemple.ma',
      city: 'Safi',
      allergies: 'Sensibilité aux parfums et nickel',
      notes: 'Eczéma atopique saisonnier.',
      createdAt: twoWeeksAgo,
    },
    {
      id: 'pat_3',
      fullName: 'Karim Tazi',
      phone: '06 54 30 77 14',
      birthDate: '1978-07-25',
      email: 'karim.tazi@exemple.ma',
      city: 'Safi',
      allergies: 'Pénicilline',
      notes: 'Surveillance annuelle des nævi (grains de beauté).',
      createdAt: lastWeek,
    },
    {
      id: 'pat_4',
      fullName: 'Salma Chraïbi',
      phone: '06 68 91 52 40',
      birthDate: '2001-02-11',
      email: 'salma.chraibi@exemple.ma',
      city: 'Safi',
      allergies: 'Aucune',
      notes: 'Traitement dermatologique en cours.',
      createdAt: lastWeek,
    },
    {
      id: 'pat_5',
      fullName: 'Rachid Berrada',
      phone: '06 63 15 08 66',
      birthDate: '1969-09-14',
      email: 'r.berrada@exemple.ma',
      city: 'Safi',
      allergies: 'Aspirine',
      notes: 'Psoriasis en plaques modéré.',
      createdAt: yesterday,
    },
    {
      id: 'pat_6',
      fullName: 'Nadia Moussaoui',
      phone: '06 70 44 61 95',
      birthDate: '1995-12-09',
      email: 'nadia.moussaoui@exemple.ma',
      city: 'Safi',
      allergies: 'Aucune allergie déclarée',
      notes: 'Première visite pour bilan capillaire.',
      createdAt: today,
    },
  ];

  const appointments = [
    {
      id: 'rdv_1',
      patientId: 'pat_1',
      patientName: 'Youssef El Amrani',
      patientPhone: '06 61 23 45 89',
      motif: 'Suivi acné et soins du visage',
      date: today,
      time: '09:30',
      status: 'confirmed',
      notes: 'Contrôle tolérance traitement local.',
      createdAt: lastWeek,
    },
    {
      id: 'rdv_2',
      patientId: 'pat_2',
      patientName: 'Fatima Zahra Benali',
      patientPhone: '06 72 84 19 02',
      motif: 'Eczéma, psoriasis ou allergie cutanée',
      date: today,
      time: '10:30',
      status: 'pending',
      notes: 'Poussée eczéma au niveau des mains.',
      createdAt: yesterday,
    },
    {
      id: 'rdv_3',
      patientId: 'pat_6',
      patientName: 'Nadia Moussaoui',
      patientPhone: '06 70 44 61 95',
      motif: 'Chute de cheveux et cuir chevelu',
      date: today,
      time: '14:00',
      status: 'pending',
      notes: 'Demande de bilan dermatologique.',
      createdAt: today,
    },
    {
      id: 'rdv_4',
      patientId: 'pat_3',
      patientName: 'Karim Tazi',
      patientPhone: '06 54 30 77 14',
      motif: 'Dépistage et contrôle des grains de beauté',
      date: tomorrow,
      time: '10:00',
      status: 'confirmed',
      notes: 'Dermatoscopie annuelle.',
      createdAt: yesterday,
    },
    {
      id: 'rdv_5',
      patientId: 'pat_4',
      patientName: 'Salma Chraïbi',
      patientPhone: '06 68 91 52 40',
      motif: 'Cryothérapie (verrues, lésions bénignes)',
      date: inTwoDays,
      time: '11:30',
      status: 'pending',
      notes: 'Séance de suivi.',
      createdAt: today,
    },
    {
      id: 'rdv_6',
      patientId: 'pat_5',
      patientName: 'Rachid Berrada',
      patientPhone: '06 63 15 08 66',
      motif: 'Eczéma, psoriasis ou allergie cutanée',
      date: yesterday,
      time: '15:00',
      status: 'completed',
      notes: 'Consultation effectuée et ordonnance délivrée.',
      createdAt: lastWeek,
    },
  ];

  const consultations = [
    {
      id: 'cons_1',
      patientId: 'pat_1',
      appointmentId: null,
      date: twoWeeksAgo,
      motif: 'Consultation acné juvénile / adulte',
      diagnostic: 'Acné rétentionnelle et inflammatoire légère du visage',
      notes: 'Bonne observance générale. Conseils de photoprotection quotidienne SPF 50+ non comédogène.',
      prescription: [
        {
          medication: 'Gel nettoyant doux purifiant (sans savon)',
          dosage: '1 lavage matin et soir',
          duration: '2 mois',
          instructions: 'Appliquer sur peau humide puis rincer à l’eau tiède.',
        },
        {
          medication: 'Peroxyde de benzoyle 5% gel',
          dosage: '1 application le soir',
          duration: '8 semaines',
          instructions: 'Appliquer en fine couche sur les zones concernées.',
        },
        {
          medication: 'Écran solaire fluide SPF 50+ peaux grasses',
          dosage: 'Chaque matin et renouveler toutes les 2h au soleil',
          duration: 'En continu',
          instructions: 'Indispensable pendant le traitement.',
        },
      ],
    },
    {
      id: 'cons_2',
      patientId: 'pat_5',
      appointmentId: 'rdv_6',
      date: yesterday,
      motif: 'Suivi psoriasis en plaques',
      diagnostic: 'Psoriasis vulgaire localisé (coudes et genoux)',
      notes: 'Amélioration de 50 % depuis la dernière visite. Poursuite du traitement d’entretien.',
      prescription: [
        {
          medication: 'Calcipotriol / Bétaméthasone pommade',
          dosage: '1 application par jour le soir',
          duration: '3 semaines',
          instructions: 'Appliquer uniquement sur les plaques, ne pas dépasser la dose prescrite.',
        },
        {
          medication: 'Baume émollient relipidant',
          dosage: '2 applications par jour',
          duration: '2 mois',
          instructions: 'Appliquer après la douche sur peau encore légèrement humide.',
        },
      ],
    },
  ];

  return { patients, appointments, consultations };
}

/**
 * Initialise localStorage avec les données de démonstration lors du premier lancement
 */
export function initStorage() {
  if (!localStorage.getItem(STORAGE_KEYS.INITIALIZED)) {
    const seed = createSeedData();
    localStorage.setItem(STORAGE_KEYS.PATIENTS, JSON.stringify(seed.patients));
    localStorage.setItem(STORAGE_KEYS.APPOINTMENTS, JSON.stringify(seed.appointments));
    localStorage.setItem(STORAGE_KEYS.CONSULTATIONS, JSON.stringify(seed.consultations));
    localStorage.setItem(STORAGE_KEYS.INITIALIZED, 'true');
  }
}

/**
 * Réinitialise toutes les données avec le jeu de démonstration initial
 */
export function resetDemoData() {
  const seed = createSeedData();
  localStorage.setItem(STORAGE_KEYS.PATIENTS, JSON.stringify(seed.patients));
  localStorage.setItem(STORAGE_KEYS.APPOINTMENTS, JSON.stringify(seed.appointments));
  localStorage.setItem(STORAGE_KEYS.CONSULTATIONS, JSON.stringify(seed.consultations));
  localStorage.setItem(STORAGE_KEYS.INITIALIZED, 'true');
}

function readList(key) {
  initStorage();
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
  } catch (err) {
    console.error(`Erreur de lecture localStorage (${key}):`, err);
    return [];
  }
}

function writeList(key, data) {
  localStorage.setItem(key, JSON.stringify(data));
}

/* ==========================================================================
   CRUD Patients
   ========================================================================== */

export function getPatients() {
  return readList(STORAGE_KEYS.PATIENTS).sort((a, b) =>
    a.fullName.localeCompare(b.fullName, 'fr')
  );
}

export function getPatientById(id) {
  return readList(STORAGE_KEYS.PATIENTS).find((p) => p.id === id) || null;
}

export function findPatientByPhoneOrName(phone, fullName) {
  const normPhone = (phone || '').replace(/\D/g, '');
  const normName = (fullName || '').trim().toLowerCase();
  const patients = readList(STORAGE_KEYS.PATIENTS);

  return (
    patients.find((p) => {
      const pPhone = (p.phone || '').replace(/\D/g, '');
      return (normPhone && pPhone === normPhone) || p.fullName.trim().toLowerCase() === normName;
    }) || null
  );
}

export function savePatient(patientData) {
  const patients = readList(STORAGE_KEYS.PATIENTS);
  if (patientData.id) {
    const idx = patients.findIndex((p) => p.id === patientData.id);
    if (idx !== -1) {
      patients[idx] = { ...patients[idx], ...patientData };
      writeList(STORAGE_KEYS.PATIENTS, patients);
      return patients[idx];
    }
  }

  const created = {
    id: generateId('pat'),
    fullName: patientData.fullName.trim(),
    phone: patientData.phone.trim(),
    birthDate: patientData.birthDate || '',
    email: (patientData.email || '').trim(),
    city: (patientData.city || 'Safi').trim(),
    allergies: (patientData.allergies || '').trim(),
    notes: (patientData.notes || '').trim(),
    createdAt: getRelativeDate(0, false),
  };
  patients.push(created);
  writeList(STORAGE_KEYS.PATIENTS, patients);
  return created;
}

export function deletePatient(patientId) {
  const patients = readList(STORAGE_KEYS.PATIENTS).filter((p) => p.id !== patientId);
  writeList(STORAGE_KEYS.PATIENTS, patients);

  // Supprimer les consultations liées au dossier patient
  const consultations = readList(STORAGE_KEYS.CONSULTATIONS).filter(
    (c) => c.patientId !== patientId
  );
  writeList(STORAGE_KEYS.CONSULTATIONS, consultations);

  // Détacher les rendez-vous existants ou supprimer ceux liés au patient
  const appointments = readList(STORAGE_KEYS.APPOINTMENTS).filter(
    (a) => a.patientId !== patientId
  );
  writeList(STORAGE_KEYS.APPOINTMENTS, appointments);
}

/* ==========================================================================
   CRUD Rendez-vous
   ========================================================================== */

export function getAppointments() {
  return readList(STORAGE_KEYS.APPOINTMENTS).sort((a, b) => {
    const keyA = `${a.date} ${a.time}`;
    const keyB = `${b.date} ${b.time}`;
    return keyA.localeCompare(keyB);
  });
}

export function getAppointmentById(id) {
  return readList(STORAGE_KEYS.APPOINTMENTS).find((a) => a.id === id) || null;
}

export function saveAppointment(appointmentData) {
  const appointments = readList(STORAGE_KEYS.APPOINTMENTS);

  if (appointmentData.id) {
    const idx = appointments.findIndex((a) => a.id === appointmentData.id);
    if (idx !== -1) {
      appointments[idx] = { ...appointments[idx], ...appointmentData };
      writeList(STORAGE_KEYS.APPOINTMENTS, appointments);
      return appointments[idx];
    }
  }

  // Associer ou créer automatiquement une fiche patient si besoin
  let patientId = appointmentData.patientId || null;
  if (!patientId && appointmentData.patientName && appointmentData.patientPhone) {
    const existing = findPatientByPhoneOrName(
      appointmentData.patientPhone,
      appointmentData.patientName
    );
    if (existing) {
      patientId = existing.id;
    } else {
      const createdPatient = savePatient({
        fullName: appointmentData.patientName,
        phone: appointmentData.patientPhone,
        city: 'Safi',
        notes: 'Dossier créé lors de la prise de rendez-vous en ligne.',
      });
      patientId = createdPatient.id;
    }
  }

  const created = {
    id: generateId('rdv'),
    patientId,
    patientName: appointmentData.patientName.trim(),
    patientPhone: appointmentData.patientPhone.trim(),
    motif: appointmentData.motif.trim(),
    date: appointmentData.date,
    time: appointmentData.time,
    status: appointmentData.status || 'pending',
    notes: (appointmentData.notes || '').trim(),
    createdAt: getRelativeDate(0, false),
  };

  appointments.push(created);
  writeList(STORAGE_KEYS.APPOINTMENTS, appointments);
  return created;
}

export function updateAppointmentStatus(id, status) {
  const appointments = readList(STORAGE_KEYS.APPOINTMENTS);
  const idx = appointments.findIndex((a) => a.id === id);
  if (idx === -1) return null;
  appointments[idx].status = status;
  writeList(STORAGE_KEYS.APPOINTMENTS, appointments);
  return appointments[idx];
}

/* ==========================================================================
   CRUD Consultations & Ordonnances
   ========================================================================== */

export function getConsultations() {
  return readList(STORAGE_KEYS.CONSULTATIONS).sort((a, b) =>
    b.date.localeCompare(a.date)
  );
}

export function getConsultationsByPatient(patientId) {
  return getConsultations().filter((c) => c.patientId === patientId);
}

export function saveConsultation(consultationData) {
  const consultations = readList(STORAGE_KEYS.CONSULTATIONS);

  if (consultationData.id) {
    const idx = consultations.findIndex((c) => c.id === consultationData.id);
    if (idx !== -1) {
      consultations[idx] = { ...consultations[idx], ...consultationData };
      writeList(STORAGE_KEYS.CONSULTATIONS, consultations);
      return consultations[idx];
    }
  }

  const created = {
    id: generateId('cons'),
    patientId: consultationData.patientId,
    appointmentId: consultationData.appointmentId || null,
    date: consultationData.date || getRelativeDate(0, false),
    motif: (consultationData.motif || '').trim(),
    diagnostic: (consultationData.diagnostic || '').trim(),
    notes: (consultationData.notes || '').trim(),
    prescription: Array.isArray(consultationData.prescription)
      ? consultationData.prescription
      : [],
  };

  consultations.push(created);
  writeList(STORAGE_KEYS.CONSULTATIONS, consultations);

  // Si la consultation est liée à un rendez-vous, marquer celui-ci comme terminé
  if (created.appointmentId) {
    updateAppointmentStatus(created.appointmentId, 'completed');
  }

  return created;
}

/* ==========================================================================
   Session Espace Cabinet (Démonstration)
   ========================================================================== */

export function getSession() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SESSION);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setSession(user) {
  localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem(STORAGE_KEYS.SESSION);
}
