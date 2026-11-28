import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { sendError } from '../utils/response.js';
import { logger } from '../utils/logger.js';

export function errorHandler(
  err: any,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  logger.error('Unhandled Application Error', {
    name: err.name,
    message: err.message,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
  });

  // Handle Zod Validation Error
  if (err instanceof ZodError) {
    sendError(res, 'VALIDATION_ERROR', 'Input validation failed', 422, err.format());
    return;
  }

  // Handle Mongoose duplicate key error (code 11000)
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    sendError(res, 'DUPLICATE_RESOURCE', `Resource with this ${field} already exists`, 409);
    return;
  }

  // Handle Mongoose CastError (invalid ObjectId)
  if (err.name === 'CastError') {
    sendError(res, 'INVALID_ID_FORMAT', `Invalid format for parameter: ${err.path}`, 400);
    return;
  }

  // Handle JSON Web Token errors
  if (err.name === 'JsonWebTokenError') {
    sendError(res, 'INVALID_TOKEN', 'Supplied authentication token is invalid', 401);
    return;
  }
  if (err.name === 'TokenExpiredError') {
    sendError(res, 'TOKEN_EXPIRED', 'Authentication token has expired', 401);
    return;
  }

  // Default Internal Server Error
  sendError(
    res,
    'INTERNAL_SERVER_ERROR',
    process.env.NODE_ENV === 'production'
      ? 'An unexpected error occurred. Please try again later.'
      : err.message || 'Internal Server Error',
    500
  );
}
