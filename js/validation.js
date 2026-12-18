/**
 * Module de validation des formulaires, échappement HTML et notifications accessibles
 */

import { getTodayISO, isWorkingDay } from './slots.js';

/**
 * Échappe les caractères spéciaux HTML pour éviter toute injection XSS
 */
export function escapeHTML(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Valide un champ texte obligatoire
 */
export function validateRequired(value, fieldLabel, minLength = 2) {
  const trimmed = (value || '').trim();
  if (!trimmed) {
    return `Le champ « ${fieldLabel} » est obligatoire.`;
  }
  if (trimmed.length < minLength) {
    return `Le champ « ${fieldLabel} » doit contenir au moins ${minLength} caractères.`;
  }
  return '';
}

/**
 * Valide un numéro de téléphone (formats marocains et internationaux courants)
 * Exemples valides : 06 12 34 56 78, 0524624510, +212 6 61 48 92 30
 */
export function validatePhone(phone) {
  const trimmed = (phone || '').trim();
  if (!trimmed) {
    return 'Le numéro de téléphone est obligatoire.';
  }
  const cleaned = trimmed.replace(/[\s.\-()]/g, '');
  const moroccanOrIntlRegex = /^(?:(?:\+|00)212[5-7]\d{8}|0[5-7]\d{8}|\+?\d{8,15})$/;
  if (!moroccanOrIntlRegex.test(cleaned)) {
    return 'Veuillez saisir un numéro de téléphone valide (ex. 06 12 34 56 78).';
  }
  return '';
}

/**
 * Valide une adresse e-mail optionnelle
 */
export function validateOptionalEmail(email) {
  const trimmed = (email || '').trim();
  if (!trimmed) return '';
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(trimmed)) {
    return 'Veuillez saisir une adresse e-mail valide.';
  }
  return '';
}

/**
 * Valide une date de rendez-vous (non passée par défaut, jour d'ouverture du cabinet)
 */
export function validateAppointmentDate(dateStr, { allowPast = false } = {}) {
  if (!dateStr) {
    return 'Veuillez sélectionner une date de rendez-vous.';
  }
  if (!allowPast && dateStr < getTodayISO()) {
    return 'Impossible de choisir une date déjà passée.';
  }
  if (!isWorkingDay(dateStr)) {
    return 'Le cabinet est fermé le samedi et le dimanche (ouvert du lundi au vendredi).';
  }
  return '';
}

/**
 * Affiche un message d'erreur sous un champ de formulaire donné
 */
export function setFieldError(inputEl, message) {
  if (!inputEl) return;
  const errorId = inputEl.getAttribute('aria-describedby');
  const errorEl = errorId ? document.getElementById(errorId) : null;

  if (message) {
    inputEl.classList.add('is-invalid');
    inputEl.setAttribute('aria-invalid', 'true');
    if (errorEl) errorEl.textContent = message;
  } else {
    inputEl.classList.remove('is-invalid');
    inputEl.removeAttribute('aria-invalid');
    if (errorEl) errorEl.textContent = '';
  }
}

/**
 * Réinitialise toutes les erreurs d'un formulaire
 */
export function clearFormErrors(formEl) {
  if (!formEl) return;
  formEl.querySelectorAll('.is-invalid').forEach((el) => {
    el.classList.remove('is-invalid');
    el.removeAttribute('aria-invalid');
  });
  formEl.querySelectorAll('.field-error').forEach((el) => {
    el.textContent = '';
  });
}

/**
 * Affiche une notification toast temporaire accessible
 */
export function showToast(message, type = 'success', durationMs = 4500) {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'toast-container';
    container.setAttribute('aria-live', 'polite');
    container.setAttribute('aria-atomic', 'true');
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.setAttribute('role', type === 'error' ? 'alert' : 'status');

  const textSpan = document.createElement('span');
  textSpan.textContent = message;

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'toast-close';
  closeBtn.setAttribute('aria-label', 'Fermer la notification');
  closeBtn.innerHTML = '&times;';

  toast.appendChild(textSpan);
  toast.appendChild(closeBtn);
  container.appendChild(toast);

  const removeToast = () => {
    if (toast.parentNode) {
      toast.parentNode.removeChild(toast);
    }
  };

  closeBtn.addEventListener('click', removeToast);
  if (durationMs > 0) {
    setTimeout(removeToast, durationMs);
  }
}
