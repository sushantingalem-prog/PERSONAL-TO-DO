import { useCallback, useEffect, useState } from 'react';
import api from '../api/axios';
import Navbar from '../components/Navbar';

function toDateTimeLocalValue(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  const year = date.getFullYear();
  const month = pad(date.getMonth() + 1);
  const day = pad(date.getDate());
  const hours = pad(date.getHours());
  const minutes = pad(date.getMinutes());
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

function formatDueDate(isoString) {
  if (!isoString) return 'No due date';
  const date = new Date(isoString);
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function isOverdue(task) {
  return !task.completed && task.dueDate && new Date(task.dueDate) < new Date();
}

const EMPTY_FORM = {
  title: '',
  description: '',
  priority: 'medium',
  dueDate: '',
};

function Dashboard({ darkMode, onToggleDarkMode, userName }) {
  const [tasks, setTasks] = useState([]);
  const [summary, setSummary] = useState({
    pending: 0,
    completed: 0,
    overdue: 0,
    upcoming: 0,
  });

  // Filters & search
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [searchText, setSearchText] = useState('');
  const [sortBy, setSortBy] = useState('');

  // Loading & error states
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modal state for Create / Edit task
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  // Inline delete confirmation state (stores task._id pending confirmation)
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const fetchTasksAndSummary = useCallback(async () => {
    const params = {};
    if (statusFilter) params.status = statusFilter;
    if (priorityFilter) params.priority = priorityFilter;
    if (searchText.trim()) params.search = searchText.trim();
    if (sortBy) params.sort = sortBy;

    const [tasksRes, summaryRes] = await Promise.all([
      api.get('/tasks', { params }),
      api.get('/tasks/summary'),
    ]);

    return { tasks: tasksRes.data, summary: summaryRes.data };
  }, [statusFilter, priorityFilter, searchText, sortBy]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchTasksAndSummary();
      setTasks(data.tasks);
      setSummary(data.summary);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load tasks.');
    } finally {
      setLoading(false);
    }
  }, [fetchTasksAndSummary]);

  useEffect(() => {
    let cancelled = false;
    fetchTasksAndSummary()
      .then((data) => {
        if (!cancelled) {
          setTasks(data.tasks);
          setSummary(data.summary);
          setError('');
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.response?.data?.message || 'Failed to load tasks.');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [fetchTasksAndSummary]);

  function openCreateModal() {
    setEditingTaskId(null);
    setFormData(EMPTY_FORM);
    setFormError('');
    setIsModalOpen(true);
  }

  function openEditModal(task) {
    setEditingTaskId(task._id);
    setFormData({
      title: task.title,
      description: task.description || '',
      priority: task.priority || 'medium',
      dueDate: toDateTimeLocalValue(task.dueDate),
    });
    setFormError('');
    setIsModalOpen(true);
  }

  function closeModal() {
    setIsModalOpen(false);
    setEditingTaskId(null);
    setFormError('');
  }

  async function handleFormSubmit(e) {
    e.preventDefault();
    setFormError('');

    if (!formData.title.trim()) {
      setFormError('Task title is required.');
      return;
    }

    const payload = {
      title: formData.title.trim(),
      description: formData.description.trim(),
      priority: formData.priority,
      dueDate: formData.dueDate ? new Date(formData.dueDate).toISOString() : null,
    };

    setSaving(true);
    try {
      if (editingTaskId) {
        await api.put(`/tasks/${editingTaskId}`, payload);
      } else {
        await api.post('/tasks', payload);
      }
      closeModal();
      await loadData();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to save task.');
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleComplete(taskId) {
    setError('');
    try {
      await api.patch(`/tasks/${taskId}/toggle`);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update task status.');
    }
  }

  async function handleDeleteTask(taskId) {
    setError('');
    try {
      await api.delete(`/tasks/${taskId}`);
      setConfirmDeleteId(null);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete task.');
    }
  }

  function handleSummaryCardClick(status) {
    setStatusFilter((prev) => (prev === status ? '' : status));
  }

  function clearFilters() {
    setStatusFilter('');
    setPriorityFilter('');
    setSearchText('');
    setSortBy('');
  }

  const hasActiveFilters = Boolean(statusFilter || priorityFilter || searchText || sortBy);

  return (
    <div className="app-shell">
      <Navbar
        darkMode={darkMode}
        onToggleDarkMode={onToggleDarkMode}
        userName={userName}
      />

      <main className="container">
        <div className="page-header">
          <div>
            <h1>My Tasks</h1>
            <p className="muted-text">
              Showing {tasks.length} {tasks.length === 1 ? 'task' : 'tasks'}
            </p>
          </div>
          <button type="button" className="btn btn-primary" onClick={openCreateModal}>
            + Add Task
          </button>
        </div>

        {/* Summary Cards */}
        <section className="summary-grid" aria-label="Task summary">
          <button
            type="button"
            className={`summary-card summary-pending ${statusFilter === 'pending' ? 'selected' : ''}`}
            onClick={() => handleSummaryCardClick('pending')}
          >
            <span className="summary-top">
              <span className="summary-label">Pending</span>
              <span className="summary-dot" aria-hidden="true" />
            </span>
            <span className="summary-count">{summary.pending}</span>
          </button>

          <button
            type="button"
            className={`summary-card summary-completed ${statusFilter === 'completed' ? 'selected' : ''}`}
            onClick={() => handleSummaryCardClick('completed')}
          >
            <span className="summary-top">
              <span className="summary-label">Completed</span>
              <span className="summary-dot" aria-hidden="true" />
            </span>
            <span className="summary-count">{summary.completed}</span>
          </button>

          <button
            type="button"
            className={`summary-card summary-overdue ${statusFilter === 'overdue' ? 'selected' : ''}`}
            onClick={() => handleSummaryCardClick('overdue')}
          >
            <span className="summary-top">
              <span className="summary-label">Overdue</span>
              <span className="summary-dot" aria-hidden="true" />
            </span>
            <span className="summary-count">{summary.overdue}</span>
          </button>

          <button
            type="button"
            className={`summary-card summary-upcoming ${statusFilter === 'upcoming' ? 'selected' : ''}`}
            onClick={() => handleSummaryCardClick('upcoming')}
          >
            <span className="summary-top">
              <span className="summary-label">Upcoming</span>
              <span className="summary-dot" aria-hidden="true" />
            </span>
            <span className="summary-count">{summary.upcoming}</span>
          </button>
        </section>

        {/* Search, Filter & Sort Controls */}
        <section className="filters-bar">
          <input
            type="search"
            className="search-input"
            placeholder="Search by title or description..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            aria-label="Search tasks"
          />

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
          >
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="completed">Completed</option>
            <option value="overdue">Overdue</option>
            <option value="upcoming">Upcoming</option>
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            aria-label="Filter by priority"
          >
            <option value="">All Priorities</option>
            <option value="high">High Priority</option>
            <option value="medium">Medium Priority</option>
            <option value="low">Low Priority</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort tasks"
          >
            <option value="">Sort: Newest</option>
            <option value="dueDate">Sort: Due Date</option>
            <option value="priority">Sort: Priority</option>
          </select>

          {hasActiveFilters && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={clearFilters}>
              Clear
            </button>
          )}
        </section>

        {error && <div className="alert alert-error">{error}</div>}

        {/* Task List */}
        {loading ? (
          <div className="status-box">Loading tasks...</div>
        ) : tasks.length === 0 ? (
          <div className="status-box">
            <p>
              {hasActiveFilters
                ? 'No tasks match your search or filters.'
                : 'You have no tasks yet. Click "+ Add Task" to create your first one!'}
            </p>
          </div>
        ) : (
          <div className="task-list">
            {tasks.map((task) => {
              const overdue = isOverdue(task);
              return (
                <article
                  key={task._id}
                  className={`task-card task-priority-${task.priority} ${
                    task.completed ? 'task-done' : ''
                  } ${overdue ? 'task-overdue' : ''}`}
                >
                  <div className="task-main">
                    <div className="task-top-row">
                      <h2 className="task-title">{task.title}</h2>
                      <div className="task-badges">
                        <span className={`badge priority-${task.priority}`}>
                          {task.priority}
                        </span>
                        {overdue && <span className="badge badge-overdue">OVERDUE</span>}
                        {task.completed && (
                          <span className="badge badge-completed">Completed</span>
                        )}
                      </div>
                    </div>

                    {task.description && (
                      <p className="task-description">{task.description}</p>
                    )}

                    <div className="task-meta">
                      <span>Due: {formatDueDate(task.dueDate)}</span>
                    </div>
                  </div>

                  <div className="task-actions">
                    <button
                      type="button"
                      className={`btn btn-sm ${
                        task.completed ? 'btn-secondary' : 'btn-success'
                      }`}
                      onClick={() => handleToggleComplete(task._id)}
                    >
                      {task.completed ? 'Reopen' : 'Complete'}
                    </button>

                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => openEditModal(task)}
                    >
                      Edit
                    </button>

                    {confirmDeleteId === task._id ? (
                      <div className="confirm-delete">
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDeleteTask(task._id)}
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => setConfirmDeleteId(null)}
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-outline-danger btn-sm"
                        onClick={() => setConfirmDeleteId(task._id)}
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {/* Add / Edit Task Modal */}
      {isModalOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <div className="modal-header">
              <h2>{editingTaskId ? 'Edit Task' : 'New Task'}</h2>
              <button
                type="button"
                className="modal-close"
                onClick={closeModal}
                aria-label="Close modal"
              >
                ×
              </button>
            </div>

            {formError && <div className="alert alert-error">{formError}</div>}

            <form onSubmit={handleFormSubmit} className="form">
              <div className="form-group">
                <label htmlFor="task-title">Title *</label>
                <input
                  id="task-title"
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g., Prepare project documentation"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="task-desc">Description</label>
                <textarea
                  id="task-desc"
                  rows={3}
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  placeholder="Optional details about this task..."
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="task-priority">Priority</label>
                  <select
                    id="task-priority"
                    value={formData.priority}
                    onChange={(e) =>
                      setFormData({ ...formData, priority: e.target.value })
                    }
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="task-due">Due Date &amp; Time</label>
                  <input
                    id="task-due"
                    type="datetime-local"
                    value={formData.dueDate}
                    onChange={(e) =>
                      setFormData({ ...formData, dueDate: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={closeModal}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : editingTaskId ? 'Save Changes' : 'Create Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Dashboard;
