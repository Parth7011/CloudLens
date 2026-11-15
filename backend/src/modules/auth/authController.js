import { AppError } from '../../shared/errors/AppError.js';

export async function register(req, res, next) {
  try {
    const { email, password, displayName } = req.body || {};
    if (!email || !password) {
      throw new AppError('Email and password are required', 400, 'VALIDATION_ERROR');
    }

    // Baseline stub for auth registration
    res.status(201).json({
      message: 'User registered successfully',
      user: {
        id: 'usr_' + Date.now(),
        email,
        displayName: displayName || email.split('@')[0],
        role: 'admin'
      }
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      throw new AppError('Email and password are required', 400, 'VALIDATION_ERROR');
    }

    res.json({
      message: 'Login successful',
      token: 'mock_jwt_token_' + Date.now(),
      user: {
        id: 'usr_demo',
        email,
        displayName: 'Demo User',
        role: 'admin'
      }
    });
  } catch (err) {
    next(err);
  }
}

export async function logout(req, res) {
  res.json({ message: 'Logged out successfully' });
}

export async function getMe(req, res) {
  res.json({
    user: {
      id: 'usr_demo',
      email: 'alex.rivera@cloudlens.dev',
      displayName: 'Alex Rivera',
      role: 'FinOps Lead',
      organization: {
        id: 'org_001',
        name: 'Acme Cloud Platform'
      }
    }
  });
}
