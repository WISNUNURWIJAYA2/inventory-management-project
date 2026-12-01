import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app.js';
import { initPool, closePool, setPool, getPool } from '../src/config/database.js';

describe('Products API & Database Integration Tests', () => {
  before(async () => {
    process.env.USE_MEMORY_DB = 'true';
    await initPool();
  });

  after(async () => {
    await closePool();
  });

  // 1. GET /api/health
  describe('GET /api/health', () => {
    it('should return 200 and healthy status with database connected', async () => {
      const res = await request(app).get('/api/health');
      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.equal(res.body.data.status, 'healthy');
      assert.equal(res.body.data.database, 'connected');
    });
  });

  // 2. GET /api/products (List, Pagination, Search, Filter)
  describe('GET /api/products', () => {
    it('should return paginated list of products with metadata', async () => {
      const res = await request(app).get('/api/products?page=1&limit=5');
      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.ok(Array.isArray(res.body.data));
      assert.equal(res.body.data.length, 5);
      assert.ok(res.body.pagination);
      assert.equal(res.body.pagination.currentPage, 1);
      assert.equal(res.body.pagination.limit, 5);
      assert.ok(res.body.pagination.totalItems >= 8);
      assert.ok(res.body.pagination.totalPages >= 2);
    });

    it('should filter products by search keyword (name or SKU)', async () => {
      const res = await request(app).get('/api/products?search=Bearing');
      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.ok(res.body.data.length >= 1);
      assert.ok(res.body.data.some((p) => p.sku === 'BRG-608-RS'));
    });

    it('should filter products by category', async () => {
      const res = await request(app).get('/api/products?category=Electronics');
      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.ok(res.body.data.every((p) => p.category === 'Electronics'));
    });

    it('should filter products by status (out_of_stock)', async () => {
      const res = await request(app).get('/api/products?status=out_of_stock');
      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.ok(res.body.data.every((p) => p.stock === 0));
    });
  });

  // 3. GET /api/products/:id
  describe('GET /api/products/:id', () => {
    it('should return product details for a valid ID', async () => {
      const res = await request(app).get('/api/products/1');
      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.equal(res.body.data.id, 1);
      assert.ok(res.body.data.sku);
      assert.ok(res.body.data.name);
    });

    it('should return 404 when product ID is not found', async () => {
      const res = await request(app).get('/api/products/99999');
      assert.equal(res.status, 404);
      assert.equal(res.body.success, false);
      assert.equal(res.body.code, 'PRODUCT_NOT_FOUND');
    });

    it('should return 400 when product ID is invalid format', async () => {
      const res = await request(app).get('/api/products/invalid-id');
      assert.equal(res.status, 400);
      assert.equal(res.body.success, false);
      assert.equal(res.body.code, 'INVALID_ID');
    });
  });

  // 4. POST /api/products (Create & Validation)
  describe('POST /api/products', () => {
    it('should create a new product successfully with valid data', async () => {
      const newProduct = {
        name: 'Linear Shaft 12mm x 500mm',
        sku: 'LNR-SFT-1250-NEW',
        description: 'Hardened chrome plated steel rod',
        category: 'Mechanical',
        price: 34.50,
        stock: 55,
        low_stock_threshold: 15,
        unit: 'pcs'
      };

      const res = await request(app)
        .post('/api/products')
        .send(newProduct);

      assert.equal(res.status, 201);
      assert.equal(res.body.success, true);
      assert.equal(res.body.data.sku, 'LNR-SFT-1250-NEW');
      assert.equal(res.body.data.name, 'Linear Shaft 12mm x 500mm');
      assert.equal(res.body.data.stock, 55);
      assert.ok(res.body.data.id);
    });

    it('should reject creation when SKU is duplicated (409 Conflict)', async () => {
      const duplicateProduct = {
        name: 'Another Bearing',
        sku: 'BRG-608-RS', // already exists in seeds
        category: 'Mechanical',
        price: 20,
        stock: 10,
        low_stock_threshold: 5
      };

      const res = await request(app)
        .post('/api/products')
        .send(duplicateProduct);

      assert.equal(res.status, 409);
      assert.equal(res.body.success, false);
      assert.equal(res.body.code, 'DUPLICATE_SKU');
    });

    it('should reject creation when required fields are missing (400 Bad Request)', async () => {
      const invalidProduct = {
        description: 'Missing name and SKU'
      };

      const res = await request(app)
        .post('/api/products')
        .send(invalidProduct);

      assert.equal(res.status, 400);
      assert.equal(res.body.success, false);
      assert.equal(res.body.code, 'VALIDATION_ERROR');
      assert.ok(Array.isArray(res.body.details));
    });

    it('should reject creation when stock is negative (400 Bad Request)', async () => {
      const negativeStockProduct = {
        name: 'Faulty Stock Item',
        sku: 'FLT-STK-001',
        stock: -5,
        price: 10
      };

      const res = await request(app)
        .post('/api/products')
        .send(negativeStockProduct);

      assert.equal(res.status, 400);
      assert.equal(res.body.success, false);
      assert.equal(res.body.code, 'VALIDATION_ERROR');
    });
  });

  // 5. PUT /api/products/:id (Update)
  describe('PUT /api/products/:id', () => {
    it('should update an existing product successfully', async () => {
      const updateData = {
        name: 'Precision Ball Bearing 608RS (Upgraded)',
        price: 18.50,
        stock: 12
      };

      const res = await request(app)
        .put('/api/products/1')
        .send(updateData);

      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.equal(res.body.data.name, 'Precision Ball Bearing 608RS (Upgraded)');
      assert.equal(res.body.data.stock, 12);
    });

    it('should return 404 when updating non-existent product ID', async () => {
      const res = await request(app)
        .put('/api/products/99999')
        .send({ name: 'Does Not Exist' });

      assert.equal(res.status, 404);
      assert.equal(res.body.success, false);
      assert.equal(res.body.code, 'PRODUCT_NOT_FOUND');
    });

    it('should return 409 if updating SKU to one that is already taken by another product', async () => {
      // Trying to change product 1 SKU to MTR-NEM-1748 (which belongs to product 2)
      const res = await request(app)
        .put('/api/products/1')
        .send({ sku: 'MTR-NEM-1748' });

      assert.equal(res.status, 409);
      assert.equal(res.body.success, false);
      assert.equal(res.body.code, 'DUPLICATE_SKU');
    });
  });

  // 6. DELETE /api/products/:id
  describe('DELETE /api/products/:id', () => {
    it('should return 404 when deleting non-existent product ID', async () => {
      const res = await request(app).delete('/api/products/99999');
      assert.equal(res.status, 404);
      assert.equal(res.body.success, false);
      assert.equal(res.body.code, 'PRODUCT_NOT_FOUND');
    });

    it('should delete an existing product successfully', async () => {
      // Create a temporary product to delete
      const temp = await request(app)
        .post('/api/products')
        .send({
          name: 'Temporary Product For Deletion',
          sku: 'TMP-DEL-001',
          stock: 1,
          price: 5
        });

      const tempId = temp.body.data.id;

      const deleteRes = await request(app).delete(`/api/products/${tempId}`);
      assert.equal(deleteRes.status, 200);
      assert.equal(deleteRes.body.success, true);
      assert.equal(deleteRes.body.data.id, tempId);

      // Verify it is gone
      const checkRes = await request(app).get(`/api/products/${tempId}`);
      assert.equal(checkRes.status, 404);
    });
  });

  // 7. Database failure / offline simulation
  describe('Database Offline / Unavailable Handling', () => {
    it('should return 503 DATABASE_UNAVAILABLE when database pool fails to execute query', async () => {
      const originalPool = await getPool();

      // Mock a disconnected/failing pool
      const brokenPool = {
        query: async () => {
          const err = new Error('connect ECONNREFUSED 127.0.0.1:5432');
          err.code = 'ECONNREFUSED';
          err.isDatabaseConnectionError = true;
          throw err;
        }
      };

      setPool(brokenPool);

      try {
        const res = await request(app).get('/api/products');
        assert.equal(res.status, 503);
        assert.equal(res.body.success, false);
        assert.equal(res.body.code, 'DATABASE_UNAVAILABLE');
        assert.ok(!res.body.stack); // Ensure stack trace is NOT sent to client
      } finally {
        // Restore original working pool
        setPool(originalPool);
      }
    });
  });
});
