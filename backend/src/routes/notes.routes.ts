import { Router } from 'express';
import { db } from '../drizzle/db';
import { notes, meetings, taskNotes, tasks } from '../drizzle/schema';
import { eq, and, desc, asc, ilike, or } from 'drizzle-orm';
import { authenticateToken } from '../middleware/auth.middleware';
import { asyncHandler } from '../middleware/error.middleware';
import { validateNote } from '../utils/validation';

const router = Router();

// All note routes require authentication
router.use(authenticateToken);

// Get all notes for the authenticated user
router.get('/', asyncHandler(async (req: any, res: any) => {
  const {
    limit = 20,
    offset = 0,
    sortBy = 'createdAt',
    sortOrder = 'desc',
    search,
    meetingId,
  } = req.query;

  // Build the query conditions
  const conditions = [eq(notes.userId, req.userId)];
  
  if (search) {
    conditions.push(
      or(
        ilike(notes.title, `%${search}%`),
        ilike(notes.content, `%${search}%`)
      )
    );
  }

  if (meetingId) {
    conditions.push(eq(notes.meetingId, meetingId as string));
  }

  // Determine sort order
  const orderBy = sortOrder === 'asc' ? asc : desc;
  const sortColumn = notes[sortBy as keyof typeof notes] || notes.createdAt;

  // Get notes
  const userNotes = await db
    .select()
    .from(notes)
    .where(and(...conditions))
    .orderBy(orderBy(sortColumn))
    .limit(Number(limit))
    .offset(Number(offset));

  // Get total count for pagination
  const totalCount = await db
    .select({ count: notes.id })
    .from(notes)
    .where(and(...conditions));

  res.json({
    data: {
      notes: userNotes,
      pagination: {
        total: totalCount.length,
        limit: Number(limit),
        offset: Number(offset),
      },
    },
  });
}));

// Get a specific note by ID
router.get('/:id', asyncHandler(async (req: any, res: any) => {
  const { id } = req.params;

  const note = await db
    .select()
    .from(notes)
    .where(and(eq(notes.id, id), eq(notes.userId, req.userId)))
    .limit(1);

  if (note.length === 0) {
    return res.status(404).json({ error: 'Note not found' });
  }

  res.json({ data: { note: note[0] } });
}));

// Create a new note
router.post('/', asyncHandler(async (req: any, res: any) => {
  // Validate input
  const { error } = validateNote(req.body);
  if (error) {
    return res.status(400).json({ error: error.details[0].message });
  }

  const {
    title,
    content,
    meetingId,
    isProtected = false,
  } = req.body;

  // If meetingId is provided, verify it exists and belongs to user
  if (meetingId) {
    const meeting = await db
      .select()
      .from(meetings)
      .where(and(eq(meetings.id, meetingId), eq(meetings.userId, req.userId)))
      .limit(1);

    if (meeting.length === 0) {
      return res.status(404).json({ error: 'Meeting not found' });
    }
  }

  // Create note
  const newNote = await db
    .insert(notes)
    .values({
      userId: req.userId,
      title,
      content,
      meetingId,
      isProtected,
    })
    .returning();

  res.status(201).json({ data: { note: newNote[0] } });
}));

// Update a note
router.put('/:id', asyncHandler(async (req: any, res: any) => {
  const { id } = req.params;

  // Validate input
  const { error } = validateNote(req.body);
  if (error) {
    return res.status(400).json({ error: error.details[0].message });
  }

  // Check if note exists and belongs to user
  const existingNote = await db
    .select()
    .from(notes)
    .where(and(eq(notes.id, id), eq(notes.userId, req.userId)))
    .limit(1);

  if (existingNote.length === 0) {
    return res.status(404).json({ error: 'Note not found' });
  }

  const {
    title,
    content,
    meetingId,
    isProtected,
  } = req.body;

  // If meetingId is provided, verify it exists and belongs to user
  if (meetingId) {
    const meeting = await db
      .select()
      .from(meetings)
      .where(and(eq(meetings.id, meetingId), eq(meetings.userId, req.userId)))
      .limit(1);

    if (meeting.length === 0) {
      return res.status(404).json({ error: 'Meeting not found' });
    }
  }

  // Update note
  const updatedNote = await db
    .update(notes)
    .set({
      title,
      content,
      meetingId,
      isProtected,
      updatedAt: new Date(),
    })
    .where(eq(notes.id, id))
    .returning();

  res.json({ data: { note: updatedNote[0] } });
}));

// Delete a note
router.delete('/:id', asyncHandler(async (req: any, res: any) => {
  const { id } = req.params;

  // Check if note exists and belongs to user
  const existingNote = await db
    .select()
    .from(notes)
    .where(and(eq(notes.id, id), eq(notes.userId, req.userId)))
    .limit(1);

  if (existingNote.length === 0) {
    return res.status(404).json({ error: 'Note not found' });
  }

  // Delete note (cascade will handle related task_notes)
  await db.delete(notes).where(eq(notes.id, id));

  res.json({ data: { message: 'Note deleted successfully' } });
}));

// Get notes linked to a specific task
router.get('/task/:taskId', asyncHandler(async (req: any, res: any) => {
  const { taskId } = req.params;

  // Check if task exists and belongs to user
  const task = await db
    .select()
    .from(tasks)
    .where(and(eq(tasks.id, taskId), eq(tasks.userId, req.userId)))
    .limit(1);

  if (task.length === 0) {
    return res.status(404).json({ error: 'Task not found' });
  }

  // Get notes linked to the task
  const taskNotesList = await db
    .select({
      id: notes.id,
      title: notes.title,
      content: notes.content,
      meetingId: notes.meetingId,
      isProtected: notes.isProtected,
      createdAt: notes.createdAt,
      updatedAt: notes.updatedAt,
    })
    .from(notes)
    .innerJoin(taskNotes, eq(notes.id, taskNotes.noteId))
    .where(eq(taskNotes.taskId, taskId))
    .orderBy(desc(notes.createdAt));

  res.json({ data: { notes: taskNotesList } });
}));

// Get notes from a specific meeting
router.get('/meeting/:meetingId', asyncHandler(async (req: any, res: any) => {
  const { meetingId } = req.params;

  // Check if meeting exists and belongs to user
  const meeting = await db
    .select()
    .from(meetings)
    .where(and(eq(meetings.id, meetingId), eq(meetings.userId, req.userId)))
    .limit(1);

  if (meeting.length === 0) {
    return res.status(404).json({ error: 'Meeting not found' });
  }

  // Get notes from the meeting
  const meetingNotes = await db
    .select()
    .from(notes)
    .where(and(eq(notes.meetingId, meetingId), eq(notes.userId, req.userId)))
    .orderBy(desc(notes.createdAt));

  res.json({ data: { notes: meetingNotes } });
}));

// AI enhancement endpoint for notes
router.post('/:id/enhance', asyncHandler(async (req: any, res: any) => {
  const { id } = req.params;
  const { action } = req.body; // 'summarize', 'expand', 'translate', 'extract_action_items'

  if (!['summarize', 'expand', 'translate', 'extract_action_items'].includes(action)) {
    return res.status(400).json({ error: 'Invalid action' });
  }

  // Check if note exists and belongs to user
  const note = await db
    .select()
    .from(notes)
    .where(and(eq(notes.id, id), eq(notes.userId, req.userId)))
    .limit(1);

  if (note.length === 0) {
    return res.status(404).json({ error: 'Note not found' });
  }

  // This is a placeholder for AI enhancement
  // In a real implementation, this would call OpenAI/Anthropic API
  let enhancedContent = '';
  
  switch (action) {
    case 'summarize':
      enhancedContent = `Summary of: ${note[0].content.substring(0, 100)}...`;
      break;
    case 'expand':
      enhancedContent = `Expanded version of: ${note[0].content}`;
      break;
    case 'translate':
      enhancedContent = `Translated version of: ${note[0].content}`;
      break;
    case 'extract_action_items':
      enhancedContent = `Action items from: ${note[0].content}`;
      break;
  }

  // Update note with enhanced content
  const updatedNote = await db
    .update(notes)
    .set({
      content: enhancedContent,
      updatedAt: new Date(),
    })
    .where(eq(notes.id, id))
    .returning();

  res.json({ data: { note: updatedNote[0] } });
}));

export default router;