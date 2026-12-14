import {
  getCurrentUser,
  loginUser,
  registerCitizen,
} from '../services/authService.js';

export async function register(req, res, next) {
  try {
    const { name, email, password } = req.body;
    const user = await registerCitizen({ name, email, password });

    return res.status(201).json({
      success: true,
      message: 'Registration successful',
      user,
    });
  } catch (error) {
    return next(error);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const { token, user } = await loginUser({ email, password });

    return res.status(200).json({
      success: true,
      message: 'Login successful',
      token,
      user,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getMe(req, res, next) {
  try {
    const user = await getCurrentUser(req.user.id);

    return res.status(200).json({
      success: true,
      user,
    });
  } catch (error) {
    return next(error);
  }
}

export function logout(_req, res) {
  return res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
}

export function adminCheck(req, res) {
  return res.status(200).json({
    success: true,
    message: 'Admin authorization verified',
    user: req.user,
  });
}
