// Configuration de l'API REST.
//
// USE_MOCK = true  -> l'app fonctionne sans backend (données simulées sur le téléphone).
// USE_MOCK = false -> l'app appelle le vrai backend Express (dossier /backend).
//
// IMPORTANT avec Expo Go sur un vrai téléphone : "localhost" désigne le téléphone,
// pas votre PC. Remplacez par l'adresse IP locale de votre PC, par ex.
//   http://192.168.1.25:4000/api
// (Windows : `ipconfig` | macOS : `ipconfig getifaddr en0`)
// Émulateur Android : http://10.0.2.2:4000/api
// Simulateur iOS / navigateur web : http://localhost:4000/api

export const USE_MOCK = true;

export const API_URL = 'http://localhost:4000/api';

export const REQUEST_TIMEOUT_MS = 10000;
