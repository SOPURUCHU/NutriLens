import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { ThemeProvider } from './context/ThemeContext';
import Landing from './pages/Landing';
import Dashboard from './pages/Dashboard';
import AiScan from './pages/AiScan';
import Progress from './pages/Progress';
import Onboarding from './pages/Onboarding';
import FoodLog from './pages/FoodLog';
import Profile from './pages/Profile';
import BottomNav from './components/BottomNav';

function AnimatedRoutes() {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
        <Routes location={location} key={location.pathname}>
          <Route path="/" element={<Navigate to="/landing" replace />} />
          <Route path="/landing" element={<Landing />} />
          <Route path="/dashboard" element={<><Dashboard /><BottomNav /></>} />
          <Route path="/scan" element={<><AiScan /><BottomNav /></>} />
        <Route path="/progress" element={<><Progress /><BottomNav /></>} />
        <Route path="/onboarding" element={<Onboarding />} />
        <Route path="/log" element={<><FoodLog /><BottomNav /></>} />
        <Route path="/profile" element={<><Profile /><BottomNav /></>} />
      </Routes>
    </AnimatePresence>
  );
}

function App() {
  return (
    <ThemeProvider>
      <Router>
        <div className="bg-background-dark dark:bg-background-dark font-display text-slate-900 dark:text-slate-100 min-h-screen flex flex-col transition-colors duration-500">
          <AnimatedRoutes />
        </div>
      </Router>
    </ThemeProvider>
  );
}

export default App;
