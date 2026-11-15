import { AppError } from '../errors/AppError.js';

/**
 * Validates request dates ensuring ISO format and from <= to.
 */
export function validateDateRange(from, to) {
  if (from && isNaN(Date.parse(from))) {
    throw new AppError('Invalid from date format. Expected YYYY-MM-DD.', 400, 'VALIDATION_ERROR');
  }
  if (to && isNaN(Date.parse(to))) {
    throw new AppError('Invalid to date format. Expected YYYY-MM-DD.', 400, 'VALIDATION_ERROR');
  }
  if (from && to && new Date(from) > new Date(to)) {
    throw new AppError('The "from" date cannot be after the "to" date.', 400, 'VALIDATION_ERROR');
  }
}

/**
 * Validates and parses pagination query parameters.
 */
export function parsePagination(query, defaultLimit = 20, maxLimit = 100) {
  let page = parseInt(query.page, 10);
  let limit = parseInt(query.limit, 10);

  if (isNaN(page) || page < 1) page = 1;
  if (isNaN(limit) || limit < 1) limit = defaultLimit;
  if (limit > maxLimit) limit = maxLimit;

  return { page, limit, offset: (page - 1) * limit };
}
