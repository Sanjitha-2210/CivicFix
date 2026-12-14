import User from '../models/User.js';
import { generateAuthToken } from '../utils/tokenUtils.js';

function createHttpError(message, statusCode) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

export function formatUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

/**
 * Registers a new Citizen account. Always enforces role = 'citizen'.
 */
export async function registerCitizen({ name, email, password }) {
  const normalizedEmail = email.trim().toLowerCase();

  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    throw createHttpError('An account with this email already exists', 409);
  }

  try {
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      role: 'citizen',
    });

    return formatUser(user);
  } catch (error) {
    if (error.code === 11000) {
      throw createHttpError('An account with this email already exists', 409);
    }
    throw error;
  }
}

/**
 * Authenticates a Citizen or Admin and returns a signed JWT + safe user profile.
 */
export async function loginUser({ email, password }) {
  const normalizedEmail = email.trim().toLowerCase();

  const user = await User.findOne({ email: normalizedEmail }).select(
    '+password'
  );
  if (!user) {
    throw createHttpError('Invalid email or password', 401);
  }

  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    throw createHttpError('Invalid email or password', 401);
  }

  if (!user.isActive) {
    throw createHttpError(
      'Account is inactive. Please contact an administrator.',
      403
    );
  }

  const token = generateAuthToken(user);

  return {
    token,
    user: formatUser(user),
  };
}

/**
 * Fetches the authenticated user's profile from MongoDB.
 */
export async function getCurrentUser(userId) {
  const user = await User.findById(userId);
  if (!user) {
    throw createHttpError('Authentication invalid: user not found', 401);
  }

  if (!user.isActive) {
    throw createHttpError(
      'Account is inactive. Please contact an administrator.',
      403
    );
  }

  return formatUser(user);
}
