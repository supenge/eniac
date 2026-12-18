# Cabinet Médical — Dr Khalid Debbagh (Dermatologue à Safi)

Application web front-end (HTML5, CSS3, JavaScript ES6+ natif, sans framework ni backend) destinée à la gestion d’un cabinet de dermatologie : un **portail public pour les patients** et un **espace cabinet pour le médecin et le secrétariat**.

Toutes les données (patients, rendez-vous, consultations, ordonnances et session de démonstration) sont persistées localement dans le navigateur via `localStorage`.

---

## Fonctionnalités

### 1. Portail public (`index.html`)
- **Accueil** : présentation du cabinet du Dr Khalid Debbagh à Safi et accès rapide à la prise de rendez-vous.
- **Services & Le médecin** : présentation des soins dermatologiques (dermatologie médicale, dépistage/dermatoscopie, pédiatrie, cryothérapie, cuir chevelu & ongles) et du praticien.
- **Prise de rendez-vous en ligne** :
  - Horaires configurés : **lundi au vendredi, 09h00 – 17h00** (créneaux de **30 min**).
  - Désactivation automatique des créneaux déjà réservés, passés ou hors horaires d’ouverture (week-end).
  - Validation des champs (nom, téléphone marocain/international, motif, date, créneau) avec messages d’erreur et confirmation immédiate.
- **Contact** : adresse à Safi, numéros de téléphone, horaires et carte interactive intégrée.

### 2. Espace cabinet (`admin.html`)
- **Connexion (démonstration)** :
  - **Médecin** : identifiant `dr.debbagh` / mot de passe `dermato2026`
  - **Secrétaire** : identifiant `secretaire` / mot de passe `cabinet2026`
  - Boutons de remplissage rapide disponibles sur la page de connexion.
- **Tableau de bord** : indicateurs en temps réel (rendez-vous du jour, demandes en attente, total patients, consultations) et listes d’actions rapides.
- **Rendez-vous** : filtrage par date, statut et recherche texte ; ajout, confirmation, modification (avec vérification des créneaux disponibles) et annulation (libère immédiatement le créneau côté patient).
- **Patients** : ajout, modification, suppression (avec confirmation), recherche instantanée et consultation de l’historique complet des visites.
- **Consultations & Ordonnances** : saisie du motif, diagnostic, notes cliniques internes et lignes d’ordonnance avec aperçu en direct et **impression dédiée** (`@media print` via le bouton *Imprimer l’ordonnance*).
- **Données de test** : un jeu de données fictives est chargé automatiquement au premier lancement ; un bouton *Réinitialiser démo* permet de restaurer l’état initial à tout moment.

---

## Structure du projet

```text
cabinet_docteur/
├── index.html             # Portail public (patients)
├── admin.html             # Espace cabinet (médecin et secrétaire)
├── README.md              # Documentation de lancement
├── css/
│   ├── styles.css         # Design system global (palette bleu/blanc, formulaires, modales)
│   ├── public.css         # Styles du portail patient
│   └── admin.css          # Styles de l'espace cabinet et règles d'impression (@media print)
└── js/
    ├── storage.js         # Couche localStorage et données fictives de démonstration
    ├── slots.js           # Calcul des créneaux horaires (lun-ven, 09h-17h, 30 min)
    ├── validation.js      # Validation des formulaires, échappement XSS et toasts accessibles
    ├── public.js          # Logique de index.html
    ├── admin.js           # Logique de admin.html (auth, dashboard, RDV, patients)
    └── consultations.js   # Logique des consultations et ordonnances imprimables
```

---

## Comment lancer l’application

Les scripts utilisent les modules JavaScript natifs (`<script type="module">`). Pour éviter le blocage CORS lié au protocole `file://`, lancez le projet via un serveur HTTP local :

### Option 1 — Avec Python (recommandé)
Dans le dossier du projet :
```bash
python -m http.server 8123
```
Puis ouvrez dans votre navigateur :
- Portail patients : `http://localhost:8123/index.html`
- Espace cabinet : `http://localhost:8123/admin.html`

### Option 2 — Avec Node.js
```bash
npx serve -l 8123 .
```
Puis ouvrez `http://localhost:8123/index.html`.

### Option 3 — Avec VS Code (Live Server)
Ouvrez le dossier dans VS Code, faites un clic droit sur `index.html` et choisissez **Open with Live Server**.
