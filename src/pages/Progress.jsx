import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import PageTransition from '../components/PageTransition';
import { progressApi } from '../services/api';

const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: (i) => ({
    opacity: 1, y: 0,
    transition: { delay: i * 0.06, duration: 0.35, ease: [0.25, 0.46, 0.45, 0.94] },
  }),
};

function Progress() {
  const [timeRange, setTimeRange] = useState('weekly');

  const { data: progressData, isLoading } = useQuery({
    queryKey: ['progress', timeRange],
    queryFn: () => progressApi.getData(timeRange),
  });

  const weight = progressData?.current_weight?.toFixed(1) || '0';
  const weightChange = progressData?.weight_change?.toFixed(1) || '0';
  const streak = progressData?.streak_days || 0;
  const avgMacros = progressData?.avg_macros || { protein: 0, carbs: 0, fat: 0 };
  const dailyLogs = progressData?.daily_logs || [];

  const chartPoints = dailyLogs.map((log, i) => {
    const x = (i / Math.max(dailyLogs.length - 1, 1)) * 400;
    const baseWeight = parseFloat(weight) || 70;
    const y = 150 - ((log.current_weight_kg || baseWeight) / 100) * 150;
    return `${x},${y}`;
  }).join(' ');

  const chartPath = chartPoints ? `M${chartPoints.replace(/ /g, ' L')}` : 'M0,120 Q50,110 80,90 T160,70 T240,100 T320,50 T400,60';

  return (
    <PageTransition>
      <div className="min-h-screen pb-24">
        <header className="sticky top-0 z-50 bg-[#040a05]/80 dark:bg-[#040a05]/80 backdrop-blur-md px-4 pt-6 pb-2">
          <div className="flex items-center justify-between mb-6">
            <Link to="/dashboard" className="w-10 h-10 flex items-center justify-start cursor-pointer hover:opacity-80 transition-opacity">
              <span className="material-symbols-outlined text-slate-400">chevron_left</span>
            </Link>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">Progress</h1>
            <motion.button whileTap={{ scale: 0.9 }} className="w-10 h-10 flex items-center justify-end cursor-pointer hover:opacity-80 transition-opacity">
              <span className="material-symbols-outlined text-slate-400">share</span>
            </motion.button>
          </div>
          <div className="flex p-1 bg-primary/10 rounded-xl mb-4 relative">
            <button
              onClick={() => setTimeRange('weekly')}
              className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all relative z-10 ${
                timeRange === 'weekly' ? 'text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Weekly
            </button>
            <button
              onClick={() => setTimeRange('monthly')}
              className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all relative z-10 ${
                timeRange === 'monthly' ? 'text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Monthly
            </button>
            <motion.div
              layout
              transition={{ type: 'spring', stiffness: 400, damping: 30 }}
              className="absolute top-1 bottom-1 w-[calc(50%-4px)] bg-primary rounded-lg shadow-lg"
              style={{ left: timeRange === 'weekly' ? '4px' : 'calc(50% + 0px)' }}
            />
          </div>
        </header>

        <main className="px-4 space-y-6">
          <motion.section custom={0} variants={cardVariants} initial="hidden" animate="visible" className="relative overflow-hidden rounded-xl glass-morphism p-6 glow-accent">
            <div className="relative z-10">
              <div className="flex justify-between items-start mb-2">
                <p className="text-slate-400 text-sm font-medium uppercase tracking-wider">Current Weight</p>
                <motion.span
                  key={timeRange}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="bg-primary px-2 py-1 rounded-full text-[10px] font-bold text-white flex items-center gap-1"
                >
                  <span className="material-symbols-outlined text-xs">trending_down</span>
                  {weightChange} KG {timeRange === 'weekly' ? 'THIS WEEK' : 'THIS MONTH'}
                </motion.span>
              </div>
              <AnimatePresence mode="wait">
                <motion.div key={weight} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="flex items-baseline gap-2">
                  <h2 className="text-4xl font-bold text-slate-900 dark:text-white">{weight}</h2>
                  <span className="text-xl font-medium text-slate-400">kg</span>
                </motion.div>
              </AnimatePresence>
              <p className="text-slate-500 text-xs mt-4 flex items-center gap-1">
                <span className="material-symbols-outlined text-xs">history</span>
                Last updated: Today
              </p>
            </div>
          </motion.section>

          <motion.section custom={1} variants={cardVariants} initial="hidden" animate="visible" className="glass-morphism rounded-xl p-5">
            <h3 className="text-sm font-semibold mb-6 text-slate-300">Weight Trend</h3>
            <div className="h-48 w-full relative">
              <svg className="w-full h-full" viewBox="0 0 400 150" preserveAspectRatio="none">
                <defs>
                  <linearGradient id="chartGradient" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor="#176e25" stopOpacity="0.5"></stop>
                    <stop offset="100%" stopColor="#176e25" stopOpacity="0"></stop>
                  </linearGradient>
                </defs>
                <motion.path
                  d={chartPath}
                  fill="none" stroke="#176e25" strokeLinecap="round" strokeWidth="3"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 1.5, ease: 'easeInOut' }}
                />
                <path d={`${chartPath} V150 H0 Z`} fill="url(#chartGradient)"></path>
              </svg>
              <div className="flex justify-between mt-4">
                {dailyLogs.length > 0 ? dailyLogs.map((log, i) => (
                  <span key={i} className="text-[10px] font-bold text-slate-500">{new Date(log.date).toLocaleDateString('en-US', { weekday: 'short' }).charAt(0)}</span>
                )) : ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
                  <span key={i} className="text-[10px] font-bold text-slate-500">{d}</span>
                ))}
              </div>
            </div>
          </motion.section>

          <section className="grid grid-cols-3 gap-3">
            {[
              { label: 'Protein', avg: `${avgMacros.protein}g`, trend: 'up', pct: '5%', color: 'text-primary' },
              { label: 'Carbs', avg: `${avgMacros.carbs}g`, trend: 'down', pct: '2%', color: 'text-orange-400' },
              { label: 'Fat', avg: `${avgMacros.fat}g`, trend: 'up', pct: '1%', color: 'text-primary' },
            ].map((macro, i) => (
              <motion.div
                key={macro.label} custom={i + 2} variants={cardVariants} initial="hidden" animate="visible"
                whileHover={{ scale: 1.03, y: -2 }}
                className="glass-morphism p-3 rounded-lg text-center cursor-pointer"
              >
                <p className="text-[10px] font-medium text-slate-400 mb-1">{macro.label}</p>
                <AnimatePresence mode="wait">
                  <motion.p key={macro.avg} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-lg font-bold text-slate-900 dark:text-white">{macro.avg}</motion.p>
                </AnimatePresence>
                <p className={`text-[10px] ${macro.color} flex items-center justify-center gap-0.5 mt-1`}>
                  <span className="material-symbols-outlined text-[12px]">{macro.trend === 'up' ? 'arrow_upward' : 'arrow_downward'}</span>
                  {macro.pct}
                </p>
              </motion.div>
            ))}
          </section>

          <motion.section custom={5} variants={cardVariants} initial="hidden" animate="visible" whileHover={{ scale: 1.01 }} className="glass-morphism p-5 rounded-xl border-l-4 border-primary cursor-pointer">
            <div className="flex items-start gap-4">
              <div className="bg-primary/20 p-3 rounded-full shrink-0">
                <span className="material-symbols-outlined text-primary fill-1">local_fire_department</span>
              </div>
              <div className="flex-1">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-1">{streak} Day Streak!</h4>
                <p className="text-xs text-slate-400 leading-relaxed">You've logged all meals for {streak} straight days. Keep it up!</p>
                <div className="mt-4">
                  <div className="flex justify-between text-[10px] mb-1 font-bold">
                    <span className="text-primary">Progress to 30 Days</span>
                    <span className="text-slate-400">{streak}/30</span>
                  </div>
                  <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                    <motion.div
                      className="bg-primary h-full rounded-full shadow-[0_0_8px_rgba(23,110,37,0.5)]"
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min((streak / 30) * 100, 100)}%` }}
                      transition={{ duration: 1, delay: 0.5 }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </motion.section>
        </main>
      </div>
    </PageTransition>
  );
}

export default Progress;
