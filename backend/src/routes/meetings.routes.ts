import { Router } from 'express';
import multer from 'multer';
import { db } from '../drizzle/db';
import { meetings, notes, tasks } from '../drizzle/schema';
import { eq, and, desc, asc } from 'drizzle-orm';
import { authenticateToken } from '../middleware/auth.middleware';
import { asyncHandler } from '../middleware/error.middleware';
import { validateMeeting } from '../utils/validation';

const router = Router();

// Configure multer for audio file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('audio/')) {
      cb(null, true);
    } else {
      cb(new Error('Only audio files are allowed'));
    }
  },
});

// All meeting routes require authentication
router.use(authenticateToken);

// Get all meetings for the authenticated user
router.get('/', asyncHandler(async (req: any, res: any) => {
  const {
    limit = 20,
    offset = 0,
    sortBy = 'startTime',
    sortOrder = 'desc',
    source,
  } = req.query;

  // Build query conditions
  const conditions = [eq(meetings.userId, req.userId)];
  
  if (source) {
    conditions.push(eq(meetings.source, source as string));
  }

  // Determine sort order
  const orderBy = sortOrder === 'asc' ? asc : desc;
  const sortColumn = meetings[sortBy as keyof typeof meetings] || meetings.startTime;

  // Get meetings
  const userMeetings = await db
    .select()
    .from(meetings)
    .where(and(...conditions))
    .orderBy(orderBy(sortColumn))
    .limit(Number(limit))
    .offset(Number(offset));

  // Get total count for pagination
  const totalCount = await db
    .select({ count: meetings.id })
    .from(meetings)
    .where(and(...conditions));

  res.json({
    data: {
      meetings: userMeetings,
      pagination: {
        total: totalCount.length,
        limit: Number(limit),
        offset: Number(offset),
      },
    },
  });
}));

// Get a specific meeting by ID
router.get('/:id', asyncHandler(async (req: any, res: any) => {
  const { id } = req.params;

  const meeting = await db
    .select()
    .from(meetings)
    .where(and(eq(meetings.id, id), eq(meetings.userId, req.userId)))
    .limit(1);

  if (meeting.length === 0) {
    return res.status(404).json({ error: 'Meeting not found' });
  }

  res.json({ data: { meeting: meeting[0] } });
}));

// Create a new meeting
router.post('/', asyncHandler(async (req: any, res: any) => {
  // Validate input
  const { error } = validateMeeting(req.body);
  if (error) {
    return res.status(400).json({ error: error.details[0].message });
  }

  const {
    title,
    transcript,
    summary,
    audioUrl,
    startTime,
    endTime,
    source,
  } = req.body;

  // Create meeting
  const newMeeting = await db
    .insert(meetings)
    .values({
      userId: req.userId,
      title,
      transcript,
      summary,
      audioUrl,
      startTime: new Date(startTime),
      endTime: new Date(endTime),
      source,
    })
    .returning();

  res.status(201).json({ data: { meeting: newMeeting[0] } });
}));

// Update a meeting
router.put('/:id', asyncHandler(async (req: any, res: any) => {
  const { id } = req.params;

  // Validate input
  const { error } = validateMeeting(req.body);
  if (error) {
    return res.status(400).json({ error: error.details[0].message });
  }

  // Check if meeting exists and belongs to user
  const existingMeeting = await db
    .select()
    .from(meetings)
    .where(and(eq(meetings.id, id), eq(meetings.userId, req.userId)))
    .limit(1);

  if (existingMeeting.length === 0) {
    return res.status(404).json({ error: 'Meeting not found' });
  }

  const {
    title,
    transcript,
    summary,
    audioUrl,
    startTime,
    endTime,
    source,
  } = req.body;

  // Update meeting
  const updatedMeeting = await db
    .update(meetings)
    .set({
      title,
      transcript,
      summary,
      audioUrl,
      startTime: new Date(startTime),
      endTime: new Date(endTime),
      source,
      updatedAt: new Date(),
    })
    .where(eq(meetings.id, id))
    .returning();

  res.json({ data: { meeting: updatedMeeting[0] } });
}));

// Delete a meeting
router.delete('/:id', asyncHandler(async (req: any, res: any) => {
  const { id } = req.params;

  // Check if meeting exists and belongs to user
  const existingMeeting = await db
    .select()
    .from(meetings)
    .where(and(eq(meetings.id, id), eq(meetings.userId, req.userId)))
    .limit(1);

  if (existingMeeting.length === 0) {
    return res.status(404).json({ error: 'Meeting not found' });
  }

  // Delete meeting (cascade will handle related notes)
  await db.delete(meetings).where(eq(meetings.id, id));

  res.json({ data: { message: 'Meeting deleted successfully' } });
}));

// Upload audio file for transcription
router.post('/transcribe', upload.single('audio'), asyncHandler(async (req: any, res: any) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No audio file provided' });
  }

  const { title, startTime, endTime } = req.body;

  // This is a placeholder for the transcription process
  // In a real implementation, this would:
  // 1. Save the audio file to storage (S3, Vercel Blob, etc.)
  // 2. Send it to Whisper API for transcription
  // 3. Send the transcript to OpenAI for summarization
  // 4. Create a meeting record with the results

  // For now, we'll create a meeting with placeholder data
  const newMeeting = await db
    .insert(meetings)
    .values({
      userId: req.userId,
      title: title || 'Uploaded Meeting',
      transcript: 'Transcription in progress...',
      summary: 'Summary will be generated after transcription completes.',
      audioUrl: 'https://example.com/audio.mp3', // Placeholder
      startTime: startTime ? new Date(startTime) : new Date(),
      endTime: endTime ? new Date(endTime) : new Date(Date.now() + 3600000), // 1 hour later
      source: 'upload',
    })
    .returning();

  // In a real implementation, you would:
  // 1. Queue the transcription job
  // 2. Return the meeting ID with a "processing" status
  // 3. Update the meeting record when transcription is complete

  res.status(201).json({
    data: {
      meeting: newMeeting[0],
      status: 'processing',
      message: 'Audio uploaded successfully. Transcription in progress.',
    },
  });
}));

// Get transcription status
router.get('/:id/transcription-status', asyncHandler(async (req: any, res: any) => {
  const { id } = req.params;

  // Check if meeting exists and belongs to user
  const meeting = await db
    .select()
    .from(meetings)
    .where(and(eq(meetings.id, id), eq(meetings.userId, req.userId)))
    .limit(1);

  if (meeting.length === 0) {
    return res.status(404).json({ error: 'Meeting not found' });
  }

  // In a real implementation, you would check the status of the transcription job
  // For now, we'll return a placeholder status
  const hasTranscript = meeting[0].transcript && meeting[0].transcript !== 'Transcription in progress...';
  const hasSummary = meeting[0].summary && meeting[0].summary !== 'Summary will be generated after transcription completes.';

  res.json({
    data: {
      meetingId: id,
      transcriptionStatus: hasTranscript ? 'completed' : 'processing',
      summaryStatus: hasSummary ? 'completed' : 'processing',
      transcript: meeting[0].transcript,
      summary: meeting[0].summary,
    },
  });
}));

// Create tasks from meeting
router.post('/:id/create-tasks', asyncHandler(async (req: any, res: any) => {
  const { id } = req.params;

  // Check if meeting exists and belongs to user
  const meeting = await db
    .select()
    .from(meetings)
    .where(and(eq(meetings.id, id), eq(meetings.userId, req.userId)))
    .limit(1);

  if (meeting.length === 0) {
    return res.status(404).json({ error: 'Meeting not found' });
  }

  // This is a placeholder for task creation from meeting
  // In a real implementation, you would:
  // 1. Use AI to extract action items from the meeting summary/transcript
  // 2. Create tasks for each action item
  // 3. Link the tasks to the meeting

  // For now, we'll create a placeholder task
  const newTask = await db
    .insert(tasks)
    .values({
      userId: req.userId,
      title: `Action item from: ${meeting[0].title}`,
      description: 'Review meeting notes and follow up on action items',
      status: 'todo',
      priorityScore: 0.7,
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
    })
    .returning();

  res.status(201).json({
    data: {
      tasks: [newTask[0]],
      message: 'Tasks created from meeting successfully',
    },
  });
}));

export default router;