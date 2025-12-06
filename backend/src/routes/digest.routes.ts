import { Router } from 'express';
import { db } from '../drizzle/db';
import { dailyDigests, tasks, meetings, notes } from '../drizzle/schema';
import { eq, and, desc, asc, or } from 'drizzle-orm';
import { authenticateToken } from '../middleware/auth.middleware';
import { asyncHandler } from '../middleware/error.middleware';

const router = Router();

// All digest routes require authentication
router.use(authenticateToken);

// Get today's digest
router.get('/today', asyncHandler(async (req: any, res: any) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  // Get today's tasks
  const todayTasks = await db
    .select()
    .from(tasks)
    .where(
      and(
        eq(tasks.userId, req.userId),
        or(
          // Tasks due today
          and(
            tasks.dueDate !== null,
            tasks.dueDate !== undefined,
            tasks.dueDate >= today,
            tasks.dueDate < tomorrow
          ),
          // Overdue tasks
          and(
            tasks.dueDate !== null,
            tasks.dueDate !== undefined,
            tasks.dueDate < today,
            eq(tasks.status, 'todo')
          )
        )
      )
    )
    .orderBy(desc(tasks.priorityScore), asc(tasks.dueDate))
    .limit(10);

  // Get overdue tasks
  const overdueTasks = await db
    .select()
    .from(tasks)
    .where(
      and(
        eq(tasks.userId, req.userId),
        tasks.dueDate !== null,
        tasks.dueDate !== undefined,
        tasks.dueDate < today,
        eq(tasks.status, 'todo')
      )
    )
    .orderBy(asc(tasks.dueDate))
    .limit(5);

  // Get today's meetings
  const todayMeetings = await db
    .select()
    .from(meetings)
    .where(
      and(
        eq(meetings.userId, req.userId),
        meetings.startTime >= today,
        meetings.startTime < tomorrow
      )
    )
    .orderBy(asc(meetings.startTime));

  // Get recent notes (last 7 days)
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const recentNotes = await db
    .select()
    .from(notes)
    .where(
      and(
        eq(notes.userId, req.userId),
        notes.createdAt >= sevenDaysAgo
      )
    )
    .orderBy(desc(notes.createdAt))
    .limit(5);

  // Get top priorities (high priority tasks)
  const topPriorities = await db
    .select()
    .from(tasks)
    .where(
      and(
        eq(tasks.userId, req.userId),
        eq(tasks.status, 'todo'),
        tasks.priorityScore !== null,
        tasks.priorityScore !== undefined,
        tasks.priorityScore >= 0.7
      )
    )
    .orderBy(desc(tasks.priorityScore))
    .limit(3);

  // Check if there's already a digest for today
  const existingDigest = await db
    .select()
    .from(dailyDigests)
    .where(
      and(
        eq(dailyDigests.userId, req.userId),
        dailyDigests.createdAt >= today,
        dailyDigests.createdAt < tomorrow
      )
    )
    .limit(1);

  const digestContent = {
    priorities: topPriorities,
    overdue: overdueTasks,
    meetings: todayMeetings,
    notes: recentNotes,
    generatedAt: new Date(),
  };

  // If digest doesn't exist, create it
  if (existingDigest.length === 0) {
    await db.insert(dailyDigests).values({
      userId: req.userId,
      content: JSON.stringify(digestContent),
    });
  }

  res.json({
    data: {
      digest: digestContent,
      hasExistingDigest: existingDigest.length > 0,
    },
  });
}));

// Get digest history
router.get('/history', asyncHandler(async (req: any, res: any) => {
  const { limit = 30, offset = 0 } = req.query;

  const digestHistory = await db
    .select()
    .from(dailyDigests)
    .where(eq(dailyDigests.userId, req.userId))
    .orderBy(desc(dailyDigests.createdAt))
    .limit(Number(limit))
    .offset(Number(offset));

  // Parse content for each digest
  const parsedDigests = digestHistory.map(digest => ({
    ...digest,
    content: JSON.parse(digest.content),
  }));

  res.json({
    data: {
      digests: parsedDigests,
      pagination: {
        limit: Number(limit),
        offset: Number(offset),
      },
    },
  });
}));

// Get a specific digest by ID
router.get('/:id', asyncHandler(async (req: any, res: any) => {
  const { id } = req.params;

  const digest = await db
    .select()
    .from(dailyDigests)
    .where(and(eq(dailyDigests.id, id), eq(dailyDigests.userId, req.userId)))
    .limit(1);

  if (digest.length === 0) {
    return res.status(404).json({ error: 'Digest not found' });
  }

  // Parse content
  const parsedDigest = {
    ...digest[0],
    content: JSON.parse(digest[0].content),
  };

  res.json({ data: { digest: parsedDigest } });
}));

// Generate and send daily digest
router.post('/generate', asyncHandler(async (req: any, res: any) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  // Check if digest already exists for today
  const existingDigest = await db
    .select()
    .from(dailyDigests)
    .where(
      and(
        eq(dailyDigests.userId, req.userId),
        dailyDigests.createdAt >= today,
        dailyDigests.createdAt < tomorrow
      )
    )
    .limit(1);

  if (existingDigest.length > 0) {
    return res.status(409).json({ error: 'Digest already generated for today' });
  }

  // Get data for digest (same logic as /today endpoint)
  const todayTasks = await db
    .select()
    .from(tasks)
    .where(
      and(
        eq(tasks.userId, req.userId),
        or(
          and(
            tasks.dueDate !== null,
            tasks.dueDate !== undefined,
            tasks.dueDate >= today,
            tasks.dueDate < tomorrow
          ),
          and(
            tasks.dueDate !== null,
            tasks.dueDate !== undefined,
            tasks.dueDate < today,
            eq(tasks.status, 'todo')
          )
        )
      )
    )
    .orderBy(desc(tasks.priorityScore), asc(tasks.dueDate))
    .limit(10);

  const overdueTasks = await db
    .select()
    .from(tasks)
    .where(
      and(
        eq(tasks.userId, req.userId),
        tasks.dueDate !== null,
        tasks.dueDate !== undefined,
        tasks.dueDate < today,
        eq(tasks.status, 'todo')
      )
    )
    .orderBy(asc(tasks.dueDate))
    .limit(5);

  const todayMeetings = await db
    .select()
    .from(meetings)
    .where(
      and(
        eq(meetings.userId, req.userId),
        meetings.startTime >= today,
        meetings.startTime < tomorrow
      )
    )
    .orderBy(asc(meetings.startTime));

  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const recentNotes = await db
    .select()
    .from(notes)
    .where(
      and(
        eq(notes.userId, req.userId),
        notes.createdAt >= sevenDaysAgo
      )
    )
    .orderBy(desc(notes.createdAt))
    .limit(5);

  const topPriorities = await db
    .select()
    .from(tasks)
    .where(
      and(
        eq(tasks.userId, req.userId),
        eq(tasks.status, 'todo'),
        tasks.priorityScore !== null,
        tasks.priorityScore !== undefined,
        tasks.priorityScore >= 0.7
      )
    )
    .orderBy(desc(tasks.priorityScore))
    .limit(3);

  const digestContent = {
    priorities: topPriorities,
    overdue: overdueTasks,
    meetings: todayMeetings,
    notes: recentNotes,
    generatedAt: new Date(),
  };

  // Create digest
  const newDigest = await db
    .insert(dailyDigests)
    .values({
      userId: req.userId,
      content: JSON.stringify(digestContent),
      sentAt: new Date(),
    })
    .returning();

  // In a real implementation, you would also:
  // 1. Send the digest via email
  // 2. Send push notification
  // 3. Store delivery status

  res.status(201).json({
    data: {
      digest: {
        ...newDigest[0],
        content: digestContent,
      },
      message: 'Daily digest generated successfully',
    },
  });
}));

// Delete a digest
router.delete('/:id', asyncHandler(async (req: any, res: any) => {
  const { id } = req.params;

  // Check if digest exists and belongs to user
  const existingDigest = await db
    .select()
    .from(dailyDigests)
    .where(and(eq(dailyDigests.id, id), eq(dailyDigests.userId, req.userId)))
    .limit(1);

  if (existingDigest.length === 0) {
    return res.status(404).json({ error: 'Digest not found' });
  }

  // Delete digest
  await db.delete(dailyDigests).where(eq(dailyDigests.id, id));

  res.json({ data: { message: 'Digest deleted successfully' } });
}));

export default router;