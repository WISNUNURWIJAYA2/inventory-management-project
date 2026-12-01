import { ValidationError } from '../../utils/errors.js';

export function validateProductId(id) {
  const parsed = parseInt(id, 10);
  if (isNaN(parsed) || parsed <= 0 || String(parsed) !== String(id)) {
    throw new ValidationError('Product ID must be a positive integer', null, 'INVALID_ID');
  }
  return parsed;
}

export function validateProductCreate(body) {
  const errors = [];

  if (!body || typeof body !== 'object') {
    throw new ValidationError('Request body must be an object');
  }

  const {
    name,
    sku,
    description,
    category,
    price,
    stock,
    low_stock_threshold,
    unit
  } = body;

  // Validate Name
  if (!name || typeof name !== 'string' || !name.trim()) {
    errors.push('Product name is required and must not be empty');
  } else if (name.trim().length > 255) {
    errors.push('Product name must not exceed 255 characters');
  }

  // Validate SKU
  if (!sku || typeof sku !== 'string' || !sku.trim()) {
    errors.push('Product SKU is required and must not be empty');
  } else if (sku.trim().length > 100) {
    errors.push('Product SKU must not exceed 100 characters');
  }

  // Validate Price
  let parsedPrice = 0;
  if (price !== undefined && price !== null) {
    parsedPrice = Number(price);
    if (isNaN(parsedPrice) || parsedPrice < 0) {
      errors.push('Product price must be a non-negative number');
    }
  }

  // Validate Stock
  let parsedStock = 0;
  if (stock !== undefined && stock !== null) {
    parsedStock = Number(stock);
    if (!Number.isInteger(parsedStock) || parsedStock < 0) {
      errors.push('Product stock must be an integer greater than or equal to 0');
    }
  }

  // Validate Low Stock Threshold
  let parsedThreshold = 10;
  if (low_stock_threshold !== undefined && low_stock_threshold !== null) {
    parsedThreshold = Number(low_stock_threshold);
    if (!Number.isInteger(parsedThreshold) || parsedThreshold < 0) {
      errors.push('Low stock threshold must be an integer greater than or equal to 0');
    }
  }

  // Validate Category
  if (category !== undefined && typeof category !== 'string') {
    errors.push('Category must be a string');
  }

  // Validate Unit
  if (unit !== undefined && typeof unit !== 'string') {
    errors.push('Unit must be a string');
  }

  if (errors.length > 0) {
    throw new ValidationError('Validation error', errors);
  }

  return {
    name: name.trim(),
    sku: sku.trim().toUpperCase(),
    description: description ? String(description).trim() : null,
    category: category ? String(category).trim() : 'General',
    price: parsedPrice,
    stock: parsedStock,
    low_stock_threshold: parsedThreshold,
    unit: unit ? String(unit).trim() : 'pcs'
  };
}

export function validateProductUpdate(body) {
  const errors = [];

  if (!body || typeof body !== 'object') {
    throw new ValidationError('Request body must be an object');
  }

  const {
    name,
    sku,
    description,
    category,
    price,
    stock,
    low_stock_threshold,
    unit
  } = body;

  const sanitized = {};

  if (name !== undefined) {
    if (typeof name !== 'string' || !name.trim()) {
      errors.push('Product name must not be empty');
    } else if (name.trim().length > 255) {
      errors.push('Product name must not exceed 255 characters');
    } else {
      sanitized.name = name.trim();
    }
  }

  if (sku !== undefined) {
    if (typeof sku !== 'string' || !sku.trim()) {
      errors.push('Product SKU must not be empty');
    } else if (sku.trim().length > 100) {
      errors.push('Product SKU must not exceed 100 characters');
    } else {
      sanitized.sku = sku.trim().toUpperCase();
    }
  }

  if (price !== undefined && price !== null) {
    const parsedPrice = Number(price);
    if (isNaN(parsedPrice) || parsedPrice < 0) {
      errors.push('Product price must be a non-negative number');
    } else {
      sanitized.price = parsedPrice;
    }
  }

  if (stock !== undefined && stock !== null) {
    const parsedStock = Number(stock);
    if (!Number.isInteger(parsedStock) || parsedStock < 0) {
      errors.push('Product stock must be an integer greater than or equal to 0');
    } else {
      sanitized.stock = parsedStock;
    }
  }

  if (low_stock_threshold !== undefined && low_stock_threshold !== null) {
    const parsedThreshold = Number(low_stock_threshold);
    if (!Number.isInteger(parsedThreshold) || parsedThreshold < 0) {
      errors.push('Low stock threshold must be an integer greater than or equal to 0');
    } else {
      sanitized.low_stock_threshold = parsedThreshold;
    }
  }

  if (category !== undefined) {
    if (typeof category !== 'string') {
      errors.push('Category must be a string');
    } else {
      sanitized.category = category.trim();
    }
  }

  if (unit !== undefined) {
    if (typeof unit !== 'string') {
      errors.push('Unit must be a string');
    } else {
      sanitized.unit = unit.trim();
    }
  }

  if (description !== undefined) {
    sanitized.description = description ? String(description).trim() : null;
  }

  if (errors.length > 0) {
    throw new ValidationError('Validation error', errors);
  }

  return sanitized;
}
