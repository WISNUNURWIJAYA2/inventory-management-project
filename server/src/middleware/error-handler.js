import { AppError } from '../utils/errors.js';

/**
 * Centralized error handling middleware
 */
export function errorHandler(err, req, res, next) {
  // Operational errors created deliberately by the app
  if (err instanceof AppError) {
    const response = {
      success: false,
      message: err.message,
      code: err.code
    };
    if (err.details) {
      response.details = err.details;
    }
    return res.status(err.statusCode).json(response);
  }

  // PostgreSQL Unique Violation (23505)
  if (err.code === '23505') {
    return res.status(409).json({
      success: false,
      message: 'A product with this SKU already exists',
      code: 'DUPLICATE_SKU'
    });
  }

  // PostgreSQL Invalid Input Syntax for type integer/uuid/etc (22P02)
  if (err.code === '22P02') {
    return res.status(400).json({
      success: false,
      message: 'Invalid input syntax for parameter or ID',
      code: 'INVALID_INPUT_SYNTAX'
    });
  }

  // PostgreSQL Check Constraint Violation (23514)
  if (err.code === '23514') {
    return res.status(400).json({
      success: false,
      message: 'Data constraint violation (e.g. stock or price cannot be negative)',
      code: 'CONSTRAINT_VIOLATION'
    });
  }

  // Database connection errors (ECONNREFUSED, ETIMEDOUT, etc.)
  if (
    err.isDatabaseConnectionError ||
    err.code === 'ECONNREFUSED' ||
    err.code === 'ETIMEDOUT' ||
    err.code === '28P01' || // invalid password
    err.code === '3D000'    // database does not exist
  ) {
    console.error('[Database Error]:', err.message);
    return res.status(503).json({
      success: false,
      message: 'Database service is currently unavailable. Please check database connection.',
      code: 'DATABASE_UNAVAILABLE'
    });
  }

  // Unhandled internal server errors
  console.error('[Unhandled Internal Error]:', err);

  return res.status(500).json({
    success: false,
    message: 'Internal server error',
    code: 'INTERNAL_SERVER_ERROR'
  });
}
