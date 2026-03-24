import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import PageTransition from '../components/PageTransition';
import { mealsApi } from '../services/api';

const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: (i) => ({
    opacity: 1, y: 0,
    transition: { delay: i * 0.06, duration: 0.35, ease: [0.25, 0.46, 0.45, 0.94] },
  }),
};

function FoodLog() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('all');
  const [expandedId, setExpandedId] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newMeal, setNewMeal] = useState({ name: '', calories: '', protein: '', carbs: '', fat: '', type: 'snack' });

  const today = new Date().toISOString().split('T')[0];

  const { data, isLoading } = useQuery({
    queryKey: ['meals', today],
    queryFn: () => mealsApi.getMeals(today),
  });

  const addMealMutation = useMutation({
    mutationFn: mealsApi.addMeal,
    onSuccess: () => {
      queryClient.invalidateQueries(['meals', today]);
      queryClient.invalidateQueries(['dashboard', today]);
      setShowAddModal(false);
      setNewMeal({ name: '', calories: '', protein: '', carbs: '', fat: '', type: 'snack' });
    },
  });

  const deleteMealMutation = useMutation({
    mutationFn: mealsApi.deleteMeal,
    onSuccess: () => {
      queryClient.invalidateQueries(['meals', today]);
      queryClient.invalidateQueries(['dashboard', today]);
    },
  });

  const meals = data?.meals || [];
  const tabs = [
    { key: 'all', label: 'All' },
    { key: 'breakfast', label: 'Breakfast' },
    { key: 'lunch', label: 'Lunch' },
    { key: 'dinner', label: 'Dinner' },
    { key: 'snack', label: 'Snacks' },
  ];

  const filteredMeals = activeTab === 'all' ? meals : meals.filter(m => m.type === activeTab);
  const totalCalories = meals.reduce((sum, m) => sum + (m.calories || 0), 0);

  const handleAddMeal = (e) => {
    e.preventDefault();
    if (!newMeal.name || !newMeal.calories) return;
    addMealMutation.mutate({
      type: newMeal.type,
      name: newMeal.name,
      description: 'Manual entry',
      calories: parseInt(newMeal.calories) || 0,
      protein: parseInt(newMeal.protein) || 0,
      carbs: parseInt(newMeal.carbs) || 0,
      fat: parseInt(newMeal.fat) || 0,
      logged_at: new Date().toISOString(),
    });
  };

  return (
    <PageTransition>
      <div className="min-h-screen pb-24">
        <header className="sticky top-0 z-50 bg-[#040a05]/80 dark:bg-[#040a05]/80 backdrop-blur-md px-4 pt-8 pb-4">
          <div className="flex items-center justify-between mb-4">
            <Link to="/dashboard" className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-white/5 transition-colors">
              <span className="material-symbols-outlined text-slate-400">chevron_left</span>
            </Link>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">Food Log</h1>
            <motion.button whileTap={{ scale: 0.9 }} className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-white/5 transition-colors">
              <span className="material-symbols-outlined text-slate-400">calendar_today</span>
            </motion.button>
          </div>

          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="glass-morphism rounded-2xl p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-400 uppercase tracking-wider font-medium">Today's Total</p>
              <p className="text-2xl font-bold text-slate-900 dark:text-white">{totalCalories} <span className="text-sm font-normal text-slate-400">kcal</span></p>
            </div>
            <div className="flex gap-4">
              <div className="text-center">
                <p className="text-[10px] text-slate-400 uppercase">P</p>
                <p className="text-sm font-bold text-primary">{meals.reduce((s, m) => s + (m.protein_g || 0), 0)}g</p>
              </div>
              <div className="text-center">
                <p className="text-[10px] text-slate-400 uppercase">C</p>
                <p className="text-sm font-bold text-primary">{meals.reduce((s, m) => s + (m.carbs_g || 0), 0)}g</p>
              </div>
              <div className="text-center">
                <p className="text-[10px] text-slate-400 uppercase">F</p>
                <p className="text-sm font-bold text-primary">{meals.reduce((s, m) => s + (m.fat_g || 0), 0)}g</p>
              </div>
            </div>
          </motion.div>

          <div className="flex gap-2 mt-4 overflow-x-auto no-scrollbar">
            {tabs.map(tab => (
              <motion.button
                key={tab.key}
                whileTap={{ scale: 0.95 }}
                onClick={() => setActiveTab(tab.key)}
                className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider whitespace-nowrap transition-all ${
                  activeTab === tab.key
                    ? 'bg-primary text-white shadow-lg'
                    : 'bg-glass-card border border-primary/10 text-slate-400 hover:text-white'
                }`}
              >
                {tab.label}
              </motion.button>
            ))}
          </div>
        </header>

        <main className="px-4 space-y-3 mt-2">
          <AnimatePresence mode="popLayout">
            {filteredMeals.map((meal, i) => (
              <motion.div
                key={meal.id}
                layout
                custom={i}
                variants={cardVariants}
                initial="hidden"
                animate="visible"
                exit={{ opacity: 0, scale: 0.9 }}
                onClick={() => setExpandedId(expandedId === meal.id ? null : meal.id)}
                className="glass-morphism rounded-2xl p-4 hover:border-primary/40 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-4">
                  {meal.image_url ? (
                    <div className="size-16 rounded-xl bg-center bg-cover border border-primary/10 shrink-0"
                      style={{ backgroundImage: `url('${meal.image_url}')` }}
                    />
                  ) : (
                    <div className="size-16 rounded-xl bg-primary/10 border border-primary/10 flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-primary">restaurant</span>
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="text-[10px] text-primary font-bold uppercase tracking-widest">{meal.type}</p>
                      <span className="text-[10px] text-slate-500">• {new Date(meal.logged_at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}</span>
                    </div>
                    <h4 className="font-semibold text-slate-900 dark:text-slate-100 truncate">{meal.name}</h4>
                    <p className="text-xs text-slate-400 truncate">{meal.description || 'Logged meal'}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-bold text-slate-900 dark:text-slate-100">{meal.calories}</p>
                    <p className="text-[10px] text-slate-400 uppercase">kcal</p>
                  </div>
                </div>
                <AnimatePresence>
                  {expandedId === meal.id && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3 }}
                      className="overflow-hidden"
                    >
                      <div className="flex gap-3 mt-3 pt-3 border-t border-white/5">
                        <div className="flex-1">
                          <div className="flex justify-between text-[10px] mb-1">
                            <span className="text-slate-500">Protein</span>
                            <span className="text-slate-400">{meal.protein_g}g</span>
                          </div>
                          <div className="h-1 bg-primary/10 rounded-full overflow-hidden">
                            <motion.div initial={{ width: 0 }} animate={{ width: `${(meal.protein_g / 50) * 100}%` }} transition={{ duration: 0.5 }} className="h-full bg-primary rounded-full" />
                          </div>
                        </div>
                        <div className="flex-1">
                          <div className="flex justify-between text-[10px] mb-1">
                            <span className="text-slate-500">Carbs</span>
                            <span className="text-slate-400">{meal.carbs_g}g</span>
                          </div>
                          <div className="h-1 bg-primary/10 rounded-full overflow-hidden">
                            <motion.div initial={{ width: 0 }} animate={{ width: `${(meal.carbs_g / 70) * 100}%` }} transition={{ duration: 0.5 }} className="h-full bg-orange-500 rounded-full" />
                          </div>
                        </div>
                        <div className="flex-1">
                          <div className="flex justify-between text-[10px] mb-1">
                            <span className="text-slate-500">Fat</span>
                            <span className="text-slate-400">{meal.fat_g}g</span>
                          </div>
                          <div className="h-1 bg-primary/10 rounded-full overflow-hidden">
                            <motion.div initial={{ width: 0 }} animate={{ width: `${(meal.fat_g / 30) * 100}%` }} transition={{ duration: 0.5 }} className="h-full bg-yellow-500 rounded-full" />
                          </div>
                        </div>
                      </div>
                      <button
                        onClick={(e) => { e.stopPropagation(); deleteMealMutation.mutate(meal.id); }}
                        className="mt-3 text-xs text-red-400 hover:text-red-300 transition-colors"
                      >
                        Delete meal
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            ))}
          </AnimatePresence>

          <motion.div
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setShowAddModal(true)}
            className="rounded-2xl border-2 border-dashed border-primary/20 p-4 flex items-center justify-center bg-primary/5 cursor-pointer hover:bg-primary/10 transition-colors"
          >
            <div className="flex items-center gap-2 text-slate-400">
              <span className="material-symbols-outlined">add_circle</span>
              <span className="font-semibold text-sm">Add Meal</span>
            </div>
          </motion.div>
        </main>

        <div className="fixed bottom-20 right-4 flex flex-col gap-3 z-40">
          <Link to="/scan">
            <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} className="size-14 rounded-full bg-primary flex items-center justify-center shadow-lg liquid-glow">
              <span className="material-symbols-outlined text-white text-2xl">photo_camera</span>
            </motion.div>
          </Link>
        </div>

        <AnimatePresence>
          {showAddModal && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
                onClick={() => setShowAddModal(false)}
              />
              <motion.div
                initial={{ opacity: 0, y: 100, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 100, scale: 0.95 }}
                transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                className="fixed bottom-0 left-0 right-0 z-50 glass-morphism rounded-t-3xl p-6 pb-10 max-h-[85vh] overflow-y-auto"
              >
                <div className="flex justify-center mb-4">
                  <div className="w-12 h-1.5 bg-white/20 rounded-full" />
                </div>
                <h2 className="text-lg font-bold text-white mb-6">Add Meal Manually</h2>
                <form onSubmit={handleAddMeal} className="space-y-4">
                  <div className="flex gap-2">
                    {['breakfast', 'lunch', 'dinner', 'snack'].map(t => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setNewMeal(m => ({ ...m, type: t }))}
                        className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all ${
                          newMeal.type === t ? 'bg-primary text-white' : 'bg-white/5 text-slate-400 border border-white/10'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">Food Name</label>
                    <input
                      type="text"
                      value={newMeal.name}
                      onChange={e => setNewMeal(m => ({ ...m, name: e.target.value }))}
                      placeholder="e.g. Grilled Chicken Salad"
                      className="w-full mt-1 p-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/20 outline-none focus:border-primary transition-colors text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">Calories</label>
                      <input
                        type="number"
                        value={newMeal.calories}
                        onChange={e => setNewMeal(m => ({ ...m, calories: e.target.value }))}
                        placeholder="350"
                        className="w-full mt-1 p-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/20 outline-none focus:border-primary transition-colors text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">Protein (g)</label>
                      <input
                        type="number"
                        value={newMeal.protein}
                        onChange={e => setNewMeal(m => ({ ...m, protein: e.target.value }))}
                        placeholder="25"
                        className="w-full mt-1 p-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/20 outline-none focus:border-primary transition-colors text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">Carbs (g)</label>
                      <input
                        type="number"
                        value={newMeal.carbs}
                        onChange={e => setNewMeal(m => ({ ...m, carbs: e.target.value }))}
                        placeholder="40"
                        className="w-full mt-1 p-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/20 outline-none focus:border-primary transition-colors text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">Fat (g)</label>
                      <input
                        type="number"
                        value={newMeal.fat}
                        onChange={e => setNewMeal(m => ({ ...m, fat: e.target.value }))}
                        placeholder="12"
                        className="w-full mt-1 p-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/20 outline-none focus:border-primary transition-colors text-sm"
                      />
                    </div>
                  </div>
                  <div className="flex gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowAddModal(false)}
                      className="flex-1 h-12 rounded-xl bg-white/5 text-slate-400 font-semibold border border-white/10 hover:bg-white/10 transition-all"
                    >
                      Cancel
                    </button>
                    <motion.button
                      whileTap={{ scale: 0.95 }}
                      type="submit"
                      disabled={addMealMutation.isPending}
                      className="flex-[2] h-12 rounded-xl bg-primary text-white font-bold shadow-lg hover:bg-primary/90 transition-all flex items-center justify-center gap-2"
                    >
                      <span className="material-symbols-outlined text-lg">check_circle</span>
                      {addMealMutation.isPending ? 'Adding...' : 'Log Meal'}
                    </motion.button>
                  </div>
                </form>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>
    </PageTransition>
  );
}

export default FoodLog;
