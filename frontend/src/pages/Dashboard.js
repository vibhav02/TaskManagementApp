import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { getTasks, createTask, updateTask, deleteTask } from '../services/taskService';
import TaskCard from '../components/TaskCard';
import TaskForm from '../components/TaskForm';
import io from 'socket.io-client';
import toast from 'react-hot-toast';

const socket = io('http://localhost:5000');

const Dashboard = () => {
  const { user, logout } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    loadTasks();
    socket.on('taskUpdated', (updatedTask) => {
      setTasks(prevTasks => {
        const index = prevTasks.findIndex(t => t._id === updatedTask._id);
        if (index !== -1) {
          const newTasks = [...prevTasks];
          newTasks[index] = updatedTask;
          return newTasks;
        }
        return prevTasks;
      });
      toast.info('Task updated in real-time!');
    });
    return () => socket.off('taskUpdated');
  }, []);

  const loadTasks = async () => {
    try {
      const data = await getTasks();
      setTasks(data.data);
    } catch (error) {
      toast.error('Failed to load tasks');
    }
  };

  const handleCreateTask = async (taskData) => {
    try {
      const data = await createTask(taskData);
      setTasks([data.data, ...tasks]);
      setShowForm(false);
      toast.success('Task created successfully');
      socket.emit('taskUpdate', data.data);
    } catch (error) {
      toast.error('Failed to create task');
    }
  };

  const handleUpdateTask = async (id, taskData) => {
    try {
      const data = await updateTask(id, taskData);
      setTasks(tasks.map(task => task._id === id ? data.data : task));
      setEditingTask(null);
      toast.success('Task updated successfully');
      socket.emit('taskUpdate', data.data);
    } catch (error) {
      toast.error('Failed to update task');
    }
  };

  const handleDeleteTask = async (id) => {
    if (window.confirm('Are you sure you want to delete this task?')) {
      try {
        await deleteTask(id);
        setTasks(tasks.filter(task => task._id !== id));
        toast.success('Task deleted successfully');
      } catch (error) {
        toast.error('Failed to delete task');
      }
    }
  };

  const filteredTasks = tasks.filter(task => {
    if (filter === 'all') return true;
    return task.status === filter;
  });

  const counts = {
    all: tasks.length,
    pending: tasks.filter(t => t.status === 'pending').length,
    'in-progress': tasks.filter(t => t.status === 'in-progress').length,
    completed: tasks.filter(t => t.status === 'completed').length
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <nav className="bg-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <h1 className="text-xl font-bold text-gray-800">Task Manager</h1>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-gray-700">Welcome, {user?.name}</span>
              <button onClick={logout} className="bg-red-500 text-white px-4 py-2 rounded-md hover:bg-red-600 transition">
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6 flex justify-between items-center">
          <button onClick={() => setShowForm(true)} className="bg-blue-500 text-white px-6 py-2 rounded-md hover:bg-blue-600 transition">
            + New Task
          </button>
          
          <div className="flex space-x-2">
            {['all', 'pending', 'in-progress', 'completed'].map(status => (
              <button key={status} onClick={() => setFilter(status)}
                className={`px-4 py-2 rounded-md transition ${
                  filter === status ? 'bg-blue-500 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}>
                {status.charAt(0).toUpperCase() + status.slice(1)} ({counts[status]})
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTasks.map(task => (
            <TaskCard
              key={task._id}
              task={task}
              onEdit={() => setEditingTask(task)}
              onDelete={() => handleDeleteTask(task._id)}
              onStatusChange={(newStatus) => handleUpdateTask(task._id, { status: newStatus })}
            />
          ))}
        </div>

        {filteredTasks.length === 0 && (
          <div className="text-center py-12">
            <p className="text-gray-500 text-lg">No tasks found. Create your first task!</p>
          </div>
        )}

        {(showForm || editingTask) && (
          <TaskForm
            task={editingTask}
            onSubmit={editingTask ? (data) => handleUpdateTask(editingTask._id, data) : handleCreateTask}
            onClose={() => { setShowForm(false); setEditingTask(null); }}
          />
        )}
      </div>
    </div>
  );
};

export default Dashboard;