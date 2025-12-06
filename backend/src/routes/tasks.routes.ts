import { Router } from 'express';
import { db } from '../drizzle/db';
import { tasks, taskNotes, notes } from '../drizzle/schema';
import { eq, and, desc, asc, ilike, or } from 'drizzle-orm';
import { authenticateToken } from '../middleware/auth.middleware';
import { asyncHandler } from '../middleware/error.middleware';
import { validateTask } from '../utils/validation';

const router = Router();

// All task routes require authentication
router.use(authenticateToken);

// Get all tasks for the authenticated user
router.get('/', asyncHandler(async (req: any, res: any) => {
  const {
    status,
    limit = 20,
    offset = 0,
    sortBy = 'createdAt',
    sortOrder = 'desc',
    search,
  } = req.query;

  // Build the query conditions
  const conditions = [eq(tasks.userId, req.userId)];
  
  if (status) {
    conditions.push(eq(tasks.status, status as string));
  }

  if (search) {
    conditions.push(
      or(
        ilike(tasks.title, `%${search}%`),
        ilike(tasks.description, `%${search}%`)
      )
    );
  }

  // Determine sort order
  const orderBy = sortOrder === 'asc' ? asc : desc;
  const sortColumn = tasks[sortBy as keyof typeof tasks] || tasks.createdAt;

  // Get tasks
  const userTasks = await db
    .select()
    .from(tasks)
    .where(and(...conditions))
    .orderBy(orderBy(sortColumn))
    .limit(Number(limit))
    .offset(Number(offset));

  // Get total count for pagination
  const totalCount = await db
    .select({ count: tasks.id })
    .from(tasks)
    .where(and(...conditions));

  res.json({
    data: {
      tasks: userTasks,
      pagination: {
        total: totalCount.length,
        limit: Number(limit),
        offset: Number(offset),
      },
    },
  });
}));

// Get a specific task by ID
router.get('/:id', asyncHandler(async (req: any, res: any) => {
  const { id } = req.params;

  const task = await db
    .select()
    .from(tasks)
    .where(and(eq(tasks.id, id), eq(tasks.userId, req.userId)))
    .limit(1);

  if (task.length === 0) {
    return res.status(404).json({ error: 'Task not found' });
  }

  res.json({ data: { task: task[0] } });
}));

// Create a new task
router.post('/', asyncHandler(async (req: any, res: any) => {
  // Validate input
  const { error } = validateTask(req.body);
  if (error) {
    return res.status(400).json({ error: error.details[0].message });
  }

  const {
    title,
    description,
    status = 'todo',
    priorityScore,
    dueDate,
    isRecurring = false,
    recurrenceRule,
  } = req.body;

  // Create task
  const newTask = await db
    .insert(tasks)
    .values({
      userId: req.userId,
      title,
      description,
      status,
      priorityScore,
      dueDate: dueDate ? new Date(dueDate) : null,
      isRecurring,
      recurrenceRule,
    })
    .returning();

  res.status(201).json({ data: { task: newTask[0] } });
}));

// Update a task
router.put('/:id', asyncHandler(async (req: any, res: any) => {
  const { id } = req.params;

  // Validate input
  const { error } = validateTask(req.body);
  if (error) {
    return res.status(400).json({ error: error.details[0].message });
  }

  // Check if task exists and belongs to user
  const existingTask = await db
    .select()
    .from(tasks)
    .where(and(eq(tasks.id, id), eq(tasks.userId, req.userId)))
    .limit(1);

  if (existingTask.length === 0) {
    return res.status(404).json({ error: 'Task not found' });
  }

  const {
    title,
    description,
    status,
    priorityScore,
    dueDate,
    isRecurring,
    recurrenceRule,
  } = req.body;

  // Update task
  const updatedTask = await db
    .update(tasks)
    .set({
      title,
      description,
      status,
      priorityScore,
      dueDate: dueDate ? new Date(dueDate) : null,
      isRecurring,
      recurrenceRule,
      updatedAt: new Date(),
    })
    .where(eq(tasks.id, id))
    .returning();

  res.json({ data: { task: updatedTask[0] } });
}));

// Delete a task
router.delete('/:id', asyncHandler(async (req: any, res: any) => {
  const { id } = req.params;

  // Check if task exists and belongs to user
  const existingTask = await db
    .select()
    .from(tasks)
    .where(and(eq(tasks.id, id), eq(tasks.userId, req.userId)))
    .limit(1);

  if (existingTask.length === 0) {
    return res.status(404).json({ error: 'Task not found' });
  }

  // Delete task (cascade will handle related task_notes)
  await db.delete(tasks).where(eq(tasks.id, id));

  res.json({ data: { message: 'Task deleted successfully' } });
}));

// Get tasks for today
router.get('/today/list', asyncHandler(async (req: any, res: any) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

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
    .orderBy(desc(tasks.priorityScore), asc(tasks.dueDate));

  res.json({ data: { tasks: todayTasks } });
}));

// Get overdue tasks
router.get('/overdue/list', asyncHandler(async (req: any, res: any) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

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
    .orderBy(asc(tasks.dueDate));

  res.json({ data: { tasks: overdueTasks } });
}));

// Link a task to a note
router.post('/:taskId/notes/:noteId', asyncHandler(async (req: any, res: any) => {
  const { taskId, noteId } = req.params;

  // Check if task exists and belongs to user
  const task = await db
    .select()
    .from(tasks)
    .where(and(eq(tasks.id, taskId), eq(tasks.userId, req.userId)))
    .limit(1);

  if (task.length === 0) {
    return res.status(404).json({ error: 'Task not found' });
  }

  // Check if note exists and belongs to user
  const note = await db
    .select()
    .from(notes)
    .where(and(eq(notes.id, noteId), eq(notes.userId, req.userId)))
    .limit(1);

  if (note.length === 0) {
    return res.status(404).json({ error: 'Note not found' });
  }

  // Create link
  await db.insert(taskNotes).values({
    taskId,
    noteId,
  });

  res.status(201).json({ data: { message: 'Task linked to note successfully' } });
}));

// Unlink a task from a note
router.delete('/:taskId/notes/:noteId', asyncHandler(async (req: any, res: any) => {
  const { taskId, noteId } = req.params;

  // Delete link
  await db
    .delete(taskNotes)
    .where(and(eq(taskNotes.taskId, taskId), eq(taskNotes.noteId, noteId)));

  res.json({ data: { message: 'Task unlinked from note successfully' } });
}));

export default router;