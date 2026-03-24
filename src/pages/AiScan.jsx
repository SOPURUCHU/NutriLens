import React, { useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import PageTransition from '../components/PageTransition';
import { scanApi, mealsApi } from '../services/api';

function AiScan() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const fileInputRef = useRef(null);
  const [scanState, setScanState] = useState('idle');
  const [imagePreview, setImagePreview] = useState(null);
  const [scanResults, setScanResults] = useState(null);

  const scanMutation = useMutation({
    mutationFn: scanApi.analyzeFood,
    onSuccess: (data) => {
      setScanResults(data);
      setScanState('analyzed');
    },
    onError: () => {
      setScanState('idle');
    },
  });

  const logMealMutation = useMutation({
    mutationFn: mealsApi.addMeal,
    onSuccess: () => {
      queryClient.invalidateQueries(['meals']);
      queryClient.invalidateQueries(['dashboard']);
      setScanState('logged');
      setTimeout(() => navigate('/dashboard'), 800);
    },
  });

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setImagePreview(event.target?.result);
        setScanState('scanning');
        setTimeout(() => {
          scanMutation.mutate({ image: event.target?.result });
        }, 2500);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleLogMeal = () => {
    if (scanResults?.foods && scanResults.foods.length > 0) {
      scanResults.foods.forEach((food, index) => {
        logMealMutation.mutate({
          type: index === 0 ? 'lunch' : 'snack',
          name: food.name,
          description: food.amount,
          calories: food.calories,
          protein: food.protein,
          carbs: food.carbs,
          fat: food.fat,
          logged_at: new Date().toISOString(),
        });
      });
    } else if (scanResults?.totals) {
      logMealMutation.mutate({
        type: 'lunch',
        name: 'Scanned Meal',
        description: 'AI analyzed meal',
        calories: scanResults.totals.calories,
        protein: scanResults.totals.protein,
        carbs: scanResults.totals.carbs,
        fat: scanResults.totals.fat,
        logged_at: new Date().toISOString(),
      });
    }
  };

  const handleRetake = () => {
    setScanState('idle');
    setImagePreview(null);
    setScanResults(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  return (
    <PageTransition className="h-screen">
      <div className="relative flex h-screen w-full flex-col overflow-hidden bg-background-dark text-slate-100 antialiased">
        <div className="absolute inset-0 z-0">
          <div className="h-full w-full bg-cover bg-center" style={{ 
            backgroundImage: imagePreview ? `url('${imagePreview}')` : "url('https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800')" 
          }}>
            <div className="absolute inset-0 bg-black/40"></div>
          </div>
        </div>

        <div className="absolute inset-0 z-10 flex items-center justify-center p-8 pointer-events-none">
          <div className="relative w-full aspect-[3/4] max-w-sm">
            {scanState === 'scanning' && (
              <motion.div
                className="absolute left-0 right-0 h-0.5 bg-primary shadow-[0_0_20px_rgba(23,110,37,0.8)]"
                animate={{ top: ['10%', '90%', '10%'] }}
                transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
              />
            )}
            <motion.div animate={scanState === 'scanning' ? { opacity: [0.5, 1, 0.5] } : { opacity: 1 }} transition={{ duration: 1.5, repeat: scanState === 'scanning' ? Infinity : 0 }} className="absolute top-0 left-0 w-12 h-12 border-t-4 border-l-4 border-primary rounded-tl-xl shadow-[0_0_15px_rgba(23,110,37,0.8)]" />
            <motion.div animate={scanState === 'scanning' ? { opacity: [0.5, 1, 0.5] } : { opacity: 1 }} transition={{ duration: 1.5, repeat: scanState === 'scanning' ? Infinity : 0, delay: 0.2 }} className="absolute top-0 right-0 w-12 h-12 border-t-4 border-r-4 border-primary rounded-tr-xl shadow-[0_0_15px_rgba(23,110,37,0.8)]" />
            <motion.div animate={scanState === 'scanning' ? { opacity: [0.5, 1, 0.5] } : { opacity: 1 }} transition={{ duration: 1.5, repeat: scanState === 'scanning' ? Infinity : 0, delay: 0.4 }} className="absolute bottom-0 left-0 w-12 h-12 border-b-4 border-l-4 border-primary rounded-bl-xl shadow-[0_0_15px_rgba(23,110,37,0.8)]" />
            <motion.div animate={scanState === 'scanning' ? { opacity: [0.5, 1, 0.5] } : { opacity: 1 }} transition={{ duration: 1.5, repeat: scanState === 'scanning' ? Infinity : 0, delay: 0.6 }} className="absolute bottom-0 right-0 w-12 h-12 border-b-4 border-r-4 border-primary rounded-br-xl shadow-[0_0_15px_rgba(23,110,37,0.8)]" />
          </div>
        </div>

        <div className="relative z-20 flex items-center justify-between p-4 pt-12 bg-gradient-to-b from-black/60 to-transparent">
          <Link to="/dashboard" className="flex h-10 w-10 items-center justify-center rounded-full bg-black/20 text-white backdrop-blur-md hover:bg-black/40 transition-colors">
            <span className="material-symbols-outlined">arrow_back</span>
          </Link>
          <h1 className="text-white text-lg font-semibold tracking-tight">AI Food Scanner</h1>
          <motion.button whileTap={{ scale: 0.9 }} onClick={triggerFileInput} className="flex h-10 w-10 items-center justify-center rounded-full bg-black/20 text-white backdrop-blur-md hover:bg-black/40 transition-colors">
            <span className="material-symbols-outlined">flashlight_on</span>
          </motion.button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleFileSelect}
          className="hidden"
        />

        <div className="relative z-20 flex flex-1 flex-col items-center justify-center p-6">
          <AnimatePresence mode="wait">
            {scanState === 'idle' && (
              <motion.div
                key="idle"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="glass-panel w-full max-w-xs rounded-2xl p-5 shadow-2xl text-center"
              >
                <div className="bg-primary/20 p-4 rounded-full w-20 h-20 mx-auto mb-4 flex items-center justify-center">
                  <span className="material-symbols-outlined text-primary text-4xl">photo_camera</span>
                </div>
                <h3 className="text-lg font-bold text-white mb-2">Take a Photo</h3>
                <p className="text-sm text-slate-400 mb-6">Capture your meal and let AI analyze its nutritional content</p>
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  onClick={triggerFileInput}
                  className="w-full h-12 rounded-xl bg-primary text-white font-bold shadow-lg flex items-center justify-center gap-2"
                >
                  <span className="material-symbols-outlined">camera_alt</span>
                  Open Camera
                </motion.button>
              </motion.div>
            )}

            {scanState === 'scanning' && (
              <motion.div
                key="scanning"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="glass-panel w-full max-w-xs rounded-2xl p-5 shadow-2xl"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-2 w-2 rounded-full bg-primary animate-pulse"></div>
                  <p className="text-primary text-sm font-bold uppercase tracking-widest">Scanning food...</p>
                </div>
                <div className="mt-4 flex flex-col items-center gap-2">
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                    className="size-8 border-2 border-primary/20 border-t-primary rounded-full"
                  />
                  <p className="text-xs text-slate-400 mt-2">Hold steady while AI analyzes...</p>
                </div>
              </motion.div>
            )}

            {scanState === 'analyzed' && scanResults && (
              <motion.div
                key="analyzed"
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ type: 'spring', stiffness: 300, damping: 25 }}
                className="glass-panel w-full max-w-xs rounded-2xl p-5 shadow-2xl"
              >
                <div className="flex items-center gap-3 mb-4">
                  <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', delay: 0.2 }} className="flex h-5 w-5 rounded-full bg-primary items-center justify-center">
                    <span className="material-symbols-outlined text-white text-xs">check</span>
                  </motion.div>
                  <p className="text-primary text-sm font-bold uppercase tracking-widest">Food detected</p>
                </div>
                <div className="space-y-3">
                  {scanResults.foods?.map((item, i) => (
                    <motion.div
                      key={item.name}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.3 + i * 0.1 }}
                      className="flex items-center justify-between"
                    >
                      <span className="text-slate-200 text-sm font-medium">{item.name}</span>
                      <span className="text-slate-400 text-xs">{item.amount}</span>
                    </motion.div>
                  ))}
                </div>
                
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.6 }}
                  className="mt-6 pt-4 border-t border-white/10"
                >
                  <div className="flex justify-between items-center">
                    <div className="text-center flex-1 border-r border-white/5">
                      <p className="text-[10px] text-slate-400 uppercase tracking-tighter">Calories</p>
                      <p className="text-sm font-bold text-white">{scanResults.totals?.calories || 0} <span className="text-[10px] font-normal">kcal</span></p>
                    </div>
                    <div className="text-center flex-1 border-r border-white/5">
                      <p className="text-[10px] text-slate-400 uppercase tracking-tighter">Protein</p>
                      <p className="text-sm font-bold text-white">{scanResults.totals?.protein || 0}g</p>
                    </div>
                    <div className="text-center flex-1 border-r border-white/5">
                      <p className="text-[10px] text-slate-400 uppercase tracking-tighter">Carbs</p>
                      <p className="text-sm font-bold text-white">{scanResults.totals?.carbs || 0}g</p>
                    </div>
                    <div className="text-center flex-1">
                      <p className="text-[10px] text-slate-400 uppercase tracking-tighter">Fat</p>
                      <p className="text-sm font-bold text-white">{scanResults.totals?.fat || 0}g</p>
                    </div>
                  </div>
                </motion.div>
              </motion.div>
            )}

            {scanState === 'logged' && (
              <motion.div
                key="logged"
                initial={{ opacity: 0, scale: 0.5 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                className="glass-panel w-full max-w-xs rounded-2xl p-8 shadow-2xl flex flex-col items-center"
              >
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', delay: 0.15 }}
                  className="size-16 rounded-full bg-primary flex items-center justify-center mb-4"
                >
                  <span className="material-symbols-outlined text-white text-3xl">check</span>
                </motion.div>
                <p className="text-lg font-bold text-white">Meal Logged!</p>
                <p className="text-sm text-slate-400 mt-1">{scanResults?.totals?.calories || 0} kcal added to your log</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <AnimatePresence>
          {scanState === 'analyzed' && (
            <motion.div
              initial={{ y: 100 }}
              animate={{ y: 0 }}
              exit={{ y: 100 }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              className="relative z-20 liquid-glass rounded-t-3xl p-6 pb-10 flex flex-col gap-4"
            >
              <div className="flex gap-3">
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  onClick={handleRetake}
                  className="flex-1 h-14 rounded-xl bg-white/5 text-white font-semibold border border-white/10 hover:bg-white/10 transition-all"
                >
                  Retake
                </motion.button>
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  onClick={handleLogMeal}
                  disabled={logMealMutation.isPending}
                  className="flex-[2] h-14 rounded-xl bg-primary text-white font-bold text-lg shadow-[0_0_20px_rgba(23,110,37,0.4)] flex items-center justify-center gap-2 hover:bg-primary/90 transition-all"
                >
                  <span className="material-symbols-outlined">check_circle</span>
                  {logMealMutation.isPending ? 'Logging...' : 'Log Meal'}
                </motion.button>
              </div>
              <button className="text-slate-400 text-sm font-medium text-center hover:text-primary transition-colors">
                Edit Manually
              </button>
              <div className="flex justify-center mt-2">
                <div className="w-12 h-1.5 bg-slate-700/50 rounded-full"></div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </PageTransition>
  );
}

export default AiScan;
