/**
 * Module de calcul des créneaux horaires disponibles
 * Horaires : Lundi au vendredi, 09h00 – 17h00, créneaux de 30 minutes.
 */

import { CABINET_INFO, getAppointments } from './storage.js';

/**
 * Retourne la date locale du jour au format YYYY-MM-DD
 */
export function getTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Formate une date ISO (YYYY-MM-DD) en français lisible (ex: jeudi 17 décembre 2026)
 */
export function formatDateFR(dateStr, withWeekday = true) {
  if (!dateStr) return '—';
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const date = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat('fr-FR', {
    weekday: withWeekday ? 'long' : undefined,
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

/**
 * Formate une date ISO courte (ex: 17/12/2026)
 */
export function formatShortDateFR(dateStr) {
  if (!dateStr) return '—';
  const [y, m, d] = dateStr.split('-');
  if (!y || !m || !d) return dateStr;
  return `${d}/${m}/${y}`;
}

/**
 * Vérifie si une date (YYYY-MM-DD) correspond à un jour d'ouverture (lundi-vendredi)
 */
export function isWorkingDay(dateStr) {
  if (!dateStr) return false;
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  const dayOfWeek = date.getDay(); // 0 = Dimanche, 1 = Lundi, ..., 6 = Samedi
  return CABINET_INFO.openingDays.includes(dayOfWeek);
}

/**
 * Génère la liste brute de tous les créneaux de la journée (09:00 à 16:30)
 */
export function generateDailyTimeSlots() {
  const slots = [];
  const startMinutes = CABINET_INFO.startHour * 60;
  const endMinutes = CABINET_INFO.endHour * 60;
  const step = CABINET_INFO.slotDurationMinutes;

  for (let mins = startMinutes; mins < endMinutes; mins += step) {
    const h = String(Math.floor(mins / 60)).padStart(2, '0');
    const m = String(mins % 60).padStart(2, '0');
    slots.push(`${h}:${m}`);
  }
  return slots;
}

/**
 * Vérifie si un créneau (dateStr + timeStr) est déjà passé par rapport à l'heure actuelle
 */
export function isSlotInPast(dateStr, timeStr) {
  const today = getTodayISO();
  if (dateStr < today) return true;
  if (dateStr > today) return false;

  const now = new Date();
  const [hour, minute] = timeStr.split(':').map(Number);
  const slotDate = new Date();
  slotDate.setHours(hour, minute, 0, 0);

  return slotDate.getTime() <= now.getTime();
}

/**
 * Retourne l'état de chaque créneau pour une date donnée :
 * - isOpenDay : booléen (lundi-vendredi)
 * - isPastDay : booléen (date antérieure à aujourd'hui)
 * - slots : [{ time, available, reason }]
 *   reason ∈ 'ok' | 'closed' | 'past' | 'booked'
 */
export function getDaySlotsStatus(dateStr, excludeAppointmentId = null) {
  const baseSlots = generateDailyTimeSlots();
  const today = getTodayISO();

  if (!dateStr || !isWorkingDay(dateStr)) {
    return {
      isOpenDay: false,
      isPastDay: dateStr ? dateStr < today : false,
      slots: baseSlots.map((time) => ({
        time,
        available: false,
        reason: 'closed',
      })),
    };
  }

  const isPastDay = dateStr < today;
  const appointments = getAppointments();
  const bookedTimes = new Set(
    appointments
      .filter(
        (rdv) =>
          rdv.date === dateStr &&
          rdv.status !== 'cancelled' &&
          rdv.id !== excludeAppointmentId
      )
      .map((rdv) => rdv.time)
  );

  const slots = baseSlots.map((time) => {
    if (isPastDay || isSlotInPast(dateStr, time)) {
      return { time, available: false, reason: 'past' };
    }
    if (bookedTimes.has(time)) {
      return { time, available: false, reason: 'booked' };
    }
    return { time, available: true, reason: 'ok' };
  });

  return {
    isOpenDay: true,
    isPastDay,
    slots,
  };
}

/**
 * Retourne le prochain jour ouvré disponible (aujourd'hui s'il reste des créneaux, sinon le suivant)
 */
export function getNextAvailableWorkingDate() {
  const cursor = new Date();
  cursor.setHours(12, 0, 0, 0);

  for (let i = 0; i < 14; i++) {
    const y = cursor.getFullYear();
    const m = String(cursor.getMonth() + 1).padStart(2, '0');
    const d = String(cursor.getDate()).padStart(2, '0');
    const iso = `${y}-${m}-${d}`;

    if (isWorkingDay(iso)) {
      const status = getDaySlotsStatus(iso);
      if (status.slots.some((s) => s.available)) {
        return iso;
      }
    }
    cursor.setDate(cursor.getDate() + 1);
  }

  return getTodayISO();
}
