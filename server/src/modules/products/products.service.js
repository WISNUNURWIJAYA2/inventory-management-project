import { productsRepository } from './products.repository.js';
import {
  validateProductId,
  validateProductCreate,
  validateProductUpdate
} from './products.schema.js';
import { NotFoundError, ConflictError } from '../../utils/errors.js';

export class ProductsService {
  constructor(repository = productsRepository) {
    this.repository = repository;
  }

  /**
   * Get products with pagination, search, and filters
   */
  async getAllProducts(query) {
    const page = Math.max(1, parseInt(query.page, 10) || 1);
    const requestedLimit = parseInt(query.limit, 10) || 10;
    const limit = Math.min(100, Math.max(1, requestedLimit));
    const offset = (page - 1) * limit;

    const { products, total } = await this.repository.findAll({
      search: query.search,
      category: query.category,
      status: query.status,
      sortBy: query.sortBy,
      sortOrder: query.sortOrder,
      limit,
      offset
    });

    const totalPages = Math.ceil(total / limit) || 1;

    return {
      products,
      pagination: {
        totalItems: total,
        totalPages,
        currentPage: page,
        limit
      }
    };
  }

  /**
   * Get single product by ID
   */
  async getProductById(idParam) {
    const id = validateProductId(idParam);
    const product = await this.repository.findById(id);

    if (!product) {
      throw new NotFoundError(`Product with ID ${id} not found`, 'PRODUCT_NOT_FOUND');
    }

    return product;
  }

  /**
   * Create a new product
   */
  async createProduct(body) {
    const validatedData = validateProductCreate(body);

    // Check SKU uniqueness
    const existingProduct = await this.repository.findBySku(validatedData.sku);
    if (existingProduct) {
      throw new ConflictError(
        `Product with SKU '${validatedData.sku}' already exists`,
        'DUPLICATE_SKU'
      );
    }

    return await this.repository.create(validatedData);
  }

  /**
   * Update product by ID
   */
  async updateProduct(idParam, body) {
    const id = validateProductId(idParam);

    // Ensure product exists
    const currentProduct = await this.repository.findById(id);
    if (!currentProduct) {
      throw new NotFoundError(`Product with ID ${id} not found`, 'PRODUCT_NOT_FOUND');
    }

    const validatedData = validateProductUpdate(body);

    // If SKU is changed, ensure the new SKU is not already in use by another product
    if (validatedData.sku && validatedData.sku !== currentProduct.sku) {
      const existingSku = await this.repository.findBySku(validatedData.sku);
      if (existingSku && existingSku.id !== id) {
        throw new ConflictError(
          `Product with SKU '${validatedData.sku}' already exists`,
          'DUPLICATE_SKU'
        );
      }
    }

    return await this.repository.update(id, validatedData);
  }

  /**
   * Delete product by ID
   */
  async deleteProduct(idParam) {
    const id = validateProductId(idParam);

    const product = await this.repository.findById(id);
    if (!product) {
      throw new NotFoundError(`Product with ID ${id} not found`, 'PRODUCT_NOT_FOUND');
    }

    await this.repository.delete(id);

    return {
      id,
      sku: product.sku,
      name: product.name
    };
  }
}

export const productsService = new ProductsService();
