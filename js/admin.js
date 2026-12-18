/**
 * Logique principale de l'Espace Cabinet (admin.html)
 * - Authentification de démonstration (Médecin & Secrétaire)
 * - Tableau de bord avec indicateurs temps réel
 * - Gestion des rendez-vous (filtrer par date/statut, confirmer, modifier, annuler)
 * - Gestion des patients (ajouter, modifier, supprimer, rechercher, historique)
 */

import {
  CONSULTATION_MOTIFS,
  clearSession,
  deletePatient,
  getAppointmentById,
  getAppointments,
  getConsultations,
  getConsultationsByPatient,
  getPatientById,
  getPatients,
  getSession,
  initStorage,
  resetDemoData,
  saveAppointment,
  savePatient,
  setSession,
  updateAppointmentStatus,
} from './storage.js';
import {
  formatDateFR,
  formatShortDateFR,
  getDaySlotsStatus,
  getNextAvailableWorkingDate,
  getTodayISO,
} from './slots.js';
import {
  clearFormErrors,
  escapeHTML,
  setFieldError,
  showToast,
  validateAppointmentDate,
  validateOptionalEmail,
  validatePhone,
  validateRequired,
} from './validation.js';
import { initConsultationsModule } from './consultations.js';

const DEMO_USERS = {
  'dr.debbagh': {
    username: 'dr.debbagh',
    password: 'dermato2026',
    displayName: 'Dr Khalid Debbagh',
    roleLabel: 'Médecin Dermatologue',
  },
  secretaire: {
    username: 'secretaire',
    password: 'cabinet2026',
    displayName: 'Amina El Idrissi',
    roleLabel: 'Secrétaire médicale',
  },
};

const STATUS_META = {
  pending: { label: 'En attente', badgeClass: 'badge-pending' },
  confirmed: { label: 'Confirmé', badgeClass: 'badge-confirmed' },
  completed: { label: 'Terminé', badgeClass: 'badge-completed' },
  cancelled: { label: 'Annulé', badgeClass: 'badge-cancelled' },
};

const TAB_TITLES = {
  dashboard: 'Tableau de bord',
  appointments: 'Gestion des rendez-vous',
  patients: 'Dossiers patients',
  consultations: 'Consultations & Ordonnances',
};

let consultationsController = null;

document.addEventListener('DOMContentLoaded', () => {
  initStorage();
  initAuth();
});

/* ==========================================================================
   Authentification (Démonstration)
   ========================================================================== */

function initAuth() {
  const loginView = document.getElementById('login-view');
  const adminApp = document.getElementById('admin-app');
  const loginForm = document.getElementById('login-form');
  const usernameInput = document.getElementById('login-username');
  const passwordInput = document.getElementById('login-password');
  const loginBanner = document.getElementById('login-error-banner');
  const demoDoctorBtn = document.getElementById('demo-doctor-btn');
  const demoSecretaryBtn = document.getElementById('demo-secretary-btn');
  const logoutBtn = document.getElementById('logout-btn');

  function showApp(session) {
    loginView.hidden = true;
    adminApp.hidden = false;
    document.getElementById('session-user-name').textContent = session.displayName;
    document.getElementById('session-user-role').textContent = session.roleLabel;
    document.getElementById('today-date-label').textContent = formatDateFR(getTodayISO());
    initAdminWorkspace();
  }

  function showLogin() {
    adminApp.hidden = true;
    loginView.hidden = false;
    loginForm.reset();
    clearFormErrors(loginForm);
    loginBanner.hidden = true;
  }

  const existingSession = getSession();
  if (existingSession) {
    showApp(existingSession);
  } else {
    showLogin();
  }

  demoDoctorBtn.addEventListener('click', () => {
    usernameInput.value = 'dr.debbagh';
    passwordInput.value = 'dermato2026';
    loginBanner.hidden = true;
    clearFormErrors(loginForm);
  });

  demoSecretaryBtn.addEventListener('click', () => {
    usernameInput.value = 'secretaire';
    passwordInput.value = 'cabinet2026';
    loginBanner.hidden = true;
    clearFormErrors(loginForm);
  });

  loginForm.addEventListener('submit', (event) => {
    event.preventDefault();
    clearFormErrors(loginForm);
    loginBanner.hidden = true;

    const userErr = validateRequired(usernameInput.value, 'Identifiant', 2);
    const passErr = validateRequired(passwordInput.value, 'Mot de passe', 4);
    setFieldError(usernameInput, userErr);
    setFieldError(passwordInput, passErr);
    if (userErr || passErr) return;

    const account = DEMO_USERS[usernameInput.value.trim()];
    if (!account || account.password !== passwordInput.value) {
      loginBanner.textContent = 'Identifiant ou mot de passe incorrect.';
      loginBanner.hidden = false;
      return;
    }

    const session = {
      username: account.username,
      displayName: account.displayName,
      roleLabel: account.roleLabel,
    };
    setSession(session);
    showApp(session);
    showToast(`Bienvenue, ${session.displayName}`, 'success');
  });

  logoutBtn.addEventListener('click', () => {
    clearSession();
    showLogin();
    showToast('Vous êtes déconnecté(e).', 'info');
  });
}

/* ==========================================================================
   Initialisation de l'espace cabinet
   ========================================================================== */

let workspaceInitialized = false;

function initAdminWorkspace() {
  if (!workspaceInitialized) {
    workspaceInitialized = true;
    initTabs();
    initModalClosers();
    initAppointmentsModule();
    initPatientsModule();
    consultationsController = initConsultationsModule({
      onDataChanged: refreshAllViews,
    });

    document.getElementById('reset-demo-btn').addEventListener('click', () => {
      if (window.confirm('Réinitialiser toutes les données avec les données de démonstration ?')) {
        resetDemoData();
        refreshAllViews();
        showToast('Données de démonstration réinitialisées.', 'info');
      }
    });

    document.getElementById('quick-new-rdv-btn').addEventListener('click', () => {
      openAppointmentModal();
    });

    window.addEventListener('storage', refreshAllViews);
  }

  refreshAllViews();
}

function initTabs() {
  const tabBtns = document.querySelectorAll('.nav-tab-btn');
  tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  document.querySelectorAll('[data-goto-tab]').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.gotoTab));
  });
}

function switchTab(tabName) {
  document.querySelectorAll('.nav-tab-btn').forEach((btn) => {
    const active = btn.dataset.tab === tabName;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
  });

  document.querySelectorAll('.tab-panel').forEach((panel) => {
    panel.hidden = panel.id !== `panel-${tabName}`;
  });

  document.getElementById('page-title').textContent = TAB_TITLES[tabName] || 'Espace cabinet';
}

function initModalClosers() {
  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
  });

  document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
    backdrop.addEventListener('click', (event) => {
      if (event.target === backdrop) {
        closeModal(backdrop.id);
      }
    });
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      document.querySelectorAll('.modal-backdrop:not([hidden])').forEach((m) => {
        closeModal(m.id);
      });
    }
  });
}

function openModal(id) {
  const el = document.getElementById(id);
  if (el) el.hidden = false;
}

function closeModal(id) {
  const el = document.getElementById(id);
  if (el) el.hidden = true;
}

function refreshAllViews() {
  renderDashboard();
  renderAppointmentsTable();
  renderPatientsTable();
  if (consultationsController) {
    consultationsController.refresh();
  }
}

/* ==========================================================================
   Tableau de bord
   ========================================================================== */

function renderDashboard() {
  const today = getTodayISO();
  const appointments = getAppointments();
  const patients = getPatients();
  const consultations = getConsultations();

  const todayAppointments = appointments.filter(
    (a) => a.date === today && a.status !== 'cancelled'
  );
  const pendingAppointments = appointments.filter((a) => a.status === 'pending');

  document.getElementById('kpi-today').textContent = String(todayAppointments.length);
  document.getElementById('kpi-pending').textContent = String(pendingAppointments.length);
  document.getElementById('kpi-patients').textContent = String(patients.length);
  document.getElementById('kpi-consultations').textContent = String(consultations.length);

  const badge = document.getElementById('pending-count-badge');
  badge.textContent = String(pendingAppointments.length);
  badge.hidden = pendingAppointments.length === 0;

  // Agenda du jour
  const todayContainer = document.getElementById('dashboard-today-list');
  if (todayAppointments.length === 0) {
    todayContainer.innerHTML = '<div class="empty-state">Aucun rendez-vous prévu aujourd’hui.</div>';
  } else {
    todayContainer.innerHTML = todayAppointments
      .map((rdv) => {
        const meta = STATUS_META[rdv.status] || STATUS_META.pending;
        return `
          <div style="display: flex; justify-content: space-between; align-items: center; gap: 0.75rem; padding: 0.75rem 0; border-bottom: 1px solid var(--color-border);">
            <div>
              <strong>${escapeHTML(rdv.time)} — ${escapeHTML(rdv.patientName)}</strong>
              <div class="text-muted" style="font-size: 0.84rem;">${escapeHTML(rdv.motif)}</div>
            </div>
            <div style="display: flex; align-items: center; gap: 0.45rem; flex-wrap: wrap;">
              <span class="badge ${meta.badgeClass}">${meta.label}</span>
              ${
                rdv.status === 'pending'
                  ? `<button type="button" class="btn btn-success btn-sm dash-confirm-btn" data-id="${escapeHTML(rdv.id)}">Confirmer</button>`
                  : ''
              }
              ${
                rdv.status !== 'completed'
                  ? `<button type="button" class="btn btn-secondary btn-sm dash-consult-btn" data-id="${escapeHTML(rdv.id)}">Consulter</button>`
                  : ''
              }
            </div>
          </div>
        `;
      })
      .join('');

    todayContainer.querySelectorAll('.dash-confirm-btn').forEach((btn) => {
      btn.addEventListener('click', () => handleConfirmAppointment(btn.dataset.id));
    });
    todayContainer.querySelectorAll('.dash-consult-btn').forEach((btn) => {
      btn.addEventListener('click', () => startConsultationFromAppointment(btn.dataset.id));
    });
  }

  // Demandes en attente
  const pendingContainer = document.getElementById('dashboard-pending-list');
  if (pendingAppointments.length === 0) {
    pendingContainer.innerHTML =
      '<div class="empty-state">Toutes les demandes de rendez-vous sont traitées.</div>';
  } else {
    pendingContainer.innerHTML = pendingAppointments
      .slice(0, 6)
      .map(
        (rdv) => `
          <div style="display: flex; justify-content: space-between; align-items: center; gap: 0.75rem; padding: 0.75rem 0; border-bottom: 1px solid var(--color-border);">
            <div>
              <strong>${escapeHTML(rdv.patientName)}</strong>
              <div class="text-muted" style="font-size: 0.84rem;">
                ${escapeHTML(formatShortDateFR(rdv.date))} à ${escapeHTML(rdv.time)} — ${escapeHTML(rdv.patientPhone)}
              </div>
            </div>
            <div style="display: flex; gap: 0.4rem;">
              <button type="button" class="btn btn-success btn-sm dash-pending-confirm" data-id="${escapeHTML(rdv.id)}">Confirmer</button>
              <button type="button" class="btn btn-ghost btn-sm dash-pending-cancel" data-id="${escapeHTML(rdv.id)}">Annuler</button>
            </div>
          </div>
        `
      )
      .join('');

    pendingContainer.querySelectorAll('.dash-pending-confirm').forEach((btn) => {
      btn.addEventListener('click', () => handleConfirmAppointment(btn.dataset.id));
    });
    pendingContainer.querySelectorAll('.dash-pending-cancel').forEach((btn) => {
      btn.addEventListener('click', () => handleCancelAppointment(btn.dataset.id));
    });
  }
}

/* ==========================================================================
   Gestion des Rendez-vous
   ========================================================================== */

function initAppointmentsModule() {
  const dateFilter = document.getElementById('filter-rdv-date');
  const statusFilter = document.getElementById('filter-rdv-status');
  const searchFilter = document.getElementById('filter-rdv-search');
  const todayBtn = document.getElementById('filter-rdv-today-btn');
  const clearBtn = document.getElementById('filter-rdv-clear-btn');
  const addBtn = document.getElementById('add-rdv-btn');

  dateFilter.addEventListener('change', renderAppointmentsTable);
  statusFilter.addEventListener('change', renderAppointmentsTable);
  searchFilter.addEventListener('input', renderAppointmentsTable);

  todayBtn.addEventListener('click', () => {
    dateFilter.value = getTodayISO();
    renderAppointmentsTable();
  });

  clearBtn.addEventListener('click', () => {
    dateFilter.value = '';
    statusFilter.value = 'all';
    searchFilter.value = '';
    renderAppointmentsTable();
  });

  addBtn.addEventListener('click', () => openAppointmentModal());

  // Remplir les motifs dans la modale RDV
  const modalMotif = document.getElementById('modal-rdv-motif');
  CONSULTATION_MOTIFS.forEach((motif) => {
    const opt = document.createElement('option');
    opt.value = motif;
    opt.textContent = motif;
    modalMotif.appendChild(opt);
  });

  // Pré-remplissage quand on sélectionne un patient existant dans la modale
  const modalPatientSelect = document.getElementById('modal-rdv-patient-select');
  modalPatientSelect.addEventListener('change', () => {
    const patient = getPatientById(modalPatientSelect.value);
    if (patient) {
      document.getElementById('modal-rdv-name').value = patient.fullName;
      document.getElementById('modal-rdv-phone').value = patient.phone;
    }
  });

  // Mise à jour des créneaux disponibles dans la modale lors du changement de date
  document.getElementById('modal-rdv-date').addEventListener('change', () => {
    const editingId = document.getElementById('modal-rdv-id').value || null;
    populateModalTimeSlots(
      document.getElementById('modal-rdv-date').value,
      '',
      editingId
    );
  });

  document.getElementById('rdv-modal-form').addEventListener('submit', handleAppointmentModalSubmit);
}

function renderAppointmentsTable() {
  const tbody = document.getElementById('appointments-tbody');
  const dateFilter = document.getElementById('filter-rdv-date').value;
  const statusFilter = document.getElementById('filter-rdv-status').value;
  const query = document.getElementById('filter-rdv-search').value.trim().toLowerCase();

  let list = getAppointments();
  if (dateFilter) {
    list = list.filter((a) => a.date === dateFilter);
  }
  if (statusFilter !== 'all') {
    list = list.filter((a) => a.status === statusFilter);
  }
  if (query) {
    list = list.filter(
      (a) =>
        a.patientName.toLowerCase().includes(query) ||
        a.patientPhone.toLowerCase().includes(query) ||
        a.motif.toLowerCase().includes(query)
    );
  }

  if (list.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6" class="text-muted" style="text-align: center; padding: 2rem;">
          Aucun rendez-vous ne correspond aux filtres sélectionnés.
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = list
    .map((rdv) => {
      const meta = STATUS_META[rdv.status] || STATUS_META.pending;
      return `
        <tr>
          <td>
            <strong>${escapeHTML(formatShortDateFR(rdv.date))}</strong><br />
            <span class="text-muted">${escapeHTML(rdv.time)}</span>
          </td>
          <td><strong>${escapeHTML(rdv.patientName)}</strong></td>
          <td>${escapeHTML(rdv.patientPhone)}</td>
          <td>${escapeHTML(rdv.motif)}</td>
          <td><span class="badge ${meta.badgeClass}">${meta.label}</span></td>
          <td>
            <div class="row-actions">
              ${
                rdv.status === 'pending'
                  ? `<button type="button" class="btn btn-success btn-sm rdv-confirm-btn" data-id="${escapeHTML(rdv.id)}">Confirmer</button>`
                  : ''
              }
              <button type="button" class="btn btn-secondary btn-sm rdv-edit-btn" data-id="${escapeHTML(rdv.id)}">Modifier</button>
              ${
                rdv.status !== 'cancelled' && rdv.status !== 'completed'
                  ? `<button type="button" class="btn btn-primary btn-sm rdv-consult-btn" data-id="${escapeHTML(rdv.id)}">Consulter</button>`
                  : ''
              }
              ${
                rdv.status !== 'cancelled' && rdv.status !== 'completed'
                  ? `<button type="button" class="btn btn-danger btn-sm rdv-cancel-btn" data-id="${escapeHTML(rdv.id)}">Annuler</button>`
                  : ''
              }
            </div>
          </td>
        </tr>
      `;
    })
    .join('');

  tbody.querySelectorAll('.rdv-confirm-btn').forEach((btn) => {
    btn.addEventListener('click', () => handleConfirmAppointment(btn.dataset.id));
  });
  tbody.querySelectorAll('.rdv-edit-btn').forEach((btn) => {
    btn.addEventListener('click', () => openAppointmentModal(btn.dataset.id));
  });
  tbody.querySelectorAll('.rdv-consult-btn').forEach((btn) => {
    btn.addEventListener('click', () => startConsultationFromAppointment(btn.dataset.id));
  });
  tbody.querySelectorAll('.rdv-cancel-btn').forEach((btn) => {
    btn.addEventListener('click', () => handleCancelAppointment(btn.dataset.id));
  });
}

function handleConfirmAppointment(id) {
  updateAppointmentStatus(id, 'confirmed');
  refreshAllViews();
  showToast('Rendez-vous confirmé.', 'success');
}

function handleCancelAppointment(id) {
  if (!window.confirm('Annuler ce rendez-vous ? Le créneau redeviendra disponible en ligne.')) {
    return;
  }
  updateAppointmentStatus(id, 'cancelled');
  refreshAllViews();
  showToast('Rendez-vous annulé. Le créneau a été libéré.', 'info');
}

function startConsultationFromAppointment(appointmentId) {
  const rdv = getAppointmentById(appointmentId);
  if (!rdv) return;
  switchTab('consultations');
  if (consultationsController) {
    consultationsController.prefillFromAppointment(rdv);
  }
}

function openAppointmentModal(appointmentId = null) {
  const form = document.getElementById('rdv-modal-form');
  clearFormErrors(form);

  const patientSelect = document.getElementById('modal-rdv-patient-select');
  patientSelect.innerHTML = '<option value="">— Saisie libre ou nouveau patient —</option>';
  getPatients().forEach((p) => {
    const opt = document.createElement('option');
    opt.value = p.id;
    opt.textContent = `${p.fullName} (${p.phone})`;
    patientSelect.appendChild(opt);
  });

  const existing = appointmentId ? getAppointmentById(appointmentId) : null;
  document.getElementById('rdv-modal-title').textContent = existing
    ? 'Modifier le rendez-vous'
    : 'Nouveau rendez-vous';

  document.getElementById('modal-rdv-id').value = existing ? existing.id : '';
  patientSelect.value = existing && existing.patientId ? existing.patientId : '';
  document.getElementById('modal-rdv-name').value = existing ? existing.patientName : '';
  document.getElementById('modal-rdv-phone').value = existing ? existing.patientPhone : '';
  document.getElementById('modal-rdv-motif').value = existing
    ? existing.motif
    : CONSULTATION_MOTIFS[0];

  const targetDate = existing ? existing.date : getNextAvailableWorkingDate();
  document.getElementById('modal-rdv-date').value = targetDate;
  document.getElementById('modal-rdv-status').value = existing ? existing.status : 'confirmed';
  document.getElementById('modal-rdv-notes').value = existing ? existing.notes : '';

  populateModalTimeSlots(targetDate, existing ? existing.time : '', existing ? existing.id : null);
  openModal('rdv-modal');
}

function populateModalTimeSlots(dateStr, selectedTime = '', excludeAppointmentId = null) {
  const timeSelect = document.getElementById('modal-rdv-time');
  timeSelect.innerHTML = '';

  const { isOpenDay, slots } = getDaySlotsStatus(dateStr, excludeAppointmentId);
  if (!isOpenDay) {
    const opt = document.createElement('option');
    opt.value = '';
    opt.textContent = 'Cabinet fermé (week-end)';
    timeSelect.appendChild(opt);
    return;
  }

  slots.forEach((slot) => {
    const opt = document.createElement('option');
    opt.value = slot.time;
    const isCurrentTime = selectedTime && slot.time === selectedTime;
    if (!slot.available && !isCurrentTime) {
      opt.disabled = true;
      opt.textContent = `${slot.time} (${slot.reason === 'booked' ? 'Réservé' : 'Passé'})`;
    } else {
      opt.textContent = slot.time;
    }
    timeSelect.appendChild(opt);
  });

  if (selectedTime) {
    timeSelect.value = selectedTime;
  } else {
    const firstAvailable = slots.find((s) => s.available);
    if (firstAvailable) timeSelect.value = firstAvailable.time;
  }
}

function handleAppointmentModalSubmit(event) {
  event.preventDefault();
  const form = event.currentTarget;
  clearFormErrors(form);

  const id = document.getElementById('modal-rdv-id').value || null;
  const patientId = document.getElementById('modal-rdv-patient-select').value || null;
  const nameInput = document.getElementById('modal-rdv-name');
  const phoneInput = document.getElementById('modal-rdv-phone');
  const motifInput = document.getElementById('modal-rdv-motif');
  const dateInput = document.getElementById('modal-rdv-date');
  const timeInput = document.getElementById('modal-rdv-time');
  const statusInput = document.getElementById('modal-rdv-status');
  const notesInput = document.getElementById('modal-rdv-notes');

  const nameErr = validateRequired(nameInput.value, 'Nom du patient', 2);
  const phoneErr = validatePhone(phoneInput.value);
  const motifErr = validateRequired(motifInput.value, 'Motif', 2);
  const dateErr = validateAppointmentDate(dateInput.value, { allowPast: Boolean(id) });
  const timeErr = timeInput.value ? '' : 'Veuillez choisir un créneau horaire.';

  setFieldError(nameInput, nameErr);
  setFieldError(phoneInput, phoneErr);
  setFieldError(motifInput, motifErr);
  setFieldError(dateInput, dateErr);
  setFieldError(timeInput, timeErr);

  if (nameErr || phoneErr || motifErr || dateErr || timeErr) return;

  saveAppointment({
    id,
    patientId,
    patientName: nameInput.value,
    patientPhone: phoneInput.value,
    motif: motifInput.value,
    date: dateInput.value,
    time: timeInput.value,
    status: statusInput.value,
    notes: notesInput.value,
  });

  closeModal('rdv-modal');
  refreshAllViews();
  showToast(id ? 'Rendez-vous mis à jour.' : 'Rendez-vous ajouté.', 'success');
}

/* ==========================================================================
   Gestion des Patients
   ========================================================================== */

function initPatientsModule() {
  document
    .getElementById('patient-search-input')
    .addEventListener('input', renderPatientsTable);

  document
    .getElementById('add-patient-btn')
    .addEventListener('click', () => openPatientModal());

  document
    .getElementById('patient-modal-form')
    .addEventListener('submit', handlePatientModalSubmit);
}

function renderPatientsTable() {
  const tbody = document.getElementById('patients-tbody');
  const query = document.getElementById('patient-search-input').value.trim().toLowerCase();

  let patients = getPatients();
  if (query) {
    patients = patients.filter(
      (p) =>
        p.fullName.toLowerCase().includes(query) ||
        p.phone.toLowerCase().includes(query) ||
        (p.email || '').toLowerCase().includes(query) ||
        (p.city || '').toLowerCase().includes(query)
    );
  }

  if (patients.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6" class="text-muted" style="text-align: center; padding: 2rem;">
          Aucun patient trouvé.
        </td>
      </tr>
    `;
    return;
  }

  const allConsultations = getConsultations();

  tbody.innerHTML = patients
    .map((p) => {
      const visitsCount = allConsultations.filter((c) => c.patientId === p.id).length;
      return `
        <tr>
          <td>
            <strong>${escapeHTML(p.fullName)}</strong>
            ${p.email ? `<br /><small class="text-muted">${escapeHTML(p.email)}</small>` : ''}
          </td>
          <td>${escapeHTML(p.phone)}</td>
          <td>${escapeHTML(formatShortDateFR(p.birthDate))}</td>
          <td>
            <div>${escapeHTML(p.allergies || 'Aucune allergie renseignée')}</div>
            ${p.notes ? `<small class="text-muted">${escapeHTML(p.notes)}</small>` : ''}
          </td>
          <td><span class="badge badge-neutral">${visitsCount} visite${visitsCount > 1 ? 's' : ''}</span></td>
          <td>
            <div class="row-actions">
              <button type="button" class="btn btn-secondary btn-sm patient-history-btn" data-id="${escapeHTML(p.id)}">Historique</button>
              <button type="button" class="btn btn-secondary btn-sm patient-edit-btn" data-id="${escapeHTML(p.id)}">Modifier</button>
              <button type="button" class="btn btn-danger btn-sm patient-delete-btn" data-id="${escapeHTML(p.id)}">Supprimer</button>
            </div>
          </td>
        </tr>
      `;
    })
    .join('');

  tbody.querySelectorAll('.patient-history-btn').forEach((btn) => {
    btn.addEventListener('click', () => openPatientHistoryModal(btn.dataset.id));
  });
  tbody.querySelectorAll('.patient-edit-btn').forEach((btn) => {
    btn.addEventListener('click', () => openPatientModal(btn.dataset.id));
  });
  tbody.querySelectorAll('.patient-delete-btn').forEach((btn) => {
    btn.addEventListener('click', () => handleDeletePatient(btn.dataset.id));
  });
}

function openPatientModal(patientId = null) {
  const form = document.getElementById('patient-modal-form');
  clearFormErrors(form);

  const existing = patientId ? getPatientById(patientId) : null;
  document.getElementById('patient-modal-title').textContent = existing
    ? 'Modifier la fiche patient'
    : 'Ajouter un patient';

  document.getElementById('modal-patient-id').value = existing ? existing.id : '';
  document.getElementById('modal-patient-name').value = existing ? existing.fullName : '';
  document.getElementById('modal-patient-phone').value = existing ? existing.phone : '';
  document.getElementById('modal-patient-birth').value = existing ? existing.birthDate || '' : '';
  document.getElementById('modal-patient-email').value = existing ? existing.email || '' : '';
  document.getElementById('modal-patient-city').value = existing ? existing.city || 'Safi' : 'Safi';
  document.getElementById('modal-patient-allergies').value = existing
    ? existing.allergies || ''
    : '';
  document.getElementById('modal-patient-notes').value = existing ? existing.notes || '' : '';

  openModal('patient-modal');
}

function handlePatientModalSubmit(event) {
  event.preventDefault();
  const form = event.currentTarget;
  clearFormErrors(form);

  const id = document.getElementById('modal-patient-id').value || null;
  const nameInput = document.getElementById('modal-patient-name');
  const phoneInput = document.getElementById('modal-patient-phone');
  const emailInput = document.getElementById('modal-patient-email');

  const nameErr = validateRequired(nameInput.value, 'Nom complet', 2);
  const phoneErr = validatePhone(phoneInput.value);
  const emailErr = validateOptionalEmail(emailInput.value);

  setFieldError(nameInput, nameErr);
  setFieldError(phoneInput, phoneErr);
  setFieldError(emailInput, emailErr);

  if (nameErr || phoneErr || emailErr) return;

  savePatient({
    id,
    fullName: nameInput.value,
    phone: phoneInput.value,
    birthDate: document.getElementById('modal-patient-birth').value,
    email: emailInput.value,
    city: document.getElementById('modal-patient-city').value,
    allergies: document.getElementById('modal-patient-allergies').value,
    notes: document.getElementById('modal-patient-notes').value,
  });

  closeModal('patient-modal');
  refreshAllViews();
  showToast(id ? 'Fiche patient mise à jour.' : 'Nouveau patient ajouté.', 'success');
}

function handleDeletePatient(patientId) {
  const patient = getPatientById(patientId);
  if (!patient) return;
  if (
    !window.confirm(
      `Supprimer définitivement le dossier de ${patient.fullName} ainsi que ses rendez-vous et consultations associés ?`
    )
  ) {
    return;
  }
  deletePatient(patientId);
  refreshAllViews();
  showToast(`Dossier de ${patient.fullName} supprimé.`, 'info');
}

function openPatientHistoryModal(patientId) {
  const patient = getPatientById(patientId);
  if (!patient) return;

  document.getElementById('history-modal-title').textContent =
    `Historique des visites — ${patient.fullName}`;

  const consultations = getConsultationsByPatient(patientId);
  const appointments = getAppointments().filter((a) => a.patientId === patientId);
  const body = document.getElementById('history-modal-body');

  const headerHTML = `
    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 0.75rem; padding: 1rem; background: var(--color-primary-soft); border-radius: var(--radius-sm); margin-bottom: 1.25rem; font-size: 0.9rem;">
      <div><strong>Téléphone :</strong> ${escapeHTML(patient.phone)}</div>
      <div><strong>Ville :</strong> ${escapeHTML(patient.city || 'Safi')}</div>
      <div><strong>Naissance :</strong> ${escapeHTML(formatShortDateFR(patient.birthDate))}</div>
      <div><strong>Allergies :</strong> ${escapeHTML(patient.allergies || 'Aucune')}</div>
    </div>
  `;

  const consHTML =
    consultations.length === 0
      ? '<div class="empty-state">Aucune consultation enregistrée pour ce patient.</div>'
      : `<div class="history-timeline">
          ${consultations
            .map(
              (c) => `
              <div class="history-card">
                <div style="display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; margin-bottom: 0.45rem;">
                  <strong>${escapeHTML(formatDateFR(c.date))}</strong>
                  <button type="button" class="btn btn-secondary btn-sm hist-print-btn" data-cons-id="${escapeHTML(c.id)}">
                    Voir l’ordonnance
                  </button>
                </div>
                <div><strong>Motif :</strong> ${escapeHTML(c.motif)}</div>
                ${c.diagnostic ? `<div><strong>Diagnostic :</strong> ${escapeHTML(c.diagnostic)}</div>` : ''}
                ${c.notes ? `<div class="text-muted" style="margin-top: 0.3rem;"><strong>Notes :</strong> ${escapeHTML(c.notes)}</div>` : ''}
                ${
                  c.prescription && c.prescription.length > 0
                    ? `<ul style="margin: 0.5rem 0 0; padding-left: 1.25rem; font-size: 0.88rem;">
                        ${c.prescription
                          .map(
                            (m) =>
                              `<li><strong>${escapeHTML(m.medication)}</strong> — ${escapeHTML(m.dosage)} (${escapeHTML(m.duration)})</li>`
                          )
                          .join('')}
                      </ul>`
                    : ''
                }
              </div>
            `
            )
            .join('')}
        </div>`;

  const rdvHTML =
    appointments.length === 0
      ? ''
      : `<h4 style="margin: 1.5rem 0 0.75rem;">Rendez-vous associés (${appointments.length})</h4>
         <div class="history-timeline">
           ${appointments
             .map((a) => {
               const meta = STATUS_META[a.status] || STATUS_META.pending;
               return `
                 <div class="history-card" style="display: flex; justify-content: space-between; align-items: center;">
                   <div>
                     <strong>${escapeHTML(formatShortDateFR(a.date))} à ${escapeHTML(a.time)}</strong> — ${escapeHTML(a.motif)}
                   </div>
                   <span class="badge ${meta.badgeClass}">${meta.label}</span>
                 </div>
               `;
             })
             .join('')}
         </div>`;

  body.innerHTML = headerHTML + '<h4 style="margin: 0 0 0.75rem;">Consultations médicales</h4>' + consHTML + rdvHTML;

  body.querySelectorAll('.hist-print-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const cons = consultations.find((c) => c.id === btn.dataset.consId);
      if (!cons || !consultationsController) return;
      closeModal('history-modal');
      switchTab('consultations');
      consultationsController.previewConsultation(cons);
      showToast('Ordonnance affichée. Cliquez sur « Imprimer l’ordonnance ».', 'info');
    });
  });

  openModal('history-modal');
}
