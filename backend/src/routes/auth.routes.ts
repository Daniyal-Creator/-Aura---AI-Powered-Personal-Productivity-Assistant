import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { db } from '../drizzle/db';
import { users, userSessions } from '../drizzle/schema';
import { eq } from 'drizzle-orm';
import { authenticateToken } from '../middleware/auth.middleware';
import { createError, asyncHandler } from '../middleware/error.middleware';
import { validateRegistration, validateLogin } from '../utils/validation';

const router = Router();

// Register a new user
router.post('/register', asyncHandler(async (req: any, res: any) => {
  // Validate input
  const { error } = validateRegistration(req.body);
  if (error) {
    return res.status(400).json({ error: error.details[0].message });
  }

  const { email, password, name, timezone, workStart, workEnd } = req.body;

  // Check if user already exists
  const existingUser = await db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (existingUser.length > 0) {
    return res.status(409).json({ error: 'User with this email already exists' });
  }

  // Hash password
  const saltRounds = 12;
  const passwordHash = await bcrypt.hash(password, saltRounds);

  // Create user
  const newUser = await db
    .insert(users)
    .values({
      email,
      passwordHash,
      name,
      timezone: timezone || 'UTC',
      workStart,
      workEnd,
    })
    .returning({
      id: users.id,
      email: users.email,
      name: users.name,
      timezone: users.timezone,
      workStart: users.workStart,
      workEnd: users.workEnd,
      role: users.role,
      createdAt: users.createdAt,
    });

  const user = newUser[0];

  // Create JWT token
  const token = jwt.sign(
    { id: user.id, email: user.email },
    process.env.JWT_SECRET!,
    { expiresIn: '15m' }
  );

  // Create refresh token
  const refreshToken = jwt.sign(
    { id: user.id },
    process.env.JWT_REFRESH_SECRET!,
    { expiresIn: '7d' }
  );

  // Store session in database
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 7); // 7 days from now

  await db.insert(userSessions).values({
    userId: user.id,
    token: refreshToken,
    expiresAt,
  });

  // Set HTTP-only cookie with refresh token
  res.cookie('token', refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });

  res.status(201).json({
    data: {
      user,
      token, // Short-lived access token
    },
  });
}));

// Login user
router.post('/login', asyncHandler(async (req: any, res: any) => {
  // Validate input
  const { error } = validateLogin(req.body);
  if (error) {
    return res.status(400).json({ error: error.details[0].message });
  }

  const { email, password } = req.body;

  // Find user
  const user = await db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (user.length === 0) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  // Verify password
  const isValidPassword = await bcrypt.compare(password, user[0].passwordHash);
  if (!isValidPassword) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  // Create JWT token
  const token = jwt.sign(
    { id: user[0].id, email: user[0].email },
    process.env.JWT_SECRET!,
    { expiresIn: '15m' }
  );

  // Create refresh token
  const refreshToken = jwt.sign(
    { id: user[0].id },
    process.env.JWT_REFRESH_SECRET!,
    { expiresIn: '7d' }
  );

  // Store session in database
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 7); // 7 days from now

  await db.insert(userSessions).values({
    userId: user[0].id,
    token: refreshToken,
    expiresAt,
  });

  // Set HTTP-only cookie with refresh token
  res.cookie('token', refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });

  res.json({
    data: {
      user: {
        id: user[0].id,
        email: user[0].email,
        name: user[0].name,
        timezone: user[0].timezone,
        workStart: user[0].workStart,
        workEnd: user[0].workEnd,
        role: user[0].role,
      },
      token, // Short-lived access token
    },
  });
}));

// Logout user
router.post('/logout', asyncHandler(async (req: any, res: any) => {
  const token = req.cookies.token;
  
  if (token) {
    // Remove session from database
    await db
      .delete(userSessions)
      .where(eq(userSessions.token, token));
  }

  // Clear cookie
  res.clearCookie('token');
  
  res.json({ data: { message: 'Logged out successfully' } });
}));

// Get current user
router.get('/me', authenticateToken, asyncHandler(async (req: any, res: any) => {
  const user = await db
    .select({
      id: users.id,
      email: users.email,
      name: users.name,
      timezone: users.timezone,
      workStart: users.workStart,
      workEnd: users.workEnd,
      role: users.role,
      createdAt: users.createdAt,
    })
    .from(users)
    .where(eq(users.id, req.userId))
    .limit(1);

  if (user.length === 0) {
    return res.status(404).json({ error: 'User not found' });
  }

  res.json({ data: { user: user[0] } });
}));

// Refresh access token
router.post('/refresh', asyncHandler(async (req: any, res: any) => {
  const refreshToken = req.cookies.token;
  
  if (!refreshToken) {
    return res.status(401).json({ error: 'Refresh token required' });
  }

  // Verify refresh token
  const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET!) as {
    id: string;
  };

  // Check if session exists and is valid
  const session = await db
    .select()
    .from(userSessions)
    .where(eq(userSessions.token, refreshToken))
    .limit(1);

  if (session.length === 0 || session[0].expiresAt < new Date()) {
    return res.status(401).json({ error: 'Invalid or expired refresh token' });
  }

  // Get user information
  const user = await db
    .select({
      id: users.id,
      email: users.email,
    })
    .from(users)
    .where(eq(users.id, decoded.id))
    .limit(1);

  if (user.length === 0) {
    return res.status(401).json({ error: 'User not found' });
  }

  // Create new access token
  const token = jwt.sign(
    { id: user[0].id, email: user[0].email },
    process.env.JWT_SECRET!,
    { expiresIn: '15m' }
  );

  res.json({ data: { token } });
}));

export default router;