import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { query } from '../../config/db.js';
import { config } from '../../config/env.js';
import { AppError } from '../../utils/AppError.js';

/**
 * Registers a new user and creates an initial cloud account.
 */
export async function register(req, res, next) {
  try {
    const { email, password, displayName } = req.body || {};
    if (!email || !password) {
      throw new AppError('Email and password are required', 400, 'VALIDATION_ERROR');
    }

    const trimmedEmail = email.trim().toLowerCase();
    const existing = await query('SELECT id FROM users WHERE email = $1', [trimmedEmail]);
    if (existing.rowCount > 0) {
      throw new AppError('An account with this email address already exists.', 409, 'USER_EXISTS');
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const userRes = await query(
      `INSERT INTO users (email, password_hash, display_name, role)
       VALUES ($1, $2, $3, 'viewer')
       RETURNING id, email, display_name, role`,
      [trimmedEmail, passwordHash, displayName?.trim() || trimmedEmail.split('@')[0]]
    );
    const user = userRes.rows[0];

    // Create a default primary cloud account
    const accountRes = await query(
      `INSERT INTO cloud_accounts (user_id, account_id, account_name, provider, is_demo, connection_status)
       VALUES ($1, $2, 'Primary AWS Account', 'aws', FALSE, 'connected')
       RETURNING id, account_id, account_name, provider, is_demo`,
      [user.id, `acc_${Date.now().toString().slice(-12)}`]
    );

    const token = jwt.sign(
      { sub: user.id, email: user.email, role: user.role },
      config.jwtSecret,
      { expiresIn: config.jwtExpiresIn }
    );

    res.status(201).json({
      message: 'Account created successfully',
      token,
      user: {
        id: user.id,
        email: user.email,
        displayName: user.display_name,
        role: user.role
      },
      cloudAccounts: accountRes.rows
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Logs in a user, verifies password with bcrypt, and issues a JWT.
 */
export async function login(req, res, next) {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      throw new AppError('Email and password are required', 400, 'VALIDATION_ERROR');
    }

    const trimmedEmail = email.trim().toLowerCase();
    const userRes = await query(
      'SELECT id, email, password_hash, display_name, role FROM users WHERE email = $1',
      [trimmedEmail]
    );

    if (userRes.rowCount === 0) {
      throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
    }

    const user = userRes.rows[0];
    const passwordValid = await bcrypt.compare(password, user.password_hash);
    if (!passwordValid) {
      throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
    }

    const token = jwt.sign(
      { sub: user.id, email: user.email, role: user.role },
      config.jwtSecret,
      { expiresIn: config.jwtExpiresIn }
    );

    const accountsRes = await query(
      `SELECT id, account_id, account_name, provider, is_demo, connection_status
       FROM cloud_accounts
       WHERE user_id = $1
       ORDER BY created_at ASC`,
      [user.id]
    );

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        email: user.email,
        displayName: user.display_name,
        role: user.role
      },
      cloudAccounts: accountsRes.rows
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Returns the currently authenticated user's profile and accounts.
 */
export async function getMe(req, res, next) {
  try {
    const userRes = await query(
      'SELECT id, email, display_name, role, created_at FROM users WHERE id = $1',
      [req.user.id]
    );

    if (userRes.rowCount === 0) {
      throw new AppError('User not found', 404, 'NOT_FOUND');
    }

    const user = userRes.rows[0];
    const accountsRes = await query(
      `SELECT id, account_id, account_name, provider, is_demo, connection_status
       FROM cloud_accounts
       WHERE user_id = $1
       ORDER BY created_at ASC`,
      [user.id]
    );

    res.json({
      user: {
        id: user.id,
        email: user.email,
        displayName: user.display_name,
        role: user.role,
        createdAt: user.created_at
      },
      cloudAccounts: accountsRes.rows
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Logout placeholder.
 */
export async function logout(req, res) {
  res.json({ message: 'Logged out successfully' });
}
