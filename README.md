# StyleUp – Modules Étudiant 1 et Étudiant 2 (+ photos Channel3)

| Module | Branche GitHub |
|---|---|
| Étudiant 1 – Authentification, profil, stockage local | `feature/auth-profile` |
| Étudiant 2 – Catalogue, recherche, publication des vêtements | `feature/catalog-products` |

## Contenu

```
StyleUp/
├── frontend/                 Application React Native (Expo, JavaScript)
│   ├── App.js
│   └── src/
│       ├── components/       AppButton, AppInput, Checkbox, ErrorBanner, Logo, AuthLayout, Avatar, TabBar,
│       │   │                 Chip, ScreenHeader, StateView (chargement / vide / erreur)
│       │   └── products/     ProductCard, ProductImage, CategoryList, CategoryIcon, SearchBar,
│       │                     FilterModal, ColorDot, PhotoPicker, ProductForm
│       ├── context/          AuthContext.js  (état global de connexion – Context API)
│       ├── navigation/       AppNavigator.js (React Navigation + protection des écrans)
│       ├── screens/
│       │   ├── Onboarding/   OnboardingScreen (3 diapositives)
│       │   ├── Auth/         LoginScreen, RegisterScreen
│       │   ├── Profile/      ProfileScreen, EditProfileScreen
│       │   ├── Products/     HomeScreen, CatalogScreen, ProductDetailsScreen,
│       │   │                 AddProductScreen, EditProductScreen, MyProductsScreen
│       │   └── Placeholder/  écrans temporaires Panier, Favoris, Messages
│       ├── services/         config.js, api.js, authService.js, mockServer.js,
│       │                     productService.js, mockProducts.js
│       └── utils/            validation.js, storage.js (AsyncStorage), theme.js,
│                             catalog.js, productValidation.js, dialogs.js
│   └── assets/images/        onboarding1.jpg, onboarding2.jpg, onboarding3.jpg
└── backend/                  API REST Node.js / Express
    ├── server.js             auth + profil (Étudiant 1)
    └── products.js           catalogue, annonces, upload des photos (Étudiant 2)
```

## Étudiant 1 – Fonctionnalités réalisées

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
Les photos actuelles sont celles fournies pour la page d'accueil. Pour les changer, remplacez `frontend/assets/images/onboarding1.jpg`, `onboarding2.jpg` et `onboarding3.jpg` par vos photos (format portrait, **mêmes noms de fichiers**). `onboarding1.jpg` sert aussi de fond à l'en-tête des écrans Login/Register.

Le mot de passe n'est **jamais** stocké sur le téléphone. Côté serveur, il est haché avec scrypt.

---

## Étudiant 2 – Catalogue, recherche et publication

| Mission | Où |
|---|---|
| Écran d'accueil (bienvenue, recherche, bannière, catégories, nouveautés, bouton +) | `screens/Products/HomeScreen.js` |
| Catalogue en grille avec rafraîchissement par glissement | `screens/Products/CatalogScreen.js` |
| Carte produit + page de détails (galerie photos, taille, couleur, état, vendeur) | `components/products/ProductCard.js`, `screens/Products/ProductDetailsScreen.js` |
| Recherche (texte, avec délai anti-spam) et filtres catégorie / taille / couleur / prix + tri | `SearchBar.js`, `CategoryList.js`, `FilterModal.js` |
| Formulaire de publication avec 1 à 4 photos (galerie ou appareil photo) | `screens/Products/AddProductScreen.js`, `ProductForm.js`, `PhotoPicker.js` |
| Modifier / supprimer ses annonces (seul le vendeur le peut) | `EditProductScreen.js`, `MyProductsScreen.js` (Profil > Mes annonces), boutons sur la page de détails |
| Consommation des endpoints REST | `services/productService.js` |
| États de chargement, liste vide, erreur API (avec « Réessayer ») | `components/StateView.js` |

Le cœur ♡, « Ajouter au panier » et « Contacter le vendeur » affichent pour l'instant un message : ces boutons seront branchés par les étudiants 3 (Favoris), 4 (Panier) et 5 (Messagerie).

Les 30 annonces de démonstration reçoivent de vraies photos via Channel3 (voir plus bas) ; sans clé, une illustration de la catégorie s'affiche à la place. Les annonces que vous publiez montrent vos vraies photos. Avec le compte démo (Sara Demo), 3 annonces vous appartiennent : vous pouvez tester Modifier et Supprimer dessus.

### API du catalogue

| Méthode | Route | Corps / paramètres | Réponse |
|---|---|---|---|
| GET | `/api/categories` | – | `[{ id, label }]` |
| GET | `/api/showcase` | – | `{ banner, categories: { robes: url, … } }` – photos du dressing |
| GET | `/api/products` | `?search=&category=&sizes=M,L&colors=noir,rose&minPrice=&maxPrice=&sort=recent\|price-asc\|price-desc` | `[product]` |
| GET | `/api/products/:id` | – | `product` · `404` |
| GET | `/api/users/me/products` | (Bearer) | `[product]` – mes annonces |
| POST | `/api/products` | (Bearer) `{ title, description?, price, category, size, color, condition, images: [url] }` | `201 product` · `400` champ invalide |
| PUT | `/api/products/:id` | (Bearer, vendeur) mêmes champs, tous optionnels | `product` · `403` pas le vendeur |
| DELETE | `/api/products/:id` | (Bearer, vendeur) | `{ message }` · `403` |
| POST | `/api/uploads` | (Bearer) `{ base64, mimeType }` (JPEG/PNG/WebP, 5 Mo max) | `201 { url }` |

`product = { id, title, description, price, category, size, color, condition, images, sellerId, sellerName, createdAt, updatedAt }`
Valeurs possibles (catégories, tailles, couleurs, états) : `frontend/src/utils/catalog.js`.

Les photos envoyées au backend sont enregistrées dans `backend/uploads/` (ignoré par Git).

### Tests manuels (Étudiant 2)

| Test | Résultat attendu |
|---|---|
| Ouvrir l'accueil | Bannière, catégories et 6 dernières annonces |
| Toucher une catégorie | Catalogue filtré sur cette catégorie |
| Rechercher « robe » | Seules les annonces contenant « robe » (accents ignorés) |
| Rechercher « zzzz » | « Aucun résultat » + bouton « Effacer les filtres » |
| Filtres taille M + tri prix croissant | Pastille « Taille M », résultats triés, compteur d'articles |
| Prix min > prix max | Message d'erreur, bouton « Appliquer » désactivé |
| Publier sans rien remplir | Erreurs sous photos, titre, prix, catégorie, taille, couleur, état |
| Publier une annonce complète | Message « Annonce publiée », page de détails, visible dans le catalogue et « Mes annonces » |
| Modifier le prix d'une de mes annonces | Nouveau prix affiché partout |
| Supprimer une annonce | Confirmation, puis disparition de la liste |
| Ouvrir l'annonce d'un autre vendeur | Pas de boutons Modifier / Supprimer, bouton « Ajouter au panier » |
| Couper le backend (USE_MOCK = false) | Écran d'erreur avec « Réessayer » |

---

## Photos réelles avec l'API Channel3

Les 30 annonces de démonstration, la bannière et la section **« Le dressing »** de l'accueil utilisent de vraies photos de vêtements fournies par l'API [Channel3](https://docs.trychannel3.com) (recherche de produits de boutiques en ligne).

- Chaque annonce de démo a un champ `photoQuery` (ex. `"beige trench coat woman"`). Au premier lancement, l'app (ou le backend) cherche ces mots-clés sur Channel3 et enregistre les photos trouvées. Les fois suivantes, tout vient du cache : aucun nouvel appel.
- Sans clé, sans réseau ou si la clé est refusée, rien ne casse : les illustrations restent affichées.
- Le premier chargement de l'accueil peut prendre quelques secondes (« Préparation du dressing… »).

### Où mettre la clé
| Mode | Fichier | Variable |
|---|---|---|
| App en mode démo (`USE_MOCK = true`) | `frontend/.env` | `EXPO_PUBLIC_CHANNEL3_API_KEY=...` |
| Backend (`USE_MOCK = false`) | `backend/.env` | `CHANNEL3_API_KEY=...` |

Les fichiers `.env` sont **ignorés par Git** (seuls les `.env.example` sont envoyés sur GitHub). Après avoir modifié `frontend/.env`, relancez avec `npx expo start -c`.

> Note sécurité : en mode démo, la clé est intégrée à l'application. Pour une vraie mise en production, il faudrait passer uniquement par le backend (mode `USE_MOCK = false`).

Pour **re-télécharger les photos** (par ex. après avoir changé les mots-clés) : en mode démo, désinstallez/réinstallez Expo Go ou videz les données de l'app ; côté backend, supprimez `backend/db.json` et relancez.

Fichiers concernés : `frontend/src/services/photoService.js`, `frontend/src/data/seedProducts.js`, `frontend/src/components/products/DressingRow.js`, `backend/channel3.js`, `backend/data/seedProducts.json`.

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

## Tests manuels effectués (Étudiant 1)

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
