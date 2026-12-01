import { productsService } from './products.service.js';

export class ProductsController {
  constructor(service = productsService) {
    this.service = service;
  }

  getProducts = async (req, res, next) => {
    try {
      const result = await this.service.getAllProducts(req.query);
      return res.status(200).json({
        success: true,
        data: result.products,
        pagination: result.pagination
      });
    } catch (error) {
      next(error);
    }
  };

  getProductById = async (req, res, next) => {
    try {
      const product = await this.service.getProductById(req.params.id);
      return res.status(200).json({
        success: true,
        data: product
      });
    } catch (error) {
      next(error);
    }
  };

  createProduct = async (req, res, next) => {
    try {
      const product = await this.service.createProduct(req.body);
      return res.status(201).json({
        success: true,
        message: 'Product created successfully',
        data: product
      });
    } catch (error) {
      next(error);
    }
  };

  updateProduct = async (req, res, next) => {
    try {
      const product = await this.service.updateProduct(req.params.id, req.body);
      return res.status(200).json({
        success: true,
        message: 'Product updated successfully',
        data: product
      });
    } catch (error) {
      next(error);
    }
  };

  deleteProduct = async (req, res, next) => {
    try {
      const result = await this.service.deleteProduct(req.params.id);
      return res.status(200).json({
        success: true,
        message: 'Product deleted successfully',
        data: result
      });
    } catch (error) {
      next(error);
    }
  };
}

export const productsController = new ProductsController();
