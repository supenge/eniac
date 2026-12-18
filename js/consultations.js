/**
 * Module de gestion des consultations et de l'ordonnance imprimable
 */

import {
  getConsultations,
  getPatientById,
  getPatients,
  saveConsultation,
} from './storage.js';
import { formatDateFR, formatShortDateFR, getTodayISO } from './slots.js';
import {
  clearFormErrors,
  escapeHTML,
  setFieldError,
  showToast,
  validateRequired,
} from './validation.js';

/**
 * Initialise le module Consultations & Ordonnances
 */
export function initConsultationsModule({ onDataChanged }) {
  const form = document.getElementById('consultation-form');
  const patientSelect = document.getElementById('cons-patient');
  const dateInput = document.getElementById('cons-date');
  const appointmentIdInput = document.getElementById('cons-appointment-id');
  const motifInput = document.getElementById('cons-motif');
  const diagnosticInput = document.getElementById('cons-diagnostic');
  const notesInput = document.getElementById('cons-notes');
  const prescriptionRows = document.getElementById('prescription-rows');
  const addMedBtn = document.getElementById('add-med-row-btn');
  const printBtn = document.getElementById('print-ordonnance-btn');
  const consultationsTbody = document.getElementById('consultations-tbody');

  if (!form) return null;

  dateInput.value = getTodayISO();

  /**
   * Ajoute une ligne de médicament/soin dans l'éditeur d'ordonnance
   */
  function addPrescriptionRow(item = {}) {
    const row = document.createElement('div');
    row.className = 'prescription-item-row';
    row.innerHTML = `
      <input type="text" class="form-control med-name" placeholder="Médicament ou soin" value="${escapeHTML(item.medication || '')}" aria-label="Médicament ou soin" />
      <input type="text" class="form-control med-dosage" placeholder="Posologie (ex. 1 app./soir)" value="${escapeHTML(item.dosage || '')}" aria-label="Posologie" />
      <input type="text" class="form-control med-duration" placeholder="Durée (ex. 1 mois)" value="${escapeHTML(item.duration || '')}" aria-label="Durée" />
      <button type="button" class="btn btn-ghost btn-sm remove-med-btn" aria-label="Supprimer cette ligne">&times;</button>
      <input type="text" class="form-control instructions-input med-instructions" placeholder="Conseils d'utilisation (optionnel)" value="${escapeHTML(item.instructions || '')}" aria-label="Conseils d'utilisation" />
    `;

    row.querySelector('.remove-med-btn').addEventListener('click', () => {
      row.remove();
      if (prescriptionRows.children.length === 0) {
        addPrescriptionRow();
      }
      updateOrdonnancePreview();
    });

    row.querySelectorAll('input').forEach((inp) => {
      inp.addEventListener('input', updateOrdonnancePreview);
    });

    prescriptionRows.appendChild(row);
    updateOrdonnancePreview();
  }

  /**
   * Lit les lignes d'ordonnance saisies dans le formulaire
   */
  function collectPrescriptionItems() {
    const items = [];
    prescriptionRows.querySelectorAll('.prescription-item-row').forEach((row) => {
      const medication = row.querySelector('.med-name').value.trim();
      const dosage = row.querySelector('.med-dosage').value.trim();
      const duration = row.querySelector('.med-duration').value.trim();
      const instructions = row.querySelector('.med-instructions').value.trim();
      if (medication || dosage || duration) {
        items.push({ medication, dosage, duration, instructions });
      }
    });
    return items;
  }

  /**
   * Met à jour l'aperçu imprimable de l'ordonnance en temps réel
   */
  function updateOrdonnancePreview(overrideData = null) {
    const previewDate = document.getElementById('ord-preview-date');
    const previewPatient = document.getElementById('ord-preview-patient');
    const previewPhone = document.getElementById('ord-preview-phone');
    const previewList = document.getElementById('ord-preview-list');

    const patientId = overrideData ? overrideData.patientId : patientSelect.value;
    const patient = patientId ? getPatientById(patientId) : null;
    const dateVal = overrideData ? overrideData.date : dateInput.value;
    const items = overrideData ? overrideData.prescription : collectPrescriptionItems();

    previewDate.textContent = `Date : ${formatDateFR(dateVal, false)}`;
    previewPatient.textContent = patient ? patient.fullName : '—';
    previewPhone.textContent = patient && patient.phone ? `Tél. : ${patient.phone}` : '';

    if (!items || items.length === 0) {
      previewList.innerHTML =
        '<li class="text-muted">Ajoutez un traitement pour prévisualiser l’ordonnance.</li>';
      return;
    }

    previewList.innerHTML = items
      .map((item, idx) => {
        const metaParts = [item.dosage, item.duration].filter(Boolean).join(' — ');
        return `
          <li>
            <div class="ord-med-name">${idx + 1}. ${escapeHTML(item.medication || 'Traitement')}</div>
            ${metaParts ? `<div class="ord-med-posology">${escapeHTML(metaParts)}</div>` : ''}
            ${item.instructions ? `<div class="ord-med-posology"><em>${escapeHTML(item.instructions)}</em></div>` : ''}
          </li>
        `;
      })
      .join('');
  }

  /**
   * Recharge la liste des patients et l'historique des consultations
   */
  function refresh() {
    const currentVal = patientSelect.value;
    const patients = getPatients();
    patientSelect.innerHTML = '<option value="">— Sélectionner un patient —</option>';
    patients.forEach((p) => {
      const opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = `${p.fullName} (${p.phone})`;
      patientSelect.appendChild(opt);
    });
    if (currentVal && patients.some((p) => p.id === currentVal)) {
      patientSelect.value = currentVal;
    }

    renderConsultationsTable();
    updateOrdonnancePreview();
  }

  function renderConsultationsTable() {
    const consultations = getConsultations();
    if (consultations.length === 0) {
      consultationsTbody.innerHTML = `
        <tr>
          <td colspan="5" class="text-muted" style="text-align: center; padding: 1.5rem;">
            Aucune consultation enregistrée pour le moment.
          </td>
        </tr>
      `;
      return;
    }

    consultationsTbody.innerHTML = consultations
      .map((c) => {
        const patient = getPatientById(c.patientId);
        const count = (c.prescription || []).length;
        return `
          <tr>
            <td>${escapeHTML(formatShortDateFR(c.date))}</td>
            <td><strong>${escapeHTML(patient ? patient.fullName : 'Patient supprimé')}</strong></td>
            <td>
              <div>${escapeHTML(c.motif)}</div>
              ${c.diagnostic ? `<small class="text-muted">${escapeHTML(c.diagnostic)}</small>` : ''}
            </td>
            <td><span class="badge badge-neutral">${count} ligne${count > 1 ? 's' : ''}</span></td>
            <td>
              <div class="row-actions">
                <button type="button" class="btn btn-secondary btn-sm load-ord-btn" data-id="${escapeHTML(c.id)}">
                  Afficher / Imprimer
                </button>
              </div>
            </td>
          </tr>
        `;
      })
      .join('');

    consultationsTbody.querySelectorAll('.load-ord-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cons = getConsultations().find((c) => c.id === btn.dataset.id);
        if (!cons) return;
        updateOrdonnancePreview(cons);
        document.getElementById('ordonnance-preview').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        showToast('Ordonnance chargée dans l’aperçu. Cliquez sur « Imprimer l’ordonnance ».', 'info');
      });
    });
  }

  /**
   * Pré-remplit le formulaire depuis un rendez-vous
   */
  function prefillFromAppointment(appointment) {
    refresh();
    if (appointment.patientId) {
      patientSelect.value = appointment.patientId;
    }
    appointmentIdInput.value = appointment.id;
    dateInput.value = getTodayISO();
    motifInput.value = appointment.motif || '';
    diagnosticInput.value = '';
    notesInput.value = appointment.notes || '';
    prescriptionRows.innerHTML = '';
    addPrescriptionRow();
    updateOrdonnancePreview();
  }

  addMedBtn.addEventListener('click', () => addPrescriptionRow());
  patientSelect.addEventListener('change', () => updateOrdonnancePreview());
  dateInput.addEventListener('change', () => updateOrdonnancePreview());

  printBtn.addEventListener('click', () => {
    window.print();
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    clearFormErrors(form);

    const patientErr = validateRequired(patientSelect.value, 'Patient', 1);
    const dateErr = dateInput.value ? '' : 'Veuillez saisir la date de consultation.';
    const motifErr = validateRequired(motifInput.value, 'Motif de la visite', 2);

    setFieldError(patientSelect, patientErr);
    setFieldError(dateInput, dateErr);
    setFieldError(motifInput, motifErr);

    if (patientErr || dateErr || motifErr) {
      showToast('Veuillez compléter les champs obligatoires de la consultation.', 'error');
      return;
    }

    const prescription = collectPrescriptionItems();
    const saved = saveConsultation({
      patientId: patientSelect.value,
      appointmentId: appointmentIdInput.value || null,
      date: dateInput.value,
      motif: motifInput.value,
      diagnostic: diagnosticInput.value,
      notes: notesInput.value,
      prescription,
    });

    appointmentIdInput.value = '';
    showToast('Consultation et ordonnance enregistrées.', 'success');
    updateOrdonnancePreview(saved);
    onDataChanged();
  });

  // Ligne initiale vide
  addPrescriptionRow();
  refresh();

  return {
    refresh,
    prefillFromAppointment,
    previewConsultation: updateOrdonnancePreview,
  };
}
