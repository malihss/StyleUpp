# StyleUp – Module Étudiant 1 : Authentification, Profil et Stockage local

Branche GitHub : `feature/auth-profile`

## Contenu

```
StyleUp/
├── frontend/                 Application React Native (Expo, JavaScript)
│   ├── App.js
│   └── src/
│       ├── components/       AppButton, AppInput, Checkbox, ErrorBanner, Logo, AuthLayout, Avatar, TabBar
│       ├── context/          AuthContext.js  (état global de connexion – Context API)
│       ├── navigation/       AppNavigator.js (React Navigation + protection des écrans)
│       ├── screens/
│       │   ├── Onboarding/   OnboardingScreen (3 diapositives)
│       │   ├── Auth/         LoginScreen, RegisterScreen
│       │   ├── Profile/      ProfileScreen, EditProfileScreen
│       │   └── Placeholder/  écrans temporaires Accueil, Panier, Favoris, Messages
│       ├── services/         config.js, api.js, authService.js, mockServer.js
│       └── utils/            validation.js, storage.js (AsyncStorage), theme.js
│   └── assets/images/        onboarding1.jpg, onboarding2.jpg, onboarding3.jpg
└── backend/                  API REST Node.js / Express (auth + profil)
    └── server.js
```

## Fonctionnalités réalisées

| Mission | Où |
|---|---|
| Onboarding (3 diapositives) puis Login et Register | `screens/Onboarding/`, `screens/Auth/` |
| Écran Profil (infos, préférences, déconnexion) + modification + changement de mot de passe | `screens/Profile/` |
| Validation des formulaires (champs obligatoires, format email, mot de passe, confirmation, CGU, identifiants incorrects) | `utils/validation.js` + messages sous chaque champ |
| Connexion aux endpoints REST | `services/authService.js`, `services/api.js` |
| État de connexion / déconnexion | `context/AuthContext.js` |
| AsyncStorage : session (jeton + utilisateur) et préférences (« Se souvenir de mon email », notifications) | `utils/storage.js` |
| Protection des écrans | `navigation/AppNavigator.js` (pile Auth OU pile App selon la session) |

Design : bordeaux `#6B1428`, titres en Playfair Display, textes en Poppins, barre d'onglets flottante.

### Mettre vos propres photos
Les images de fond fournies sont des dégradés provisoires. Remplacez `frontend/assets/images/onboarding1.jpg`, `onboarding2.jpg` et `onboarding3.jpg` par vos photos (format portrait, **mêmes noms de fichiers**). `onboarding1.jpg` sert aussi de fond à l'en-tête des écrans Login/Register.

Le mot de passe n'est **jamais** stocké sur le téléphone. Côté serveur, il est haché avec scrypt.

---

## Lancer le projet dans VS Code

### Prérequis
- [Node.js](https://nodejs.org) 20 ou plus récent
- L'application **Expo Go** sur votre téléphone (Play Store / App Store), **ou** un émulateur Android, **ou** simplement un navigateur web

### 1. Lancer l'application (mode démo, sans backend)

Ouvrez le dossier `StyleUp` dans VS Code, puis dans un terminal (`Ctrl + ù` ou `Terminal > Nouveau terminal`) :

```bash
cd frontend
npm install
npx expo start
```

Ensuite :
- **Téléphone** : scannez le QR code avec Expo Go (Android) ou l'appareil photo (iPhone). Le PC et le téléphone doivent être sur le même Wi-Fi.
- **Navigateur** : appuyez sur `w` dans le terminal.
- **Émulateur Android** : appuyez sur `a`.

Compte de démonstration : **demo@styleup.com / demo123** (ou créez un compte).

> Par défaut `USE_MOCK = true` dans `frontend/src/services/config.js` : l'app simule l'API sur le téléphone, avec les mêmes routes et formats JSON que le vrai backend. Cela permet de travailler sans serveur.

### 2. Utiliser le vrai backend REST

Dans un **deuxième terminal** :

```bash
cd backend
npm install
npm start
```

L'API démarre sur `http://localhost:4000/api`. Ensuite, dans `frontend/src/services/config.js` :

```js
export const USE_MOCK = false;
export const API_URL = 'http://192.168.X.X:4000/api'; // IP de votre PC
```

| Où tourne l'app | API_URL |
|---|---|
| Navigateur web / simulateur iOS | `http://localhost:4000/api` |
| Émulateur Android | `http://10.0.2.2:4000/api` |
| Téléphone avec Expo Go | `http://<IP-du-PC>:4000/api` (Windows : `ipconfig`, macOS : `ipconfig getifaddr en0`) |

Si le téléphone ne joint pas le serveur, autorisez Node.js dans le pare-feu Windows.

---

## Contrat de l'API (à partager avec le groupe)

| Méthode | Route | Corps | Réponse |
|---|---|---|---|
| POST | `/api/auth/register` | `{ firstName, lastName, email, password }` | `201 { token, user }` · `409` email déjà utilisé |
| POST | `/api/auth/login` | `{ email, password }` | `200 { token, user }` · `401` identifiants incorrects |
| POST | `/api/auth/logout` | – (Bearer) | `{ message }` |
| GET | `/api/users/me` | – (Bearer) | `user` |
| PUT | `/api/users/me` | `{ firstName?, lastName?, phone?, address?, avatarUrl? }` (Bearer) | `user` (l'email n'est pas modifiable) |
| PUT | `/api/users/me/password` | `{ currentPassword, newPassword }` (Bearer) | `{ message }` · `400` mot de passe actuel incorrect |

`user = { id, firstName, lastName, email, phone, address, avatarUrl, createdAt }`
Les routes protégées attendent l'en-tête `Authorization: Bearer <token>`.

## Pour les autres membres du groupe

- **Savoir si l'utilisateur est connecté / qui il est :**
  ```js
  import { useAuth } from '../context/AuthContext';
  const { user, isAuthenticated, logout } = useAuth();
  ```
- **Appeler une API protégée** (catalogue, panier…) : utilisez `apiRequest` de `services/api.js`, qui ajoute le jeton automatiquement.
  ```js
  import { apiRequest } from '../services/api';
  const products = await apiRequest('/products');
  ```
- **Ajouter vos écrans** : remplacez votre onglet dans `MainTabs` (`navigation/AppNavigator.js`) — Accueil (Étudiant 2), Favoris (3), Panier (4), Messages (5). Les écrans de détail s'ajoutent dans `AppStack`. Tout y est automatiquement protégé.
- **Styles communs** : couleurs et polices dans `utils/theme.js`, composants `AppButton`, `AppInput`, `ErrorBanner`… à réutiliser.

## Tests manuels effectués

| Test | Résultat attendu |
|---|---|
| Login avec champs vides | Messages « obligatoire » sous chaque champ |
| Email au mauvais format | « Format d'email invalide » |
| Mauvais mot de passe | Bandeau « Email ou mot de passe incorrect » |
| Inscription avec email existant | « Un compte existe déjà avec cet email » |
| Mots de passe différents / CGU non cochées | Messages d'erreur correspondants |
| Inscription valide | Connexion automatique + accès à l'accueil |
| Fermer puis rouvrir l'app | Toujours connecté (session AsyncStorage) |
| « Se souvenir de mon email » | Email pré-rempli au prochain login (désactivable dans Profil > Préférences) |
| Modifier le profil | « Profil mis à jour », données conservées |
| Photo de profil (URL) | L'avatar affiche la photo, sinon les initiales |
| Changer le mot de passe avec un mauvais mot de passe actuel | « Mot de passe actuel incorrect » |
| Changer le mot de passe correctement | Connexion possible avec le nouveau mot de passe |
| Déconnexion | Retour au Login, écrans protégés inaccessibles |
# StyleUpp
