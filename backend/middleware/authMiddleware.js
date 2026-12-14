import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

/**
 * Authentication middleware that verifies JWT Bearer token and attaches req.user.
 *
 * Exposes consistent identity structure:
 * req.user = {
 *   id: decoded.sub,
 *   email: decoded.email,
 *   role: decoded.role
 * };
 */
export function authenticateToken(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AppError('Authentication required. Missing or malformed Bearer token.', 401, 'UNAUTHORIZED'));
  }

  const token = authHeader.split(' ')[1];
  if (!token) {
    return next(new AppError('Authentication required. Token missing.', 401, 'UNAUTHORIZED'));
  }

  try {
    const decoded = jwt.verify(token, config.jwtSecret);
    if (!decoded.sub) {
      return next(new AppError('Invalid token payload: missing sub claim.', 401, 'INVALID_TOKEN'));
    }

    req.user = {
      id: decoded.sub,
      email: decoded.email,
      role: decoded.role || 'viewer'
    };

    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return next(new AppError('Authentication token has expired. Please log in again.', 401, 'TOKEN_EXPIRED'));
    }
    return next(new AppError('Invalid or corrupted authentication token.', 401, 'INVALID_TOKEN'));
  }
}

/**
 * Optional authentication middleware:
 * - If Authorization: Bearer <token> is provided, verifies it and sets req.user.
 * - If no Authorization header is provided, leaves req.user undefined (controllers fall back to demo user).
 * - If a malformed/expired token is provided, rejects with 401.
 */
export function optionalAuthenticateToken(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return next();
  }
  return authenticateToken(req, res, next);
}
