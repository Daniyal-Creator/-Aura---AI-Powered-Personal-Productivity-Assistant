'use client';

import { useState, useEffect } from 'react';
import { useAuthStore } from '@/store/authStore';
import { apiGet } from '@/utils/api';
import { useRouter } from 'next/navigation';

interface Task {
  id: string;
  title: string;
  description?: string;
  status: 'todo' | 'in_progress' | 'done';
  priorityScore?: number;
  dueDate?: string;
  createdAt: string;
  updatedAt: string;
}

interface Note {
  id: string;
  title?: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

interface Meeting {
  id: string;
  title: string;
  startTime: string;
  endTime: string;
  source: 'upload' | 'google_meet' | 'zoom';
  createdAt: string;
}

export default function Dashboard() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('tasks');
  
  const { user, isAuthenticated } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/auth/login');
      return;
    }

    const fetchDashboardData = async () => {
      try {
        setIsLoading(true);
        
        // Fetch today's tasks
        const tasksResponse = await apiGet('/tasks/today/list');
        if (tasksResponse.data) {
          setTasks(tasksResponse.data.tasks);
        }
        
        // Fetch recent notes
        const notesResponse = await apiGet('/notes?limit=5');
        if (notesResponse.data) {
          setNotes(notesResponse.data.notes);
        }
        
        // Fetch today's meetings
        const meetingsResponse = await apiGet('/meetings');
        if (meetingsResponse.data) {
          setMeetings(meetingsResponse.data.meetings);
        }
      } catch (error) {
        console.error('Failed to fetch dashboard data:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchDashboardData();
  }, [isAuthenticated, router]);

  const getPriorityColor = (score?: number) => {
    if (!score) return 'border-gray-300';
    if (score >= 0.7) return 'border-red-500';
    if (score >= 0.4) return 'border-yellow-500';
    return 'border-green-500';
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="bg-white dark:bg-gray-800 shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="py-6">
            <div className="flex items-center justify-between">
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                Welcome back, {user?.name || user?.email}
              </h1>
              <div className="flex items-center space-x-4">
                <button className="bg-primary text-white px-4 py-2 rounded-md hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary">
                  + New Task
                </button>
                <button className="bg-secondary text-secondary-foreground px-4 py-2 rounded-md hover:bg-secondary/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-secondary">
                  + New Note
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="bg-white dark:bg-gray-800 shadow rounded-lg">
          <div className="border-b border-gray-200 dark:border-gray-700">
            <nav className="-mb-px flex space-x-8">
              {['tasks', 'notes', 'meetings'].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`py-4 px-1 border-b-2 font-medium text-sm ${
                    activeTab === tab
                      ? 'border-primary text-primary'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
                  }`}
                >
                  {tab.charAt(0).toUpperCase() + tab.slice(1)}
                </button>
              ))}
            </nav>
          </div>

          <div className="p-6">
            {activeTab === 'tasks' && (
              <div className="space-y-4">
                <h2 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Today's Tasks</h2>
                {tasks.length === 0 ? (
                  <p className="text-gray-500 dark:text-gray-400">No tasks for today. Create one to get started!</p>
                ) : (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {tasks.map((task) => (
                      <div
                        key={task.id}
                        className={`task-card border-l-4 ${getPriorityColor(task.priorityScore)} bg-white dark:bg-gray-800 p-4 rounded-md shadow`}
                      >
                        <div className="flex items-start justify-between">
                          <h3 className="text-lg font-medium text-gray-900 dark:text-white">{task.title}</h3>
                          <span className={`px-2 py-1 text-xs rounded-full ${
                            task.status === 'done' 
                              ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                              : task.status === 'in_progress'
                              ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
                              : 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200'
                          }`}>
                            {task.status.replace('_', ' ')}
                          </span>
                        </div>
                        {task.description && (
                          <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">{task.description}</p>
                        )}
                        {task.dueDate && (
                          <p className="mt-2 text-xs text-gray-500 dark:text-gray-500">
                            Due: {formatDate(task.dueDate)}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'notes' && (
              <div className="space-y-4">
                <h2 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Recent Notes</h2>
                {notes.length === 0 ? (
                  <p className="text-gray-500 dark:text-gray-400">No notes yet. Create one to get started!</p>
                ) : (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {notes.map((note) => (
                      <div
                        key={note.id}
                        className="bg-white dark:bg-gray-800 p-4 rounded-md shadow hover:shadow-md transition-shadow"
                      >
                        <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                          {note.title || 'Untitled Note'}
                        </h3>
                        <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-3">
                          {note.content}
                        </p>
                        <p className="mt-2 text-xs text-gray-500 dark:text-gray-500">
                          {formatDate(note.createdAt)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'meetings' && (
              <div className="space-y-4">
                <h2 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Today's Meetings</h2>
                {meetings.length === 0 ? (
                  <p className="text-gray-500 dark:text-gray-400">No meetings scheduled for today.</p>
                ) : (
                  <div className="space-y-4">
                    {meetings.map((meeting) => (
                      <div
                        key={meeting.id}
                        className={`meeting-${meeting.source === 'upload' ? 'completed' : 'upcoming'} border-l-4 p-4 rounded-md`}
                      >
                        <div className="flex items-start justify-between">
                          <h3 className="text-lg font-medium text-gray-900 dark:text-white">{meeting.title}</h3>
                          <span className="px-2 py-1 text-xs rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                            {meeting.source.replace('_', ' ')}
                          </span>
                        </div>
                        <div className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                          {formatDate(meeting.startTime)} - {formatDate(meeting.endTime)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}