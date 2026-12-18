/**
 * Logique de l'interface publique (patients) — index.html
 * Gestion de la navigation responsive, du calendrier de créneaux en temps réel
 * et de la prise de rendez-vous enregistrée dans localStorage.
 */

import {
  CONSULTATION_MOTIFS,
  initStorage,
  saveAppointment,
} from './storage.js';
import {
  formatDateFR,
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
  validatePhone,
  validateRequired,
} from './validation.js';

document.addEventListener('DOMContentLoaded', () => {
  initStorage();
  initMobileNav();
  initBookingForm();
});

/**
 * Menu mobile accessible (bouton hamburger)
 */
function initMobileNav() {
  const toggleBtn = document.getElementById('nav-toggle-btn');
  const navCollapse = document.getElementById('primary-nav');
  if (!toggleBtn || !navCollapse) return;

  toggleBtn.addEventListener('click', () => {
    const isOpen = navCollapse.classList.toggle('is-open');
    toggleBtn.setAttribute('aria-expanded', String(isOpen));
  });

  // Fermer le menu après clic sur un lien sur mobile
  navCollapse.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      navCollapse.classList.remove('is-open');
      toggleBtn.setAttribute('aria-expanded', 'false');
    });
  });
}

/**
 * Initialise le formulaire de prise de rendez-vous et le sélecteur de créneaux
 */
function initBookingForm() {
  const form = document.getElementById('booking-form');
  const nameInput = document.getElementById('patient-name');
  const phoneInput = document.getElementById('patient-phone');
  const motifSelect = document.getElementById('appointment-motif');
  const dateInput = document.getElementById('appointment-date');
  const timeInput = document.getElementById('appointment-time');
  const notesInput = document.getElementById('appointment-notes');
  const slotsGrid = document.getElementById('slots-grid');
  const slotsMsg = document.getElementById('slots-status-message');
  const confirmationBox = document.getElementById('booking-confirmation');
  const confirmationDetails = document.getElementById('booking-confirmation-details');
  const newBookingBtn = document.getElementById('new-booking-btn');

  if (!form || !dateInput || !slotsGrid) return;

  // Remplir la liste des motifs de consultation dermatologique
  CONSULTATION_MOTIFS.forEach((motif) => {
    const opt = document.createElement('option');
    opt.value = motif;
    opt.textContent = motif;
    motifSelect.appendChild(opt);
  });

  // Définir la date minimale (aujourd'hui) et pré-sélectionner le prochain jour ouvré
  dateInput.min = getTodayISO();
  dateInput.value = getNextAvailableWorkingDate();

  /**
   * Met à jour visuellement la grille des créneaux pour la date sélectionnée
   */
  function renderSlots() {
    const selectedDate = dateInput.value;
    timeInput.value = '';
    setFieldError(timeInput, '');
    slotsGrid.innerHTML = '';

    if (!selectedDate) {
      slotsMsg.hidden = false;
      slotsMsg.textContent = 'Veuillez choisir une date pour afficher les créneaux disponibles.';
      return;
    }

    const { isOpenDay, isPastDay, slots } = getDaySlotsStatus(selectedDate);

    if (!isOpenDay) {
      slotsMsg.hidden = false;
      slotsMsg.className = 'alert alert-warning';
      slotsMsg.textContent =
        'Le cabinet est fermé le samedi et le dimanche. Horaires : lundi au vendredi, 09h00 – 17h00.';
      renderSlotButtons(slots);
      return;
    }

    if (isPastDay) {
      slotsMsg.hidden = false;
      slotsMsg.className = 'alert alert-warning';
      slotsMsg.textContent = 'Cette date est déjà passée. Veuillez sélectionner une date à venir.';
      renderSlotButtons(slots);
      return;
    }

    const availableCount = slots.filter((s) => s.available).length;
    if (availableCount === 0) {
      slotsMsg.hidden = false;
      slotsMsg.className = 'alert alert-warning';
      slotsMsg.textContent =
        'Aucun créneau n’est disponible pour cette journée. Veuillez choisir une autre date.';
    } else {
      slotsMsg.hidden = false;
      slotsMsg.className = 'alert alert-info';
      slotsMsg.textContent = `${availableCount} créneau${availableCount > 1 ? 'x' : ''} disponible${availableCount > 1 ? 's' : ''} le ${formatDateFR(selectedDate)}.`;
    }

    renderSlotButtons(slots);
  }

  function renderSlotButtons(slots) {
    slots.forEach((slot) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'slot-btn';
      btn.dataset.time = slot.time;

      if (!slot.available) {
        btn.disabled = true;
        const reasonLabel =
          slot.reason === 'booked'
            ? 'Réservé'
            : slot.reason === 'closed'
              ? 'Fermé'
              : 'Passé';
        btn.innerHTML = `<span>${escapeHTML(slot.time)}</span><span class="slot-sub">${reasonLabel}</span>`;
        btn.setAttribute('aria-label', `Créneau ${slot.time} indisponible (${reasonLabel})`);
      } else {
        btn.innerHTML = `<span>${escapeHTML(slot.time)}</span><span class="slot-sub">Disponible</span>`;
        btn.setAttribute('aria-pressed', 'false');
        btn.addEventListener('click', () => {
          slotsGrid.querySelectorAll('.slot-btn').forEach((b) => {
            b.classList.remove('is-selected');
            b.setAttribute('aria-pressed', 'false');
          });
          btn.classList.add('is-selected');
          btn.setAttribute('aria-pressed', 'true');
          timeInput.value = slot.time;
          setFieldError(timeInput, '');
        });
      }

      slotsGrid.appendChild(btn);
    });
  }

  dateInput.addEventListener('change', () => {
    setFieldError(dateInput, validateAppointmentDate(dateInput.value));
    renderSlots();
  });

  // Synchroniser en direct si l'espace cabinet modifie localStorage dans un autre onglet
  window.addEventListener('storage', () => {
    renderSlots();
  });

  renderSlots();

  // Validation et soumission du formulaire
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    clearFormErrors(form);

    const nameErr = validateRequired(nameInput.value, 'Nom complet', 2);
    const phoneErr = validatePhone(phoneInput.value);
    const motifErr = validateRequired(motifSelect.value, 'Motif de consultation', 2);
    const dateErr = validateAppointmentDate(dateInput.value);
    const timeErr = timeInput.value
      ? ''
      : 'Veuillez sélectionner un créneau horaire disponible.';

    setFieldError(nameInput, nameErr);
    setFieldError(phoneInput, phoneErr);
    setFieldError(motifSelect, motifErr);
    setFieldError(dateInput, dateErr);
    setFieldError(timeInput, timeErr);

    if (nameErr || phoneErr || motifErr || dateErr || timeErr) {
      showToast('Veuillez corriger les champs signalés avant de valider.', 'error');
      const firstInvalid = form.querySelector('.is-invalid');
      if (firstInvalid) firstInvalid.focus();
      return;
    }

    // Double vérification juste avant enregistrement
    const latestDayStatus = getDaySlotsStatus(dateInput.value);
    const targetSlot = latestDayStatus.slots.find((s) => s.time === timeInput.value);
    if (!targetSlot || !targetSlot.available) {
      showToast(
        'Ce créneau vient d’être réservé ou n’est plus disponible. Merci d’en choisir un autre.',
        'error'
      );
      renderSlots();
      return;
    }

    const saved = saveAppointment({
      patientName: nameInput.value,
      patientPhone: phoneInput.value,
      motif: motifSelect.value,
      date: dateInput.value,
      time: timeInput.value,
      notes: notesInput.value,
      status: 'pending',
    });

    confirmationDetails.innerHTML = `
      <strong>Patient :</strong> ${escapeHTML(saved.patientName)}<br />
      <strong>Téléphone :</strong> ${escapeHTML(saved.patientPhone)}<br />
      <strong>Date &amp; heure :</strong> ${escapeHTML(formatDateFR(saved.date))} à ${escapeHTML(saved.time)}<br />
      <strong>Motif :</strong> ${escapeHTML(saved.motif)}<br />
      <strong>Statut :</strong> En attente de confirmation par le cabinet
    `;
    confirmationBox.hidden = false;
    confirmationBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

    showToast('Votre demande de rendez-vous a bien été enregistrée !', 'success');

    // Réinitialiser les champs tout en rafraîchissant les créneaux (le créneau réservé passe à "Réservé")
    const bookedDate = dateInput.value;
    form.reset();
    dateInput.value = bookedDate;
    renderSlots();
  });

  if (newBookingBtn) {
    newBookingBtn.addEventListener('click', () => {
      confirmationBox.hidden = true;
      nameInput.focus();
    });
  }
}
