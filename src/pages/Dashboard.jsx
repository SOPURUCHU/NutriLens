import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, useInView } from 'framer-motion';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import PageTransition from '../components/PageTransition';
import { dashboardApi, userApi } from '../services/api';

function AnimatedNumber({ value, duration = 800 }) {
  const [display, setDisplay] = useState(0);
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });

  useEffect(() => {
    if (!inView) return;
    const num = parseInt(String(value).replace(/,/g, ''));
    if (isNaN(num)) return;
    let start = 0;
    const step = num / (duration / 16);
    const timer = setInterval(() => {
      start += step;
      if (start >= num) {
        setDisplay(num);
        clearInterval(timer);
      } else {
        setDisplay(Math.floor(start));
      }
    }, 16);
    return () => clearInterval(timer);
  }, [value, duration, inView]);

  return <span ref={ref}>{display.toLocaleString()}</span>;
}

const cardVariants = {
  hidden: { opacity: 0, y: 20, scale: 0.95 },
  visible: (i) => ({
    opacity: 1, y: 0, scale: 1,
    transition: { delay: i * 0.08, duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] },
  }),
};

function Dashboard() {
  const queryClient = useQueryClient();
  const [selectedDate, setSelectedDate] = useState(new Date());
  const waterGoal = 8;

  const dateString = selectedDate.toISOString().split('T')[0];

  const { data: dashboardData, isLoading } = useQuery({
    queryKey: ['dashboard', dateString],
    queryFn: () => dashboardApi.getData(dateString),
  });

  const { data: userData } = useQuery({
    queryKey: ['user'],
    queryFn: () => userApi.getProfile(),
  });

  const waterMutation = useMutation({
    mutationFn: ({ glasses }) => dashboardApi.updateWater(dateString, glasses),
    onSuccess: () => {
      queryClient.invalidateQueries(['dashboard', dateString]);
    },
  });

  const formatDate = (d) => {
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    if (d.toDateString() === today.toDateString()) return 'Today';
    if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
    return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  };

  const prevDay = () => setSelectedDate(prev => { const d = new Date(prev); d.setDate(d.getDate() - 1); return d; });
  const nextDay = () => {
    const tomorrow = new Date(selectedDate);
    tomorrow.setDate(tomorrow.getDate() + 1);
    if (tomorrow <= new Date()) setSelectedDate(tomorrow);
  };

  const [ringOffset, setRingOffset] = useState(490);
  useEffect(() => {
    const timer = setTimeout(() => setRingOffset(196), 300);
    return () => clearInterval(timer);
  }, []);

  const waterRef = useRef(null);
  const scrollToWater = () => waterRef.current?.scrollIntoView({ behavior: 'smooth' });

  const waterGlasses = dashboardData?.water_glasses || 0;
  const dailyGoal = dashboardData?.daily_goal || { calories_target: 2100, protein_target_g: 120, carbs_target_g: 200, fat_target_g: 60 };
  const totals = dashboardData?.totals || { calories: 0, protein: 0, carbs: 0, fat: 0 };
  const meals = dashboardData?.meals || [];
  const user = userData?.user || { name: 'User' };

  const caloriesConsumed = totals.calories || 0;
  const caloriesLeft = (dailyGoal.calories_target || 2100) - caloriesConsumed;
  const proteinCurrent = totals.protein || 0;
  const carbsCurrent = totals.carbs || 0;
  const fatCurrent = totals.fat || 0;

  const handleWaterChange = (delta) => {
    const newValue = Math.max(0, Math.min(waterGoal, waterGlasses + delta));
    waterMutation.mutate({ glasses: newValue });
  };

  return (
    <PageTransition>
      <header className="flex items-center justify-between p-6 pt-12">
        <div className="flex items-center gap-3">
          <div className="size-12 rounded-full border-2 border-primary/30 p-0.5 overflow-hidden">
            <img alt="Profile" className="w-full h-full object-cover rounded-full" src={user?.avatar_url || "https://via.placeholder.com/48"} />
          </div>
          <div>
            <p className="text-slate-400 dark:text-slate-400 text-xs font-medium uppercase tracking-wider">NutriLens AI</p>
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">Good morning, {user?.name?.split(' ')[0] || 'User'}</h2>
          </div>
        </div>
        <motion.button
          whileTap={{ scale: 0.9 }}
          className="size-11 flex items-center justify-center rounded-xl bg-glass-card dark:bg-glass-card border border-primary/20 text-slate-900 dark:text-slate-100"
        >
          <span className="material-symbols-outlined">notifications</span>
        </motion.button>
      </header>

      <div className="flex items-center justify-center gap-4 px-6 pb-2">
        <motion.button whileTap={{ scale: 0.85 }} onClick={prevDay} className="size-8 flex items-center justify-center rounded-full hover:bg-primary/10 transition-colors text-slate-400">
          <span className="material-symbols-outlined text-lg">chevron_left</span>
        </motion.button>
        <span className="text-sm font-semibold text-slate-300 dark:text-slate-300 min-w-[120px] text-center">{formatDate(selectedDate)}</span>
        <motion.button
          whileTap={{ scale: 0.85 }}
          onClick={nextDay}
          className={`size-8 flex items-center justify-center rounded-full hover:bg-primary/10 transition-colors ${
            selectedDate.toDateString() === new Date().toDateString() ? 'text-slate-600 cursor-not-allowed' : 'text-slate-400'
          }`}
          disabled={selectedDate.toDateString() === new Date().toDateString()}
        >
          <span className="material-symbols-outlined text-lg">chevron_right</span>
        </motion.button>
      </div>

      <main className="px-4 space-y-6 pb-24">
        <motion.div
          custom={0} variants={cardVariants} initial="hidden" animate="visible"
          className="glass-morphism rounded-2xl p-6 relative overflow-hidden"
        >
          <div className="absolute -top-10 -right-10 size-32 bg-primary/10 rounded-full blur-3xl"></div>
          <div className="flex flex-col items-center justify-center mb-8">
            <div className="relative size-44 flex items-center justify-center">
              <svg className="size-full transform -rotate-90">
                <circle className="text-primary/10" cx="88" cy="88" fill="transparent" r="78" stroke="currentColor" strokeWidth="12"></circle>
                <circle
                  className="text-primary progress-ring-glow rounded-full"
                  cx="88" cy="88" fill="transparent" r="78"
                  stroke="currentColor"
                  strokeDasharray="490"
                  strokeDashoffset={ringOffset}
                  strokeWidth="12"
                  strokeLinecap="round"
                  style={{ transition: 'stroke-dashoffset 1.2s cubic-bezier(0.4, 0, 0.2, 1)' }}
                ></circle>
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-3xl font-bold text-slate-900 dark:text-white"><AnimatedNumber value={Math.max(0, caloriesLeft)} /></span>
                <span className="text-xs text-slate-400 font-medium">kcal left</span>
              </div>
            </div>
            <p className="mt-4 text-slate-500 dark:text-slate-300 font-medium">Daily Goal: <span className="text-slate-900 dark:text-white">{dailyGoal.calories_target?.toLocaleString() || 2100} kcal</span></p>
          </div>

          <div className="space-y-4">
            {[
              { label: 'Protein', current: proteinCurrent, goal: dailyGoal.protein_target_g || 120, color: 'bg-primary' },
              { label: 'Carbs', current: carbsCurrent, goal: dailyGoal.carbs_target_g || 200, color: 'bg-primary' },
              { label: 'Fat', current: fatCurrent, goal: dailyGoal.fat_target_g || 60, color: 'bg-primary' },
            ].map((macro, i) => (
              <motion.div key={macro.label} custom={i + 1} variants={cardVariants} initial="hidden" animate="visible" className="space-y-1.5">
                <div className="flex justify-between text-xs font-medium uppercase tracking-tighter">
                  <span className="text-slate-400">{macro.label}</span>
                  <span className="text-primary">{macro.current} / {macro.goal}g</span>
                </div>
                <div className="h-2 w-full bg-primary/10 rounded-full overflow-hidden">
                  <motion.div
                    className={`h-full ${macro.color} rounded-full`}
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min((macro.current / macro.goal) * 100, 100)}%` }}
                    transition={{ duration: 0.8, delay: 0.4 + i * 0.15, ease: 'easeOut' }}
                  />
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>

        <div className="flex items-center justify-between gap-3 overflow-x-auto no-scrollbar pb-2">
          <Link to="/scan" className="flex flex-col items-center gap-2 min-w-[80px]">
            <motion.div whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.95 }} className="size-14 rounded-2xl bg-primary flex items-center justify-center liquid-glow cursor-pointer">
              <span className="material-symbols-outlined text-white text-3xl">photo_camera</span>
            </motion.div>
            <span className="text-[10px] font-semibold text-primary uppercase">Scan Food</span>
          </Link>
          <Link to="/log" className="flex flex-col items-center gap-2 min-w-[80px]">
            <motion.div whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.95 }} className="size-14 rounded-2xl bg-glass-card border border-primary/20 flex items-center justify-center hover:bg-primary/10 transition-colors">
              <span className="material-symbols-outlined text-slate-300">search</span>
            </motion.div>
            <span className="text-[10px] font-semibold text-slate-400 uppercase">Search</span>
          </Link>
          <Link to="/log" className="flex flex-col items-center gap-2 min-w-[80px]">
            <motion.div whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.95 }} className="size-14 rounded-2xl bg-glass-card border border-primary/20 flex items-center justify-center hover:bg-primary/10 transition-colors">
              <span className="material-symbols-outlined text-slate-300">barcode_scanner</span>
            </motion.div>
            <span className="text-[10px] font-semibold text-slate-400 uppercase">Barcode</span>
          </Link>
          <button onClick={scrollToWater} className="flex flex-col items-center gap-2 min-w-[80px]">
            <motion.div whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.95 }} className="size-14 rounded-2xl bg-glass-card border border-primary/20 flex items-center justify-center hover:bg-primary/10 transition-colors">
              <span className="material-symbols-outlined text-slate-300">water_drop</span>
            </motion.div>
            <span className="text-[10px] font-semibold text-slate-400 uppercase">Water</span>
          </button>
        </div>

        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Today's Meals</h3>
            <Link to="/log" className="text-primary text-sm font-semibold hover:text-emerald-custom transition-colors">View All</Link>
          </div>

          {meals.length === 0 ? (
            <Link to="/log">
              <motion.div custom={2} variants={cardVariants} initial="hidden" animate="visible" whileHover={{ scale: 1.02 }} className="rounded-2xl border-2 border-dashed border-primary/20 p-4 flex items-center justify-center bg-primary/5 cursor-pointer hover:bg-primary/10 transition-colors">
                <div className="flex items-center gap-2 text-slate-400">
                  <span className="material-symbols-outlined">add_circle</span>
                  <span className="font-semibold text-sm">Add your first meal</span>
                </div>
              </motion.div>
            </Link>
          ) : (
            meals.slice(0, 3).map((meal, i) => (
              <motion.div key={meal.id} custom={i + 2} variants={cardVariants} initial="hidden" animate="visible" whileHover={{ scale: 1.01 }} className="glass-morphism rounded-2xl p-4 flex items-center gap-4 hover:border-primary/40 transition-colors cursor-pointer">
                <div className="size-16 rounded-xl bg-center bg-cover border border-primary/10" style={{ backgroundImage: meal.image_url ? `url('${meal.image_url}')` : "linear-gradient(135deg, #176e25 0%, #2d9c46 100%)" }}>
                  {!meal.image_url && <span className="material-symbols-outlined text-white p-3">restaurant</span>}
                </div>
                <div className="flex-1">
                  <p className="text-xs text-primary font-bold uppercase tracking-widest">{meal.type}</p>
                  <h4 className="font-semibold text-slate-900 dark:text-slate-100">{meal.name}</h4>
                  <p className="text-xs text-slate-400">{meal.description || 'Logged meal'}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-slate-900 dark:text-slate-100">{meal.calories}</p>
                  <p className="text-[10px] text-slate-400 uppercase">kcal</p>
                </div>
              </motion.div>
            ))
          )}

          <Link to="/log">
            <motion.div custom={meals.length + 2} variants={cardVariants} initial="hidden" animate="visible" whileHover={{ scale: 1.02 }} className="rounded-2xl border-2 border-dashed border-primary/20 p-4 flex items-center justify-center bg-primary/5 cursor-pointer hover:bg-primary/10 transition-colors">
              <div className="flex items-center gap-2 text-slate-400">
                <span className="material-symbols-outlined">add_circle</span>
                <span className="font-semibold text-sm">Add Meal</span>
              </div>
            </motion.div>
          </Link>
        </section>

        <motion.div ref={waterRef} custom={meals.length + 3} variants={cardVariants} initial="hidden" animate="visible" className="glass-morphism rounded-2xl p-5 relative overflow-hidden">
          <div className="absolute -bottom-8 -left-8 size-24 bg-blue-500/10 rounded-full blur-2xl"></div>
          <div className="flex items-center justify-between mb-4 relative z-10">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-blue-400">water_drop</span>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Water Intake</h3>
            </div>
            <span className="text-xs text-slate-400 font-medium">{waterGlasses}/{waterGoal} glasses</span>
          </div>

          <div className="flex items-end gap-1.5 mb-4 relative z-10">
            {Array.from({ length: waterGoal }).map((_, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-1">
                <motion.div
                  initial={{ height: 0 }}
                  animate={{ height: 32 }}
                  transition={{ delay: 0.5 + i * 0.05, duration: 0.3 }}
                  className={`w-full rounded-lg transition-all duration-300 ${
                    i < waterGlasses
                      ? 'bg-blue-500/30 border border-blue-400/30'
                      : 'bg-white/5 border border-white/5'
                  }`}
                >
                  {i < waterGlasses && (
                    <div className="w-full h-full rounded-lg bg-gradient-to-t from-blue-500/60 to-blue-400/20 relative overflow-hidden">
                      <div className="absolute bottom-0 left-0 right-0 h-1/2 bg-blue-400/20 rounded-b-lg"></div>
                    </div>
                  )}
                </motion.div>
              </div>
            ))}
          </div>

          <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden mb-4 relative z-10">
            <motion.div
              className="h-full bg-gradient-to-r from-blue-500 to-blue-400 rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${Math.min((waterGlasses / waterGoal) * 100, 100)}%` }}
              transition={{ duration: 0.6, delay: 0.5 }}
            />
          </div>

          <div className="flex items-center gap-3 relative z-10">
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={() => handleWaterChange(-1)}
              className="size-10 flex items-center justify-center rounded-xl bg-white/5 border border-white/10 text-slate-400 hover:bg-white/10 transition-colors"
            >
              <span className="material-symbols-outlined text-lg">remove</span>
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={() => handleWaterChange(1)}
              className="flex-1 h-10 rounded-xl bg-blue-500/20 border border-blue-400/20 text-blue-400 font-semibold text-sm flex items-center justify-center gap-2 hover:bg-blue-500/30 transition-colors"
            >
              <span className="material-symbols-outlined text-lg">add</span>
              Add Glass
            </motion.button>
          </div>
          {waterGlasses >= waterGoal && (
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-xs text-blue-400 font-medium text-center mt-3 relative z-10"
            >Daily goal reached!</motion.p>
          )}
        </motion.div>

        <motion.div custom={meals.length + 4} variants={cardVariants} initial="hidden" animate="visible" className="glass-morphism rounded-2xl p-4 bg-gradient-to-r from-primary/10 to-transparent flex gap-3 items-start">
          <div className="bg-primary/20 p-2 rounded-lg shrink-0">
            <span className="material-symbols-outlined text-primary">auto_awesome</span>
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">AI Insight</p>
            <p className="text-xs text-slate-400 leading-relaxed mt-0.5">You're doing great! To reach your protein goal, consider adding Greek yogurt or a protein shake as a late-night snack.</p>
          </div>
        </motion.div>
      </main>
    </PageTransition>
  );
}

export default Dashboard;
