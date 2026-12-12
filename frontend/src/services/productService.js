// Service catalogue / annonces (Étudiant 2).
// Contrat des endpoints REST :
//
//   GET    /api/categories                                   -> [{ id, label }]
//   GET    /api/showcase                                     -> { banner, categories: { robes: url, ... } }
//   GET    /api/products?search=&category=&sizes=M,L&colors=noir&minPrice=&maxPrice=&sort=recent|price-asc|price-desc
//                                                            -> [product]
//   GET    /api/products/:id                                 -> product
//   GET    /api/users/me/products        (Bearer)            -> [product]   (mes annonces)
//   POST   /api/products                 (Bearer) body       -> product     (201)
//   PUT    /api/products/:id             (Bearer, vendeur)   -> product
//   DELETE /api/products/:id             (Bearer, vendeur)   -> { message }
//   POST   /api/uploads                  (Bearer) { base64, mimeType } -> { url }
//
//   product = { id, title, description, price, category, size, color, condition,
//               images: [url], sellerId, sellerName, createdAt, updatedAt }
import { apiRequest } from './api';
import { mockProductsApi } from './mockProducts';
import { USE_MOCK, API_URL } from './config';
import { getSession } from '../utils/storage';

const token = async () => (await getSession())?.token;

function toQuery(filters = {}) {
  const params = [];
  const add = (k, v) => {
    if (v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && !v.length)) {
      params.push(`${k}=${encodeURIComponent(Array.isArray(v) ? v.join(',') : v)}`);
    }
  };
  add('search', filters.search?.trim());
  add('category', filters.category);
  add('sizes', filters.sizes);
  add('colors', filters.colors);
  add('minPrice', filters.minPrice);
  add('maxPrice', filters.maxPrice);
  add('sort', filters.sort);
  return params.length ? `?${params.join('&')}` : '';
}

// Les URL renvoyées par le backend sont relatives (/uploads/...) : on les rend absolues.
const SERVER_ROOT = API_URL.replace(/\/api\/?$/, '');
export const resolveImageUrl = (url) => (url && url.startsWith('/uploads/') ? `${SERVER_ROOT}${url}` : url);

// Envoie au backend les photos locales (choisies dans la galerie) et renvoie la liste d'URL finales.
// photos = [{ uri, base64?, mimeType? }] ou URL déjà en ligne.
async function uploadPhotos(photos) {
  if (USE_MOCK) return photos.map((p) => (typeof p === 'string' ? p : p.uri));
  const urls = [];
  for (const p of photos) {
    if (typeof p === 'string') urls.push(p);
    else if (p.base64) {
      const { url } = await apiRequest('/uploads', {
        method: 'POST',
        body: { base64: p.base64, mimeType: p.mimeType || 'image/jpeg' },
      });
      urls.push(url);
    } else urls.push(p.uri);
  }
  return urls;
}

export const productService = {
  getShowcase: () => (USE_MOCK ? mockProductsApi.getShowcase() : apiRequest('/showcase', { auth: false })),

  getCategories: () => (USE_MOCK ? mockProductsApi.getCategories() : apiRequest('/categories', { auth: false })),

  list: (filters) => (USE_MOCK ? mockProductsApi.list(filters) : apiRequest(`/products${toQuery(filters)}`)),

  getById: (id) => (USE_MOCK ? mockProductsApi.getById(id) : apiRequest(`/products/${id}`)),

  listMine: async () => (USE_MOCK ? mockProductsApi.listMine(await token()) : apiRequest('/users/me/products')),

  async create({ photos, ...data }) {
    const body = { ...data, price: Number(String(data.price).replace(',', '.')), images: await uploadPhotos(photos) };
    return USE_MOCK ? mockProductsApi.create(await token(), body) : apiRequest('/products', { method: 'POST', body });
  },

  async update(id, { photos, ...data }) {
    const body = { ...data, price: Number(String(data.price).replace(',', '.')), images: await uploadPhotos(photos) };
    return USE_MOCK
      ? mockProductsApi.update(await token(), id, body)
      : apiRequest(`/products/${id}`, { method: 'PUT', body });
  },

  remove: async (id) =>
    USE_MOCK ? mockProductsApi.remove(await token(), id) : apiRequest(`/products/${id}`, { method: 'DELETE' }),
};
