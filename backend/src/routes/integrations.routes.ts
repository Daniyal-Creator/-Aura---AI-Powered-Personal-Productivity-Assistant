import { Router } from 'express';
import { db } from '../drizzle/db';
import { integrations } from '../drizzle/schema';
import { eq, and } from 'drizzle-orm';
import { authenticateToken } from '../middleware/auth.middleware';
import { asyncHandler } from '../middleware/error.middleware';
import { validateIntegration } from '../utils/validation';

const router = Router();

// All integration routes require authentication
router.use(authenticateToken);

// Get all integrations for the authenticated user
router.get('/', asyncHandler(async (req: any, res: any) => {
  const userIntegrations = await db
    .select()
    .from(integrations)
    .where(eq(integrations.userId, req.userId))
    .orderBy(integrations.createdAt);

  res.json({ data: { integrations: userIntegrations } });
}));

// Get a specific integration by ID
router.get('/:id', asyncHandler(async (req: any, res: any) => {
  const { id } = req.params;

  const integration = await db
    .select()
    .from(integrations)
    .where(and(eq(integrations.id, id), eq(integrations.userId, req.userId)))
    .limit(1);

  if (integration.length === 0) {
    return res.status(404).json({ error: 'Integration not found' });
  }

  res.json({ data: { integration: integration[0] } });
}));

// Create a new integration
router.post('/', asyncHandler(async (req: any, res: any) => {
  // Validate input
  const { error } = validateIntegration(req.body);
  if (error) {
    return res.status(400).json({ error: error.details[0].message });
  }

  const {
    service,
    accessToken,
    refreshToken,
    enabled = true,
  } = req.body;

  // Check if integration for this service already exists
  const existingIntegration = await db
    .select()
    .from(integrations)
    .where(and(eq(integrations.userId, req.userId), eq(integrations.service, service)))
    .limit(1);

  if (existingIntegration.length > 0) {
    return res.status(409).json({ error: 'Integration for this service already exists' });
  }

  // Create integration
  const newIntegration = await db
    .insert(integrations)
    .values({
      userId: req.userId,
      service,
      accessToken,
      refreshToken,
      enabled,
    })
    .returning();

  res.status(201).json({ data: { integration: newIntegration[0] } });
}));

// Update an integration
router.put('/:id', asyncHandler(async (req: any, res: any) => {
  const { id } = req.params;

  // Validate input
  const { error } = validateIntegration(req.body);
  if (error) {
    return res.status(400).json({ error: error.details[0].message });
  }

  // Check if integration exists and belongs to user
  const existingIntegration = await db
    .select()
    .from(integrations)
    .where(and(eq(integrations.id, id), eq(integrations.userId, req.userId)))
    .limit(1);

  if (existingIntegration.length === 0) {
    return res.status(404).json({ error: 'Integration not found' });
  }

  const {
    service,
    accessToken,
    refreshToken,
    enabled,
  } = req.body;

  // Update integration
  const updatedIntegration = await db
    .update(integrations)
    .set({
      service,
      accessToken,
      refreshToken,
      enabled,
      updatedAt: new Date(),
    })
    .where(eq(integrations.id, id))
    .returning();

  res.json({ data: { integration: updatedIntegration[0] } });
}));

// Delete an integration
router.delete('/:id', asyncHandler(async (req: any, res: any) => {
  const { id } = req.params;

  // Check if integration exists and belongs to user
  const existingIntegration = await db
    .select()
    .from(integrations)
    .where(and(eq(integrations.id, id), eq(integrations.userId, req.userId)))
    .limit(1);

  if (existingIntegration.length === 0) {
    return res.status(404).json({ error: 'Integration not found' });
  }

  // Delete integration
  await db.delete(integrations).where(eq(integrations.id, id));

  res.json({ data: { message: 'Integration deleted successfully' } });
}));

// Google Calendar OAuth redirect
router.get('/google/calendar/connect', asyncHandler(async (req: any, res: any) => {
  // This is a placeholder for Google Calendar OAuth
  // In a real implementation, you would:
  // 1. Generate OAuth URL with proper scopes
  // 2. Redirect user to Google's consent screen
  // 3. Handle callback in /google/calendar/callback

  const oauthUrl = 'https://accounts.google.com/oauth/authorize?' +
    'client_id=YOUR_CLIENT_ID&' +
    'redirect_uri=http://localhost:3001/api/integrations/google/calendar/callback&' +
    'response_type=code&' +
    'scope=https://www.googleapis.com/auth/calendar.readonly&' +
    'access_type=offline';

  res.redirect(oauthUrl);
}));

// Google Calendar OAuth callback
router.get('/google/calendar/callback', asyncHandler(async (req: any, res: any) => {
  // This is a placeholder for Google Calendar OAuth callback
  // In a real implementation, you would:
  // 1. Exchange authorization code for access and refresh tokens
  // 2. Store tokens in database
  // 3. Redirect user back to frontend with success message

  const { code } = req.query;

  if (!code) {
    return res.status(400).json({ error: 'Authorization code not provided' });
  }

  // For now, we'll just return a success message
  res.json({
    data: {
      message: 'Google Calendar connected successfully',
      code,
    },
  });
}));

// Gmail OAuth redirect
router.get('/gmail/connect', asyncHandler(async (req: any, res: any) => {
  // This is a placeholder for Gmail OAuth
  // Similar to Google Calendar but with Gmail-specific scopes

  const oauthUrl = 'https://accounts.google.com/oauth/authorize?' +
    'client_id=YOUR_CLIENT_ID&' +
    'redirect_uri=http://localhost:3001/api/integrations/gmail/callback&' +
    'response_type=code&' +
    'scope=https://www.googleapis.com/auth/gmail.readonly&' +
    'access_type=offline';

  res.redirect(oauthUrl);
}));

// Gmail OAuth callback
router.get('/gmail/callback', asyncHandler(async (req: any, res: any) => {
  // This is a placeholder for Gmail OAuth callback
  const { code } = req.query;

  if (!code) {
    return res.status(400).json({ error: 'Authorization code not provided' });
  }

  res.json({
    data: {
      message: 'Gmail connected successfully',
      code,
    },
  });
}));

// Notion OAuth redirect
router.get('/notion/connect', asyncHandler(async (req: any, res: any) => {
  // This is a placeholder for Notion OAuth
  const oauthUrl = 'https://api.notion.com/v1/oauth/authorize?' +
    'client_id=YOUR_CLIENT_ID&' +
    'redirect_uri=http://localhost:3001/api/integrations/notion/callback&' +
    'response_type=code&' +
    'owner=user';

  res.redirect(oauthUrl);
}));

// Notion OAuth callback
router.get('/notion/callback', asyncHandler(async (req: any, res: any) => {
  // This is a placeholder for Notion OAuth callback
  const { code } = req.query;

  if (!code) {
    return res.status(400).json({ error: 'Authorization code not provided' });
  }

  res.json({
    data: {
      message: 'Notion connected successfully',
      code,
    },
  });
}));

// Trello API token setup
router.post('/trello/connect', asyncHandler(async (req: any, res: any) => {
  // This is a placeholder for Trello API token setup
  // Trello uses API key and token instead of OAuth

  const { apiKey, token } = req.body;

  if (!apiKey || !token) {
    return res.status(400).json({ error: 'API key and token are required' });
  }

  // Create integration
  const newIntegration = await db
    .insert(integrations)
    .values({
      userId: req.userId,
      service: 'trello',
      accessToken: apiKey,
      refreshToken: token,
      enabled: true,
    })
    .returning();

  res.status(201).json({ data: { integration: newIntegration[0] } });
}));

// Sync data from integration
router.post('/:service/sync', asyncHandler(async (req: any, res: any) => {
  const { service } = req.params;

  // Check if integration exists and is enabled
  const integration = await db
    .select()
    .from(integrations)
    .where(and(eq(integrations.userId, req.userId), eq(integrations.service, service), eq(integrations.enabled, true)))
    .limit(1);

  if (integration.length === 0) {
    return res.status(404).json({ error: 'Integration not found or disabled' });
  }

  // This is a placeholder for syncing data from integrations
  // In a real implementation, you would:
  // 1. Use the stored tokens to authenticate with the service
  // 2. Fetch relevant data (events, emails, pages, cards)
  // 3. Process and store the data in your database
  // 4. Create tasks, notes, or meetings as appropriate

  res.json({
    data: {
      message: `${service} sync initiated`,
      status: 'processing',
    },
  });
}));

export default router;