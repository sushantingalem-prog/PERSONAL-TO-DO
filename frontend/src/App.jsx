import { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import Dashboard from './pages/Dashboard';
import Login from './pages/Login';
import Profile from './pages/Profile';
import Register from './pages/Register';

function readStoredUserName() {
  try {
    const raw = localStorage.getItem('user');
    return raw ? JSON.parse(raw).name || '' : '';
  } catch {
    return '';
  }
}

function AppRoutes() {
  const [darkMode, setDarkMode] = useState(
    () => localStorage.getItem('theme') === 'dark'
  );
  const [userName, setUserName] = useState(readStoredUserName);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', darkMode ? 'dark' : 'light');
    localStorage.setItem('theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  function toggleDarkMode() {
    setDarkMode((prev) => !prev);
  }

  return (
    <Routes>
      <Route
        path="/login"
        element={
          <Login
            darkMode={darkMode}
            onToggleDarkMode={toggleDarkMode}
            onUserUpdate={setUserName}
          />
        }
      />
      <Route
        path="/register"
        element={
          <Register
            darkMode={darkMode}
            onToggleDarkMode={toggleDarkMode}
            onUserUpdate={setUserName}
          />
        }
      />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Dashboard
              darkMode={darkMode}
              onToggleDarkMode={toggleDarkMode}
              userName={userName}
            />
          </ProtectedRoute>
        }
      />
      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <Profile
              darkMode={darkMode}
              onToggleDarkMode={toggleDarkMode}
              userName={userName}
              onUserUpdate={setUserName}
            />
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}

export default App;
