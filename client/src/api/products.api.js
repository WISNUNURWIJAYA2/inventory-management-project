const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Helper format timestamp ISO dari PostgreSQL menjadi teks ringkas untuk kolom "Updated"
function formatRelativeTime(isoString) {
  if (!isoString) return 'Just now';
  const date = new Date(isoString);
  const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000);

  if (diffSeconds < 60) return 'Just now';
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes} mins ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours} hours ago`;

  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

// Helper menghitung status badge UI dari stock & low_stock_threshold
function deriveStockStatus(stock, minStock) {
  const current = Number(stock ?? 0);
  const threshold = Number(minStock ?? 0);

  if (current === 0) return 'Out of Stock';
  if (current <= Math.ceil(threshold * 0.25)) return 'Critical Low';
  if (current <= threshold) return 'Low Stock';
  return 'In Stock';
}

// Mapper: PostgreSQL API Response -> Format UI ProductsTable & ProductFormModal
export function mapProductFromApi(item) {
  return {
    id: item.id,
    name: item.name,
    spec: item.description || '',
    sku: item.sku,
    category: item.category || 'Uncategorized',
    price: Number(item.price ?? 0),
    stock: Number(item.stock ?? 0),
    minStock: Number(item.low_stock_threshold ?? 0),
    unit: item.unit || 'pcs',
    updated: formatRelativeTime(item.updated_at),
    status: deriveStockStatus(item.stock, item.low_stock_threshold),
    zone: item.zone || '',
    aisle: item.aisle || '',
    shelf: item.shelf || '',
  };
}

// Mapper: Form Input UI -> Payload Backend Express (products.schema.js)
export function mapProductToApi(formData) {
  return {
    sku: formData.sku.trim().toUpperCase(),
    name: formData.name.trim(),
    description: formData.spec?.trim() || null,
    category: formData.category,
    price: Number(formData.price ?? 0),
    stock: Number(formData.stock ?? 0),
    low_stock_threshold: Number(formData.minStock ?? 0),
    unit: formData.unit,
  };
}

// Konversi filter status UI ke query parameter backend
function mapStatusFilterToQuery(uiStatus) {
  switch (uiStatus) {
    case 'depleted':
      return 'out_of_stock';
    case 'lowstock':
    case 'critical':
      return 'low_stock';
    case 'instock':
      return 'in_stock';
    default:
      return '';
  }
}

async function handleResponse(response) {
  const payload = await response.json();
  if (!response.ok || payload.success === false) {
    const error = new Error(payload.message || 'API request failed');
    error.code = payload.code;
    error.status = response.status;
    throw error;
  }
  return payload;
}

export async function getProducts({
  page = 1,
  limit = 10,
  search = '',
  category = 'all',
  status = 'all',
} = {}) {
  const params = new URLSearchParams();
  params.set('page', String(page));
  params.set('limit', String(limit));

  if (search.trim()) params.set('search', search.trim());
  if (category && category !== 'all') params.set('category', category);

  const mappedStatus = mapStatusFilterToQuery(status);
  if (mappedStatus) params.set('status', mappedStatus);

  const response = await fetch(`${API_BASE_URL}/products?${params.toString()}`);
  const payload = await handleResponse(response);

  return {
    items: (payload.data || []).map(mapProductFromApi),
    pagination: payload.pagination || {
      totalItems: payload.data?.length || 0,
      totalPages: 1,
      currentPage: page,
      limit,
    },
  };
}

export async function createProduct(formData) {
  const response = await fetch(`${API_BASE_URL}/products`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(mapProductToApi(formData)),
  });
  const payload = await handleResponse(response);
  return mapProductFromApi(payload.data);
}

export async function updateProduct(id, formData) {
  const response = await fetch(`${API_BASE_URL}/products/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(mapProductToApi(formData)),
  });
  const payload = await handleResponse(response);
  return mapProductFromApi(payload.data);
}

export async function deleteProduct(id) {
  const response = await fetch(`${API_BASE_URL}/products/${id}`, {
    method: 'DELETE',
  });
  return handleResponse(response);
}