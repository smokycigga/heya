'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  PlusIcon, BoltIcon, ClockIcon, CheckCircleIcon, BookOpenIcon,
  CalendarIcon, ViewColumnsIcon, TableCellsIcon, ChartBarIcon,
  ChevronLeftIcon, ChevronRightIcon, FunnelIcon, EllipsisHorizontalIcon,
  TrashIcon, PencilIcon, XMarkIcon
} from '@heroicons/react/24/outline';
import Sidebar from '../components/sidebar';
import { useAuth } from '../../lib/auth';
import ConsistencyCard from './ConsistencyCard';
import CalendarWidget from './CalendarWidget';
import Leaderboard from './Leaderboard';
import ActivityChart from './ActivityChart';
import { getApiUrl } from '../../lib/config';

const API_URL = `${getApiUrl()}/api/tasks`;

export default function StudyPlannerPage() {
  const { isLoaded, userId } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newTask, setNewTask] = useState({
    title: '',
    subject: 'Physics',
    task_type: 'Study',
    duration: 60,
    priority: 'Medium',
    date: new Date().toISOString().split('T')[0]
  });

  const [stats, setStats] = useState({
    streak: 0,
    active_days: 0,
    activity_today: { questions: 0, flashcards: 0, goal_questions: 1 },
    history: [],
    active_dates: []
  });

  useEffect(() => {
    if (userId) {
      fetchTasks();
      fetchStats();
    }
  }, [userId]);

  const fetchStats = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${getApiUrl()}/api/study-stats`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        setStats(await res.json());
      }
    } catch (e) {
      console.error("Failed to fetch stats", e);
    }
  };

  const fetchTasks = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const res = await fetch(API_URL, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        setTasks(await res.json());
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const createTask = async () => {
    try {
      const token = localStorage.getItem('token');
      const payload = {
        title: newTask.title,
        subject: newTask.subject,
        task_type: newTask.task_type,
        priority: newTask.priority,
        estimated_time: parseInt(newTask.duration),
        scheduled_date: new Date(newTask.date).toISOString(),
        status: 'todo'
      };

      const res = await fetch(API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        fetchTasks();
        setIsModalOpen(false);
        setNewTask({ ...newTask, title: '' });
      }
    } catch (err) {
      console.error(err);
    }
  };

  const deleteTask = async (taskId) => {
    if (!confirm("Are you sure?")) return;
    try {
      const token = localStorage.getItem('token');
      await fetch(`${API_URL}/${taskId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      setTasks(tasks.filter(t => t.id !== taskId));
    } catch (err) {
      console.error(err);
    }
  };

  const updateTaskStatus = async (task, status) => {
    // Optimistic update
    const updatedTasks = tasks.map(t => t.id === task.id ? { ...t, status } : t);
    setTasks(updatedTasks);

    try {
      const token = localStorage.getItem('token');
      await fetch(`${API_URL}/${task.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status })
      });
    } catch (err) {
      fetchTasks(); // Revert on error
    }
  };

  const getDayTasks = (date) => tasks.filter(t => t.scheduled_date.startsWith(date));

  return (
    <div className="flex min-h-screen bg-background text-foreground font-sans">
      <Sidebar />

      <main className="flex-1 ml-16 lg:ml-64 p-8 transition-all duration-300">
        <div className="max-w-7xl mx-auto space-y-8">

          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight text-foreground">Study OS</h1>
              <p className="text-muted-foreground font-medium mt-1">Advanced exam preparation & execution engine.</p>
            </div>

            <div className="flex items-center gap-3 bg-card p-1 rounded-xl border border-border shadow-sm">

              <button
                onClick={() => setIsModalOpen(true)}
                className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-bold text-sm shadow-lg shadow-green-600/20 active:scale-95 transition-all flex items-center gap-2"
              >
                <PlusIcon className="w-5 h-5" />
                <span>Add Mission</span>
              </button>
            </div>
          </div>

          {/* Dashboard Grid (Light Design) */}
          <div className="space-y-6">
            {/* Row 1: Consistency & Calendar */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <ConsistencyCard
                streak={stats.streak}
                activeDays={stats.active_days}
                dailyGoal={{ current: stats.activity_today.questions, target: stats.activity_today.goal_questions }}
              />
              <CalendarWidget
                activeDates={stats.active_dates}
                selectedDate={selectedDate}
                onSelectDate={setSelectedDate}
              />
            </div>

            {/* Row 2: Leaderboard */}
            <div>
              <Leaderboard />
            </div>

            {/* Row 3: Last Week Activity */}
            <div>
              <ActivityChart data={stats.history} />
            </div>
          </div>


        </div>

        {/* Modal */}
        <AnimatePresence>
          {isModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-card w-full max-w-md rounded-2xl shadow-2xl overflow-hidden"
              >
                <div className="p-6 border-b border-border flex justify-between items-center bg-muted/50">
                  <h3 className="text-lg font-bold text-foreground">New Mission</h3>
                  <button onClick={() => setIsModalOpen(false)} className="text-muted-foreground hover:text-foreground"><XMarkIcon className="w-6 h-6" /></button>
                </div>
                <div className="p-6 space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-muted-foreground uppercase mb-1">Title</label>
                    <input
                      value={newTask.title}
                      onChange={e => setNewTask({ ...newTask, title: e.target.value })}
                      className="w-full p-3 bg-muted border border-border rounded-xl font-semibold focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none transition-all"
                      placeholder="e.g. Master Electrostatics"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-muted-foreground uppercase mb-1">Subject</label>
                      <select
                        value={newTask.subject}
                        onChange={e => setNewTask({ ...newTask, subject: e.target.value })}
                        className="w-full p-3 bg-muted border border-border rounded-xl font-medium outline-none"
                      >
                        <option>Physics</option>
                        <option>Chemistry</option>
                        <option>Mathematics</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-muted-foreground uppercase mb-1">Type</label>
                      <select
                        value={newTask.task_type}
                        onChange={e => setNewTask({ ...newTask, task_type: e.target.value })}
                        className="w-full p-3 bg-muted border border-border rounded-xl font-medium outline-none"
                      >
                        <option>Study</option>
                        <option>Practice</option>
                        <option>Test</option>
                        <option>Revision</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-muted-foreground uppercase mb-1">Duration (min)</label>
                      <input
                        type="number"
                        value={newTask.duration}
                        onChange={e => setNewTask({ ...newTask, duration: e.target.value })}
                        className="w-full p-3 bg-muted border border-border rounded-xl font-medium outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-muted-foreground uppercase mb-1">Date</label>
                      <input
                        type="date"
                        value={newTask.date}
                        onChange={e => setNewTask({ ...newTask, date: e.target.value })}
                        className="w-full p-3 bg-muted border border-border rounded-xl font-medium outline-none"
                      />
                    </div>
                  </div>
                </div>
                <div className="p-6 border-t border-border bg-muted/50 flex justify-end gap-3">
                  <button onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-muted-foreground font-bold hover:bg-muted rounded-lg transition-colors">Cancel</button>
                  <button onClick={createTask} className="px-6 py-2 bg-green-600 hover:bg-green-700 text-white font-bold rounded-lg shadow-lg shadow-green-600/20">Create Mission</button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}

// --- Sub Components ---

const CalendarView = ({ selectedDate, onSelectDate, tasks }) => {
  const days = [
    ...Array.from({ length: 4 }).fill(null), // Offset
    ...Array.from({ length: 30 }, (_, i) => {
      const d = new Date(2025, 11, i + 1); // Mock Dec 2025
      const dateStr = d.toISOString().split('T')[0];
      return { day: i + 1, date: dateStr };
    })
  ];

  return (
    <div className="flex flex-col h-full text-foreground">
      <div className="p-6 border-b border-border flex justify-between items-center">
        <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
          <CalendarIcon className="w-5 h-5 text-muted-foreground" /> December 2025
        </h2>
        <div className="flex gap-2">
          <button className="p-1 hover:bg-muted rounded text-muted-foreground hover:text-foreground"><ChevronLeftIcon className="w-5 h-5" /></button>
          <button className="p-1 hover:bg-muted rounded text-muted-foreground hover:text-foreground"><ChevronRightIcon className="w-5 h-5" /></button>
        </div>
      </div>
      <div className="flex-1 p-6">
        <div className="grid grid-cols-7 gap-4 text-center">
          {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, idx) => (
            <div key={idx} className="text-xs font-bold text-muted-foreground mb-2">{d}</div>
          ))}
          {days.map((d, i) => {
            if (!d) return <div key={i} />;
            const isSelected = d.date === selectedDate;
            const dayTasks = tasks.filter(t => t.scheduled_date.startsWith(d.date));
            return (
              <button
                key={i}
                onClick={() => onSelectDate(d.date)}
                className={`aspect-square rounded-xl flex flex-col items-center justify-center relative group transition-all ${isSelected ? 'bg-black text-white shadow-lg shadow-black/20 dark:bg-green-500 dark:shadow-green-500/20' : 'hover:bg-muted text-muted-foreground'}`}
              >
                <span className={`text-sm font-bold ${isSelected ? '' : ''}`}>{d.day}</span>
                <div className="flex gap-1 mt-1 h-1.5">
                  {dayTasks.slice(0, 3).map((t, idx) => (
                    <div key={idx} className={`w-1.5 h-1.5 rounded-full ${t.subject === 'Physics' ? 'bg-blue-500' : t.subject === 'Chemistry' ? 'bg-purple-500' : 'bg-orange-500'}`} />
                  ))}
                </div>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  );
};

const TaskCard = ({ task, onDelete, onStatusChange }) => {
  const isDone = task.status === 'done';
  const colors = {
    Physics: 'bg-blue-50 text-blue-600 border-blue-100',
    Chemistry: 'bg-purple-50 text-purple-600 border-purple-100',
    Mathematics: 'bg-orange-50 text-orange-600 border-orange-100'
  };
  const style = colors[task.subject] || colors.Physics;

  return (
    <motion.div layout id={`task-${task.id}`} className={`group p-4 bg-card rounded-xl border border-border shadow-sm hover:shadow-md transition-all ${isDone ? 'opacity-50' : ''}`}>
      <div className="flex items-start gap-4">
        <button
          onClick={() => onStatusChange(task, isDone ? 'todo' : 'done')}
          className={`mt-1 w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors ${isDone ? 'bg-green-500 border-green-500 text-white' : 'border-neutral-400 text-transparent hover:border-green-500'}`}
        >
          <CheckCircleIcon className="w-3.5 h-3.5" />
        </button>
        <div className="flex-1 min-w-0">
          <h4 className={`text-sm font-bold text-foreground leading-tight mb-2 ${isDone ? 'line-through text-muted-foreground' : ''}`}>{task.title}</h4>
          <div className="flex items-center flex-wrap gap-2">
            <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide border ${style}`}>
              {task.subject}
            </span>
            <span className="flex items-center gap-1 text-[11px] font-semibold text-muted-foreground">
              <ClockIcon className="w-3.5 h-3.5" /> {task.estimated_time}m
            </span>
            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-muted text-muted-foreground">
              {task.task_type}
            </span>
          </div>
        </div>
        <div className="opacity-0 group-hover:opacity-100 transition-opacity flex flex-col gap-1">
          <button onClick={() => onDelete(task.id)} className="p-1.5 hover:bg-red-500/10 text-muted-foreground hover:text-red-500 rounded"><TrashIcon className="w-4 h-4" /></button>
        </div>
      </div>
    </motion.div>
  );
}

// --- TABLE VIEW ---
const TableView = ({ tasks, onDelete, onStatusChange }) => {
  const colors = {
    Physics: 'text-blue-600 bg-blue-50',
    Chemistry: 'text-purple-600 bg-purple-50',
    Mathematics: 'text-orange-600 bg-orange-50'
  };

  return (
    <div className="flex flex-col h-full text-gray-900">
      <div className="p-4 border-b border-gray-100 flex items-center justify-between">
        <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
          <TableCellsIcon className="w-5 h-5 text-gray-400" /> All Tasks
        </h2>
        <span className="text-sm font-medium text-gray-400">{tasks.length} tasks</span>
      </div>
      <div className="flex-1 overflow-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-gray-50 sticky top-0 text-xs font-bold text-gray-500 uppercase tracking-wider">
            <tr>
              <th className="p-4 w-12 text-left"></th>
              <th className="p-4 text-left">Task</th>
              <th className="p-4 text-left">Subject</th>
              <th className="p-4 text-left">Type</th>
              <th className="p-4 text-left">Duration</th>
              <th className="p-4 text-left">Status</th>
              <th className="p-4 w-12 text-left"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {tasks.map(task => {
              const isDone = task.status === 'done';
              return (
                <tr key={task.id} className={`hover:bg-gray-50 transition-colors ${isDone ? 'opacity-50' : ''}`}>
                  <td className="p-4">
                    <button
                      onClick={() => onStatusChange(task, isDone ? 'todo' : 'done')}
                      className={`w-5 h-5 rounded border-2 flex items-center justify-center ${isDone ? 'bg-green-500 border-green-500 text-white' : 'border-gray-300'}`}
                    >
                      {isDone && <CheckCircleIcon className="w-3 h-3" />}
                    </button>
                  </td>
                  <td className={`p-4 font-semibold text-gray-900 ${isDone ? 'line-through text-gray-400' : ''}`}>{task.title}</td>
                  <td className="p-4">
                    <span className={`px-2 py-1 rounded text-xs font-bold ${colors[task.subject] || colors.Physics}`}>{task.subject}</span>
                  </td>
                  <td className="p-4 text-gray-500 font-medium">{task.task_type}</td>
                  <td className="p-4 text-gray-500 font-medium">{task.estimated_time}m</td>
                  <td className="p-4">
                    <span className={`px-2 py-1 rounded text-xs font-bold ${isDone ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-500'}`}>
                      {isDone ? 'Done' : 'Todo'}
                    </span>
                  </td>
                  <td className="p-4">
                    <button onClick={() => onDelete(task.id)} className="p-1 hover:bg-red-50 text-gray-300 hover:text-red-500 rounded"><TrashIcon className="w-4 h-4" /></button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {tasks.length === 0 && (
          <div className="text-center py-16 text-gray-400">No tasks yet. Create your first mission!</div>
        )}
      </div>
    </div>
  );
};

// --- KANBAN VIEW ---
const KanbanView = ({ tasks, onStatusChange, onDelete }) => {
  const columns = [
    { id: 'backlog', label: 'Backlog', color: 'border-gray-300' },
    { id: 'todo', label: 'To Do', color: 'border-blue-400' },
    { id: 'in_progress', label: 'In Progress', color: 'border-yellow-400' },
    { id: 'done', label: 'Done', color: 'border-green-400' }
  ];

  const colors = {
    Physics: 'bg-blue-50 text-blue-600',
    Chemistry: 'bg-purple-50 text-purple-600',
    Mathematics: 'bg-orange-50 text-orange-600'
  };

  return (
    <div className="flex flex-col h-full text-gray-900">
      <div className="p-4 border-b border-gray-100">
        <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
          <ViewColumnsIcon className="w-5 h-5 text-gray-400" /> Kanban Board
        </h2>
      </div>
      <div className="flex-1 overflow-x-auto p-4">
        <div className="flex gap-4 h-full min-w-max">
          {columns.map(col => {
            const colTasks = tasks.filter(t => t.status === col.id);
            return (
              <div key={col.id} className={`w-72 bg-gray-50 rounded-xl p-3 border-t-4 ${col.color} flex flex-col`}>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-bold text-gray-700 text-sm">{col.label}</h3>
                  <span className="text-xs font-bold text-gray-400 bg-white px-2 py-0.5 rounded-full border border-gray-100">{colTasks.length}</span>
                </div>
                <div className="flex-1 space-y-2 overflow-y-auto">
                  {colTasks.map(task => (
                    <div
                      key={task.id}
                      className="bg-white p-3 rounded-lg border border-gray-200 shadow-sm hover:shadow-md transition-shadow cursor-grab"
                    >
                      <h4 className="text-sm font-semibold text-gray-800 mb-2">{task.title}</h4>
                      <div className="flex items-center justify-between">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${colors[task.subject] || colors.Physics}`}>{task.subject}</span>
                        <span className="text-[10px] font-medium text-gray-400">{task.estimated_time}m</span>
                      </div>
                    </div>
                  ))}
                  {colTasks.length === 0 && (
                    <div className="text-center py-8 text-gray-300 text-xs">Drop tasks here</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

// --- ANALYTICS VIEW ---
const AnalyticsView = ({ tasks }) => {
  const totalTasks = tasks.length;
  const doneTasks = tasks.filter(t => t.status === 'done').length;
  const totalTime = tasks.reduce((a, t) => a + (t.estimated_time || 0), 0);
  const doneTime = tasks.filter(t => t.status === 'done').reduce((a, t) => a + (t.estimated_time || 0), 0);

  const subjectStats = ['Physics', 'Chemistry', 'Mathematics'].map(sub => {
    const subTasks = tasks.filter(t => t.subject === sub);
    const subDone = subTasks.filter(t => t.status === 'done').length;
    return { subject: sub, total: subTasks.length, done: subDone, pct: subTasks.length ? Math.round((subDone / subTasks.length) * 100) : 0 };
  });

  const colors = { Physics: 'bg-blue-500', Chemistry: 'bg-purple-500', Mathematics: 'bg-orange-500' };

  return (
    <div className="flex flex-col h-full text-gray-900">
      <div className="p-4 border-b border-gray-100">
        <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
          <ChartBarIcon className="w-5 h-5 text-gray-400" /> Analytics Dashboard
        </h2>
      </div>
      <div className="flex-1 overflow-auto p-6 space-y-6">
        {/* Summary Cards */}
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-gradient-to-br from-green-500 to-emerald-600 text-white p-6 rounded-2xl shadow-lg shadow-green-200">
            <h4 className="text-sm font-medium opacity-90 mb-1">Tasks Completed</h4>
            <div className="text-4xl font-black">{doneTasks} / {totalTasks}</div>
            <div className="text-sm font-medium opacity-90 mt-2">{totalTasks ? Math.round((doneTasks / totalTasks) * 100) : 0}% completion rate</div>
          </div>
          <div className="bg-gradient-to-br from-indigo-500 to-purple-600 text-white p-6 rounded-2xl shadow-lg shadow-indigo-200">
            <h4 className="text-sm font-medium opacity-90 mb-1">Study Time</h4>
            <div className="text-4xl font-black">{(doneTime / 60).toFixed(1)}h</div>
            <div className="text-sm font-medium opacity-90 mt-2">of {(totalTime / 60).toFixed(1)}h planned</div>
          </div>
        </div>

        {/* Subject Breakdown */}
        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
          <h3 className="font-bold text-gray-900 mb-4">Subject Progress</h3>
          <div className="space-y-4">
            {subjectStats.map(s => (
              <div key={s.subject}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="font-semibold text-gray-700">{s.subject}</span>
                  <span className="font-bold text-gray-500">{s.done}/{s.total} ({s.pct}%)</span>
                </div>
                <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
                  <div className={`h-full ${colors[s.subject]} rounded-full transition-all duration-500`} style={{ width: `${s.pct}%` }}></div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Task Type Distribution */}
        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
          <h3 className="font-bold text-gray-900 mb-4">Task Types</h3>
          <div className="flex flex-wrap gap-2">
            {['Study', 'Practice', 'Test', 'Revision'].map(type => {
              const count = tasks.filter(t => t.task_type === type).length;
              return (
                <div key={type} className="px-4 py-2 bg-gray-50 rounded-lg border border-gray-200 text-gray-700">
                  <span className="text-lg font-black">{count}</span>
                  <span className="text-xs font-medium text-gray-400 ml-2">{type}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
