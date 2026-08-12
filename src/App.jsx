import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import './index.css';

// Import Context
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';

// Import Layout
import Layout from './components/Layout';

// Importing Pages
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Assistant from './pages/Assistant';
import NotesSummarizer from './pages/NotesSummarizer';
import MCQGenerator from './pages/MCQGenerator';
import Planner from './pages/Planner';
import Profile from './pages/Profile';
import Attendance from './pages/Attendance';
import ModelPreview from './pages/ModelPreview';
import Books from './pages/Books';
import FocusMode from './pages/FocusMode';
import RevisionMode from './pages/RevisionMode';
import Analytics from './pages/Analytics';
import Workspace from './pages/Workspace';

import { Toaster } from 'react-hot-toast';

// Protected Route Component
const PrivateRoute = ({ children }) => {
  const { currentUser } = useAuth();
  return currentUser ? <Layout>{children}</Layout> : <Navigate to="/login" replace />;
};

// Public/Auth Entry Component (Redirects to /dashboard if already logged in)
const PublicAuthRoute = () => {
  const { currentUser } = useAuth();
  return currentUser ? <Navigate to="/dashboard" replace /> : <Login />;
};

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <Toaster position="top-center" toastOptions={{ style: { background: '#1e293b', color: '#f8fafc', borderRadius: '12px' } }} />
        <Router>
          <Routes>
            {/* Direct Login Page as Primary Landing & Auth Entrance */}
            <Route path="/" element={<PublicAuthRoute />} />
            <Route path="/login" element={<PublicAuthRoute />} />
            <Route path="/preview" element={<ModelPreview />} />
            
            {/* Protected Routes wrapped in Layout */}
            <Route path="/dashboard" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
            <Route path="/ai" element={<PrivateRoute><Assistant /></PrivateRoute>} />
            <Route path="/library" element={<PrivateRoute><Books /></PrivateRoute>} />
            <Route path="/workspace/:documentId" element={<PrivateRoute><Workspace /></PrivateRoute>} />
            <Route path="/summarizer" element={<PrivateRoute><NotesSummarizer /></PrivateRoute>} />
            <Route path="/mcq" element={<PrivateRoute><MCQGenerator /></PrivateRoute>} />
            <Route path="/planner" element={<PrivateRoute><Planner /></PrivateRoute>} />
            <Route path="/profile" element={<PrivateRoute><Profile /></PrivateRoute>} />
            <Route path="/attendance" element={<PrivateRoute><Attendance /></PrivateRoute>} />
            <Route path="/focus" element={<PrivateRoute><FocusMode /></PrivateRoute>} />
            <Route path="/revision" element={<PrivateRoute><RevisionMode /></PrivateRoute>} />
            <Route path="/analytics" element={<PrivateRoute><Analytics /></PrivateRoute>} />
            
            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Router>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
