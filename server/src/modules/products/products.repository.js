import { query } from '../../config/database.js';

export class ProductsRepository {
  /**
   * Find products with search, filtering, sorting allowlist, and pagination
   */
  async findAll({ search, category, status, sortBy = 'created_at', sortOrder = 'DESC', limit = 10, offset = 0 }) {
    const conditions = ['is_active = TRUE'];
    const values = [];

    if (search && search.trim()) {
      values.push(`%${search.trim()}%`);
      conditions.push(`(name ILIKE $${values.length} OR sku ILIKE $${values.length} OR description ILIKE $${values.length})`);
    }

    if (category && category !== 'all') {
      values.push(category.trim());
      conditions.push(`category = $${values.length}`);
    }

    if (status) {
      if (status === 'in_stock' || status === 'instock') {
        conditions.push('stock > low_stock_threshold');
      } else if (status === 'low_stock' || status === 'lowstock') {
        conditions.push('stock <= low_stock_threshold AND stock > 0');
      } else if (status === 'out_of_stock' || status === 'depleted') {
        conditions.push('stock = 0');
      }
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    // Total count query
    const countSql = `SELECT COUNT(*) as total FROM products ${whereClause};`;
    const countResult = await query(countSql, values);
    const total = parseInt(countResult.rows[0]?.total || 0, 10);

    // Sorting allowlist to strictly prevent SQL injection
    const allowedSortFields = {
      id: 'id',
      name: 'name',
      sku: 'sku',
      price: 'price',
      stock: 'stock',
      category: 'category',
      created_at: 'created_at',
      updated_at: 'updated_at'
    };

    const sortColumn = allowedSortFields[sortBy] || 'created_at';
    const sortDirection = String(sortOrder).toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

    // Pagination limit & offset
    const dataValues = [...values];
    dataValues.push(limit);
    const limitPlaceholder = `$${dataValues.length}`;
    dataValues.push(offset);
    const offsetPlaceholder = `$${dataValues.length}`;

    const dataSql = `
      SELECT id, sku, name, description, category, price, stock, low_stock_threshold, unit, is_active, created_at, updated_at
      FROM products
      ${whereClause}
      ORDER BY ${sortColumn} ${sortDirection}
      LIMIT ${limitPlaceholder} OFFSET ${offsetPlaceholder};
    `;

    const dataResult = await query(dataSql, dataValues);
    return {
      products: dataResult.rows,
      total
    };
  }

  /**
   * Find product by ID
   */
  async findById(id) {
    const sql = `
      SELECT id, sku, name, description, category, price, stock, low_stock_threshold, unit, is_active, created_at, updated_at
      FROM products
      WHERE id = $1 AND is_active = TRUE;
    `;
    const result = await query(sql, [id]);
    return result.rows[0] || null;
  }

  /**
   * Find product by SKU
   */
  async findBySku(sku) {
    const sql = `
      SELECT id, sku, name, description, category, price, stock, low_stock_threshold, unit, is_active, created_at, updated_at
      FROM products
      WHERE UPPER(sku) = UPPER($1) AND is_active = TRUE;
    `;
    const result = await query(sql, [sku]);
    return result.rows[0] || null;
  }

  /**
   * Create new product
   */
  async create(data) {
    const sql = `
      INSERT INTO products (sku, name, description, category, price, stock, low_stock_threshold, unit, is_active, created_at, updated_at)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, TRUE, NOW(), NOW())
      RETURNING id, sku, name, description, category, price, stock, low_stock_threshold, unit, is_active, created_at, updated_at;
    `;
    const values = [
      data.sku,
      data.name,
      data.description,
      data.category,
      data.price,
      data.stock,
      data.low_stock_threshold,
      data.unit
    ];
    const result = await query(sql, values);
    return result.rows[0];
  }

  /**
   * Update product by ID
   */
  async update(id, updateData) {
    const setClauses = [];
    const values = [];

    const allowedFields = [
      'name',
      'sku',
      'description',
      'category',
      'price',
      'stock',
      'low_stock_threshold',
      'unit'
    ];

    for (const field of allowedFields) {
      if (updateData[field] !== undefined) {
        values.push(updateData[field]);
        setClauses.push(`${field} = $${values.length}`);
      }
    }

    if (setClauses.length === 0) {
      return this.findById(id);
    }

    setClauses.push('updated_at = NOW()');
    values.push(id);
    const idPlaceholder = `$${values.length}`;

    const sql = `
      UPDATE products
      SET ${setClauses.join(', ')}
      WHERE id = ${idPlaceholder} AND is_active = TRUE
      RETURNING id, sku, name, description, category, price, stock, low_stock_threshold, unit, is_active, created_at, updated_at;
    `;

    const result = await query(sql, values);
    return result.rows[0] || null;
  }

  /**
   * Delete product by ID
   */
  async delete(id) {
    const sql = `
      DELETE FROM products
      WHERE id = $1
      RETURNING id, sku, name;
    `;
    const result = await query(sql, [id]);
    return result.rows[0] || null;
  }
}

export const productsRepository = new ProductsRepository();
