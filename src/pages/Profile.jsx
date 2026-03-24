import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTheme } from '../context/ThemeContext';
import PageTransition from '../components/PageTransition';
import { userApi } from '../services/api';

const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: (i) => ({
    opacity: 1, y: 0,
    transition: { delay: i * 0.06, duration: 0.35, ease: [0.25, 0.46, 0.45, 0.94] },
  }),
};

function Profile() {
  const { theme, toggleTheme } = useTheme();
  const queryClient = useQueryClient();
  const isDarkMode = theme === 'dark';
  const [notifications, setNotifications] = useState(true);

  const { data, isLoading } = useQuery({
    queryKey: ['user'],
    queryFn: () => userApi.getProfile(),
  });

  const user = data?.user;
  const dailyGoal = user?.daily_goal || {};

  const menuItems = [
    { icon: 'person', label: 'Personal Information', subtitle: user ? `${user.name || 'User'}, ${user.age || 28} years` : 'Name, age, height, weight' },
    { icon: 'flag', label: 'Goals & Targets', subtitle: `${dailyGoal.calories_target || 2100} kcal daily target` },
    { icon: 'restaurant_menu', label: 'Diet Preferences', subtitle: (user?.diet_preferences || ['Standard']).join(', ') },
    { icon: 'fitness_center', label: 'Activity Level', subtitle: (user?.activity_level || 'moderate').replace(/^\w/, c => c.toUpperCase()) },
    { icon: 'bar_chart', label: 'Nutrition Plan', subtitle: `P: ${dailyGoal.protein_target_g || 120}g / C: ${dailyGoal.carbs_target_g || 200}g / F: ${dailyGoal.fat_target_g || 60}g` },
  ];

  const appSettings = [
    { icon: 'language', label: 'Language', subtitle: 'English' },
    { icon: 'help', label: 'Help & Support', subtitle: 'FAQ, contact us' },
    { icon: 'privacy_tip', label: 'Privacy Policy', subtitle: '' },
    { icon: 'info', label: 'About NutriLens', subtitle: 'v1.0.0' },
  ];

  const handleLogout = () => {
    localStorage.removeItem('nutrilens_user_id');
    window.location.href = '/';
  };

  return (
    <PageTransition>
      <div className="min-h-screen pb-24">
        <header className="px-4 pt-8 pb-6">
          <h1 className="text-xl font-bold tracking-tight text-center text-slate-900 dark:text-white">Profile</h1>
        </header>

        <main className="px-4 space-y-6">
          <motion.div custom={0} variants={cardVariants} initial="hidden" animate="visible" className="glass-morphism rounded-2xl p-6 relative overflow-hidden">
            <div className="absolute -top-10 -right-10 size-32 bg-primary/10 rounded-full blur-3xl"></div>
            <div className="flex items-center gap-4 relative z-10">
              <div className="size-20 rounded-full border-2 border-primary/30 p-0.5 overflow-hidden shrink-0">
                <img
                  alt="Profile"
                  className="w-full h-full object-cover rounded-full"
                  src={user?.avatar_url || "https://via.placeholder.com/80"}
                />
              </div>
              <div className="flex-1">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">{user?.name || 'User'}</h2>
                <p className="text-sm text-slate-400">{user?.email || 'user@nutrilens.app'}</p>
                <div className="flex items-center gap-1 mt-1">
                  <span className="material-symbols-outlined text-primary text-sm fill-1">local_fire_department</span>
                  <p className="text-xs text-primary font-semibold">{user?.streak_days || 0}-day streak</p>
                </div>
              </div>
              <motion.button whileTap={{ scale: 0.9 }} className="size-10 flex items-center justify-center rounded-xl bg-glass-card border border-primary/20 hover:bg-primary/10 transition-colors">
                <span className="material-symbols-outlined text-slate-300 text-lg">edit</span>
              </motion.button>
            </div>

            <div className="grid grid-cols-3 gap-3 mt-5 pt-5 border-t border-white/5 relative z-10">
              <div className="text-center">
                <p className="text-[10px] text-slate-400 uppercase tracking-wider">Height</p>
                <p className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">{user?.height_cm || 175}cm</p>
              </div>
              <div className="text-center">
                <p className="text-[10px] text-slate-400 uppercase tracking-wider">Weight</p>
                <p className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">{user?.weight_kg || 78} kg</p>
              </div>
              <div className="text-center">
                <p className="text-[10px] text-slate-400 uppercase tracking-wider">Goal</p>
                <p className="text-sm font-bold text-primary mt-0.5">{(user?.goal || 'lose').replace(/^\w/, c => c.toUpperCase())}</p>
              </div>
            </div>
          </motion.div>

          <motion.div custom={1} variants={cardVariants} initial="hidden" animate="visible" className="glass-morphism rounded-2xl overflow-hidden">
            <div className="p-4 flex items-center justify-between border-b border-white/5">
              <div className="flex items-center gap-3">
                <motion.div
                  animate={{ rotate: isDarkMode ? 0 : 180 }}
                  transition={{ duration: 0.5, type: 'spring' }}
                  className="size-10 rounded-xl bg-primary/10 flex items-center justify-center"
                >
                  <span className="material-symbols-outlined text-primary">{isDarkMode ? 'dark_mode' : 'light_mode'}</span>
                </motion.div>
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">Dark Mode</p>
                  <p className="text-xs text-slate-400">{isDarkMode ? 'On' : 'Off'}</p>
                </div>
              </div>
              <motion.button
                whileTap={{ scale: 0.9 }}
                onClick={toggleTheme}
                className={`w-12 h-7 rounded-full p-1 transition-colors duration-300 ${isDarkMode ? 'bg-primary' : 'bg-slate-400'}`}
              >
                <motion.div
                  layout
                  transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                  className={`size-5 bg-white rounded-full shadow-md ${isDarkMode ? 'ml-5' : 'ml-0'}`}
                />
              </motion.button>
            </div>
            <div className="p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="size-10 rounded-xl bg-primary/10 flex items-center justify-center">
                  <span className="material-symbols-outlined text-primary">notifications</span>
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">Notifications</p>
                  <p className="text-xs text-slate-400">Meal reminders & tips</p>
                </div>
              </div>
              <motion.button
                whileTap={{ scale: 0.9 }}
                onClick={() => setNotifications(!notifications)}
                className={`w-12 h-7 rounded-full p-1 transition-colors duration-300 ${notifications ? 'bg-primary' : 'bg-slate-600'}`}
              >
                <motion.div
                  layout
                  transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                  className={`size-5 bg-white rounded-full shadow-md ${notifications ? 'ml-5' : 'ml-0'}`}
                />
              </motion.button>
            </div>
          </motion.div>

          <motion.div custom={2} variants={cardVariants} initial="hidden" animate="visible">
            <h3 className="text-xs text-slate-400 uppercase tracking-widest font-bold px-1 mb-3">Health & Nutrition</h3>
            <div className="glass-morphism rounded-2xl overflow-hidden">
              {menuItems.map((item, index) => (
                <motion.button
                  key={item.label}
                  whileTap={{ scale: 0.98, backgroundColor: 'rgba(255,255,255,0.05)' }}
                  className={`w-full p-4 flex items-center gap-3 hover:bg-white/5 transition-colors text-left ${
                    index < menuItems.length - 1 ? 'border-b border-white/5' : ''
                  }`}
                >
                  <div className="size-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-primary text-lg">{item.icon}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{item.label}</p>
                    {item.subtitle && <p className="text-xs text-slate-400 truncate">{item.subtitle}</p>}
                  </div>
                  <span className="material-symbols-outlined text-slate-500 text-lg">chevron_right</span>
                </motion.button>
              ))}
            </div>
          </motion.div>

          <motion.div custom={3} variants={cardVariants} initial="hidden" animate="visible">
            <h3 className="text-xs text-slate-400 uppercase tracking-widest font-bold px-1 mb-3">App Settings</h3>
            <div className="glass-morphism rounded-2xl overflow-hidden">
              {appSettings.map((item, index) => (
                <motion.button
                  key={item.label}
                  whileTap={{ scale: 0.98 }}
                  className={`w-full p-4 flex items-center gap-3 hover:bg-white/5 transition-colors text-left ${
                    index < appSettings.length - 1 ? 'border-b border-white/5' : ''
                  }`}
                >
                  <div className="size-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-primary text-lg">{item.icon}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{item.label}</p>
                    {item.subtitle && <p className="text-xs text-slate-400 truncate">{item.subtitle}</p>}
                  </div>
                  <span className="material-symbols-outlined text-slate-500 text-lg">chevron_right</span>
                </motion.button>
              ))}
            </div>
          </motion.div>

          <motion.button whileTap={{ scale: 0.97 }} onClick={handleLogout} className="w-full p-4 glass-morphism rounded-2xl flex items-center justify-center gap-2 text-red-400 hover:bg-red-500/10 transition-colors font-semibold">
            <span className="material-symbols-outlined">logout</span>
            Sign Out
          </motion.button>

          <p className="text-center text-xs text-slate-500 pb-4">NutriLens AI • v1.0.0 • Member since {user?.created_at ? new Date(user.created_at).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }) : 'Jan 2026'}</p>
        </main>
      </div>
    </PageTransition>
  );
}

export default Profile;
