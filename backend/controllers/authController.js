import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import {
  findUserByEmail,
  findUserIdByEmail,
  findUserById,
  createUser,
  createDefaultCloudAccount,
  findCloudAccountsByUserId
} from '../models/userModel.js';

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
    const existingId = await findUserIdByEmail(trimmedEmail);
    if (existingId) {
      throw new AppError('An account with this email address already exists.', 409, 'USER_EXISTS');
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await createUser({
      email: trimmedEmail,
      passwordHash,
      displayName: displayName?.trim() || trimmedEmail.split('@')[0],
      role: 'viewer'
    });

    const cloudAccounts = await createDefaultCloudAccount(
      user.id,
      `acc_${Date.now().toString().slice(-12)}`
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
      cloudAccounts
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
    const user = await findUserByEmail(trimmedEmail);

    if (!user) {
      throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
    }

    const passwordValid = await bcrypt.compare(password, user.password_hash);
    if (!passwordValid) {
      throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
    }

    const token = jwt.sign(
      { sub: user.id, email: user.email, role: user.role },
      config.jwtSecret,
      { expiresIn: config.jwtExpiresIn }
    );

    const cloudAccounts = await findCloudAccountsByUserId(user.id);

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        email: user.email,
        displayName: user.display_name,
        role: user.role
      },
      cloudAccounts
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
    const user = await findUserById(req.user.id);

    if (!user) {
      throw new AppError('User not found', 404, 'NOT_FOUND');
    }

    const cloudAccounts = await findCloudAccountsByUserId(user.id);

    res.json({
      user: {
        id: user.id,
        email: user.email,
        displayName: user.display_name,
        role: user.role,
        createdAt: user.created_at
      },
      cloudAccounts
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
