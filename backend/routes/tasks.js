const express = require('express');
const mongoose = require('mongoose');
const Task = require('../models/Task');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

const VALID_PRIORITIES = ['low', 'medium', 'high'];
const VALID_STATUSES = ['pending', 'completed', 'overdue', 'upcoming'];
const PRIORITY_WEIGHT = { high: 3, medium: 2, low: 1 };

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function parseDueDate(value) {
  if (value === undefined) return { provided: false, value: undefined };
  if (value === null || value === '') return { provided: true, value: null };
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return { provided: true, error: 'Invalid due date format' };
  }
  return { provided: true, value: date };
}

// Protect all task routes with JWT authentication
router.use(authMiddleware);

// GET /api/tasks/summary -> counts of pending, completed, overdue, upcoming for logged-in user
// Declared before /:id so "summary" is not treated as a task ID
router.get('/summary', async (req, res) => {
  try {
    const now = new Date();
    const userFilter = { user: req.userId };

    const [pending, completed, overdue, upcoming] = await Promise.all([
      Task.countDocuments({ ...userFilter, completed: false }),
      Task.countDocuments({ ...userFilter, completed: true }),
      Task.countDocuments({
        ...userFilter,
        completed: false,
        dueDate: { $ne: null, $lt: now },
      }),
      Task.countDocuments({
        ...userFilter,
        completed: false,
        dueDate: { $ne: null, $gt: now },
      }),
    ]);

    return res.status(200).json({ pending, completed, overdue, upcoming });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load task summary' });
  }
});

// GET /api/tasks -> list own tasks with optional status, priority, search, and sort
router.get('/', async (req, res) => {
  try {
    const { status, priority, search, sort } = req.query;
    const query = { user: req.userId };
    const now = new Date();

    if (status) {
      if (!VALID_STATUSES.includes(status)) {
        return res.status(400).json({
          message: `Invalid status filter. Allowed: ${VALID_STATUSES.join(', ')}`,
        });
      }
      if (status === 'pending') {
        query.completed = false;
      } else if (status === 'completed') {
        query.completed = true;
      } else if (status === 'overdue') {
        query.completed = false;
        query.dueDate = { $ne: null, $lt: now };
      } else if (status === 'upcoming') {
        query.completed = false;
        query.dueDate = { $ne: null, $gt: now };
      }
    }

    if (priority) {
      if (!VALID_PRIORITIES.includes(priority)) {
        return res.status(400).json({
          message: `Invalid priority filter. Allowed: ${VALID_PRIORITIES.join(', ')}`,
        });
      }
      query.priority = priority;
    }

    if (search && typeof search === 'string' && search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      query.$or = [{ title: regex }, { description: regex }];
    }

    let tasks = await Task.find(query).sort({ createdAt: -1 });

    // Optional sorting: dueDate (earliest first, nulls last) or priority (high -> low)
    if (sort === 'dueDate') {
      tasks.sort((a, b) => {
        if (!a.dueDate && !b.dueDate) return 0;
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return new Date(a.dueDate) - new Date(b.dueDate);
      });
    } else if (sort === 'priority') {
      tasks.sort((a, b) => PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority]);
    }

    return res.status(200).json(tasks);
  } catch (error) {
    return res.status(500).json({ message: 'Failed to fetch tasks' });
  }
});

// POST /api/tasks -> create task for logged-in user
router.post('/', async (req, res) => {
  try {
    const { title, description, priority, dueDate } = req.body;

    if (!title || typeof title !== 'string' || !title.trim()) {
      return res.status(400).json({ message: 'Task title is required' });
    }

    if (priority !== undefined && !VALID_PRIORITIES.includes(priority)) {
      return res.status(400).json({
        message: `Invalid priority. Allowed: ${VALID_PRIORITIES.join(', ')}`,
      });
    }

    const parsedDate = parseDueDate(dueDate);
    if (parsedDate.error) {
      return res.status(400).json({ message: parsedDate.error });
    }

    const task = await Task.create({
      title: title.trim(),
      description: typeof description === 'string' ? description.trim() : '',
      priority: priority || 'medium',
      dueDate: parsedDate.provided ? parsedDate.value : null,
      user: req.userId,
    });

    return res.status(201).json(task);
  } catch (error) {
    return res.status(500).json({ message: 'Failed to create task' });
  }
});

// GET /api/tasks/:id -> get one own task
router.get('/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Task not found' });
    }

    const task = await Task.findOne({ _id: req.params.id, user: req.userId });
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    return res.status(200).json(task);
  } catch (error) {
    return res.status(500).json({ message: 'Failed to fetch task' });
  }
});

// PUT /api/tasks/:id -> edit own task
router.put('/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Task not found' });
    }

    const { title, description, priority, dueDate, completed } = req.body;

    if (title !== undefined && (typeof title !== 'string' || !title.trim())) {
      return res.status(400).json({ message: 'Task title cannot be empty' });
    }

    if (priority !== undefined && !VALID_PRIORITIES.includes(priority)) {
      return res.status(400).json({
        message: `Invalid priority. Allowed: ${VALID_PRIORITIES.join(', ')}`,
      });
    }

    const parsedDate = parseDueDate(dueDate);
    if (parsedDate.error) {
      return res.status(400).json({ message: parsedDate.error });
    }

    const task = await Task.findOne({ _id: req.params.id, user: req.userId });
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    if (title !== undefined) task.title = title.trim();
    if (description !== undefined) {
      task.description = typeof description === 'string' ? description.trim() : '';
    }
    if (priority !== undefined) task.priority = priority;
    if (parsedDate.provided) task.dueDate = parsedDate.value;
    if (typeof completed === 'boolean') {
      task.completed = completed;
      task.completedAt = completed ? new Date() : null;
    }

    await task.save();
    return res.status(200).json(task);
  } catch (error) {
    return res.status(500).json({ message: 'Failed to update task' });
  }
});

// PATCH /api/tasks/:id/toggle -> complete / reopen own task
router.patch('/:id/toggle', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Task not found' });
    }

    const task = await Task.findOne({ _id: req.params.id, user: req.userId });
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    task.completed = !task.completed;
    task.completedAt = task.completed ? new Date() : null;

    await task.save();
    return res.status(200).json(task);
  } catch (error) {
    return res.status(500).json({ message: 'Failed to toggle task status' });
  }
});

// DELETE /api/tasks/:id -> delete own task
router.delete('/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Task not found' });
    }

    const task = await Task.findOneAndDelete({ _id: req.params.id, user: req.userId });
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    return res.status(200).json({ message: 'Task deleted successfully' });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to delete task' });
  }
});

module.exports = router;

