import jwt from 'jsonwebtoken';

function getJwtSecret() {
  const secret = process.env.JWT_SECRET?.trim();
  if (!secret) {
    const error = new Error(
      'Server authentication configuration error: JWT_SECRET is not set'
    );
    error.statusCode = 500;
    throw error;
  }
  return secret;
}

/**
 * Generates a signed JWT containing user ID as subject and user role.
 */
export function generateAuthToken(user) {
  const secret = getJwtSecret();
  const expiresIn = process.env.JWT_EXPIRES_IN?.trim() || '1h';

  return jwt.sign(
    {
      role: user.role,
    },
    secret,
    {
      subject: user._id.toString(),
      expiresIn,
    }
  );
}

/**
 * Verifies a JWT signature and expiration, returning the decoded payload.
 */
export function verifyAuthToken(token) {
  const secret = getJwtSecret();
  return jwt.verify(token, secret);
}
