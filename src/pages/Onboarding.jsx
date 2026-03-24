import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useMutation } from '@tanstack/react-query';
import PageTransition from '../components/PageTransition';
import { authApi } from '../services/api';

const steps = [
  {
    id: 'goal',
    title: 'What is your primary goal?',
    subtitle: "We'll personalize your NutriLens experience.",
    type: 'cards',
    options: [
      { key: 'lose', icon: 'local_fire_department', label: 'Lose Weight' },
      { key: 'maintain', icon: 'balance', label: 'Maintain Weight' },
      { key: 'gain', icon: 'fitness_center', label: 'Gain Muscle' },
    ],
  },
  {
    id: 'gender',
    title: 'What is your gender?',
    subtitle: 'This helps us calculate your daily needs.',
    type: 'cards',
    options: [
      { key: 'male', icon: 'male', label: 'Male' },
      { key: 'female', icon: 'female', label: 'Female' },
      { key: 'other', icon: 'transgender', label: 'Other' },
    ],
  },
  {
    id: 'age',
    title: 'How old are you?',
    subtitle: 'Your age affects your metabolic rate.',
    type: 'number',
    unit: 'years',
    placeholder: '28',
    min: 13,
    max: 100,
  },
  {
    id: 'height',
    title: "What's your height?",
    subtitle: 'Used for BMI and calorie calculations.',
    type: 'number',
    unit: 'cm',
    placeholder: '175',
    min: 100,
    max: 250,
  },
  {
    id: 'weight',
    title: "What's your current weight?",
    subtitle: "We'll track your progress from here.",
    type: 'number',
    unit: 'kg',
    placeholder: '78',
    min: 30,
    max: 300,
  },
  {
    id: 'targetWeight',
    title: "What's your target weight?",
    subtitle: "We'll create a realistic timeline for you.",
    type: 'number',
    unit: 'kg',
    placeholder: '72',
    min: 30,
    max: 300,
  },
  {
    id: 'activity',
    title: "What's your activity level?",
    subtitle: 'This adjusts your daily calorie budget.',
    type: 'cards',
    options: [
      { key: 'sedentary', icon: 'weekend', label: 'Sedentary' },
      { key: 'light', icon: 'directions_walk', label: 'Lightly Active' },
      { key: 'moderate', icon: 'directions_run', label: 'Moderately Active' },
      { key: 'very', icon: 'sprint', label: 'Very Active' },
      { key: 'athlete', icon: 'exercise', label: 'Athlete' },
    ],
  },
  {
    id: 'diet',
    title: 'Any diet preferences?',
    subtitle: 'Select all that apply.',
    type: 'multi',
    options: [
      { key: 'standard', icon: 'restaurant', label: 'Standard' },
      { key: 'keto', icon: 'egg_alt', label: 'Keto' },
      { key: 'vegetarian', icon: 'eco', label: 'Vegetarian' },
      { key: 'vegan', icon: 'spa', label: 'Vegan' },
      { key: 'paleo', icon: 'set_meal', label: 'Paleo' },
      { key: 'mediterranean', icon: 'lunch_dining', label: 'Mediterranean' },
    ],
  },
  {
    id: 'allergies',
    title: 'Any food allergies?',
    subtitle: "We'll filter those out of recommendations.",
    type: 'multi',
    options: [
      { key: 'none', icon: 'check_circle', label: 'None' },
      { key: 'dairy', icon: 'icecream', label: 'Dairy' },
      { key: 'gluten', icon: 'bakery_dining', label: 'Gluten' },
      { key: 'nuts', icon: 'psychiatry', label: 'Nuts' },
      { key: 'shellfish', icon: 'set_meal', label: 'Shellfish' },
      { key: 'soy', icon: 'grass', label: 'Soy' },
    ],
  },
  {
    id: 'plan',
    title: 'Your Personalized Plan',
    subtitle: 'Based on your inputs, here\'s what we recommend.',
    type: 'summary',
  },
];

const slideVariants = {
  enter: (dir) => ({ x: dir > 0 ? 200 : -200, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (dir) => ({ x: dir > 0 ? -200 : 200, opacity: 0 }),
};

function Onboarding() {
  const [currentStep, setCurrentStep] = useState(0);
  const [direction, setDirection] = useState(1);
  const [answers, setAnswers] = useState({
    goal: '',
    gender: '',
    age: '',
    height: '',
    weight: '',
    targetWeight: '',
    activity: '',
    diet: [],
    allergies: [],
  });
  const navigate = useNavigate();

  const onboardMutation = useMutation({
    mutationFn: authApi.onboard,
    onSuccess: () => {
      navigate('/dashboard');
    },
    onError: (error) => {
      console.error('Onboard failed:', error);
      navigate('/dashboard');
    },
  });

  const step = steps[currentStep];
  const totalSteps = steps.length;
  const progress = ((currentStep + 1) / totalSteps) * 100;

  const setAnswer = (key, value) => {
    setAnswers(prev => ({ ...prev, [key]: value }));
  };

  const toggleMulti = (key, value) => {
    if (key === 'allergies' && value === 'none') {
      setAnswers(prev => ({ ...prev, [key]: ['none'] }));
    } else {
      setAnswers(prev => {
        let arr = prev[key] || [];
        arr = arr.filter(v => v !== 'none');
        return {
          ...prev,
          [key]: arr.includes(value) ? arr.filter(v => v !== value) : [...arr, value],
        };
      });
    }
  };

  const canContinue = () => {
    const val = answers[step.id];
    if (step.type === 'cards') return !!val;
    if (step.type === 'number') return val !== '' && !isNaN(val);
    if (step.type === 'multi') return true;
    return true;
  };

  const handleNext = () => {
    if (currentStep < totalSteps - 1) {
      setDirection(1);
      setCurrentStep(currentStep + 1);
    } else {
      onboardMutation.mutate(answers);
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setDirection(-1);
      setCurrentStep(currentStep - 1);
    }
  };

  const calcPlan = () => {
    const weight = parseFloat(answers.weight) || 78;
    const height = parseFloat(answers.height) || 175;
    const age = parseInt(answers.age) || 28;
    const isMale = answers.gender !== 'female';
    let bmr = isMale
      ? 10 * weight + 6.25 * height - 5 * age + 5
      : 10 * weight + 6.25 * height - 5 * age - 161;
    const activityMultipliers = { sedentary: 1.2, light: 1.375, moderate: 1.55, very: 1.725, athlete: 1.9 };
    const tdee = Math.round(bmr * (activityMultipliers[answers.activity] || 1.55));
    const goalAdjust = answers.goal === 'lose' ? -500 : answers.goal === 'gain' ? 300 : 0;
    const calories = Math.round(tdee + goalAdjust);
    const protein = Math.round(weight * 1.6);
    const fat = Math.round((calories * 0.25) / 9);
    const carbs = Math.round((calories - protein * 4 - fat * 9) / 4);
    return { calories, protein, carbs, fat };
  };

  return (
    <PageTransition>
      <div className="bg-background-dark font-display text-slate-100 min-h-screen flex flex-col">
        <div className="relative flex h-full min-h-screen w-full flex-col bg-background-dark overflow-x-hidden max-w-[430px] mx-auto shadow-2xl">
          <header className="flex items-center justify-between p-6 pb-2 pt-8">
            {currentStep > 0 ? (
              <motion.button whileTap={{ scale: 0.85 }} onClick={handleBack} className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-white/5 transition-colors">
                <span className="material-symbols-outlined text-slate-400">arrow_back</span>
              </motion.button>
            ) : (
              <div className="w-10" />
            )}
            <Link to="/dashboard" className="text-soft-gray text-base font-medium leading-normal hover:opacity-80 transition-opacity">Skip</Link>
          </header>

          <div className="flex flex-col gap-2 px-6 pt-2">
            <div className="flex justify-between items-center">
              <p className="text-emerald-custom text-xs font-semibold tracking-wider uppercase">Step {currentStep + 1} of {totalSteps}</p>
              <p className="text-soft-gray text-xs font-medium">{Math.round(progress)}%</p>
            </div>
            <div className="h-1.5 w-full bg-border-inactive rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-emerald-custom rounded-full"
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.4, ease: 'easeOut' }}
              />
            </div>
          </div>

          <main className="flex-1 flex flex-col px-6 pt-8 relative z-10 overflow-y-auto">
            <AnimatePresence mode="wait" custom={direction}>
              <motion.div
                key={currentStep}
                custom={direction}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.3, ease: [0.25, 0.46, 0.45, 0.94] }}
              >
                <h1 className="text-white text-[28px] font-bold leading-tight mb-2">{step.title}</h1>
                <p className="text-emerald-custom/80 text-base font-normal leading-relaxed mb-8">{step.subtitle}</p>

                {step.type === 'cards' && (
                  <div className="flex flex-col gap-3">
                    {step.options.map((opt, i) => (
                      <motion.button
                        key={opt.key}
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.06 }}
                        whileTap={{ scale: 0.97 }}
                        onClick={() => setAnswer(step.id, opt.key)}
                        className={`liquid-glass border-2 rounded-2xl p-4 flex items-center justify-between transition-all text-left group ${
                          answers[step.id] === opt.key ? 'border-emerald-custom glow-border' : 'border-border-inactive hover:border-emerald-custom/40'
                        }`}
                      >
                        <div className="flex items-center gap-4">
                          <div className={`flex items-center justify-center w-11 h-11 rounded-xl transition-colors ${
                            answers[step.id] === opt.key ? 'bg-emerald-custom/20 text-emerald-custom' : 'bg-primary/10 text-primary/60 group-hover:text-emerald-custom'
                          }`}>
                            <span className={`material-symbols-outlined text-xl ${answers[step.id] === opt.key ? 'fill-1' : ''}`}>{opt.icon}</span>
                          </div>
                          <span className={`text-base font-semibold transition-colors ${
                            answers[step.id] === opt.key ? 'text-white' : 'text-white/70 group-hover:text-white'
                          }`}>{opt.label}</span>
                        </div>
                        {answers[step.id] === opt.key ? (
                          <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 400 }} className="flex items-center justify-center w-6 h-6 rounded-full bg-emerald-custom text-white">
                            <span className="material-symbols-outlined text-sm font-bold">check</span>
                          </motion.div>
                        ) : (
                          <div className="w-6 h-6 rounded-full border-2 border-border-inactive" />
                        )}
                      </motion.button>
                    ))}
                  </div>
                )}

                {step.type === 'multi' && (
                  <div className="grid grid-cols-2 gap-3">
                    {step.options.map((opt, i) => {
                      const selected = (answers[step.id] || []).includes(opt.key);
                      return (
                        <motion.button
                          key={opt.key}
                          initial={{ opacity: 0, scale: 0.9 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ delay: i * 0.05 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => toggleMulti(step.id, opt.key)}
                          className={`liquid-glass border-2 rounded-2xl p-4 flex flex-col items-center gap-2 transition-all ${
                            selected ? 'border-emerald-custom glow-border' : 'border-border-inactive hover:border-emerald-custom/40'
                          }`}
                        >
                          <span className={`material-symbols-outlined text-2xl ${selected ? 'text-emerald-custom fill-1' : 'text-white/50'}`}>{opt.icon}</span>
                          <span className={`text-sm font-semibold ${selected ? 'text-white' : 'text-white/60'}`}>{opt.label}</span>
                        </motion.button>
                      );
                    })}
                  </div>
                )}

                {step.type === 'number' && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="flex flex-col items-center gap-6 mt-4"
                  >
                    <div className="liquid-glass border-2 border-border-inactive rounded-2xl p-6 w-full max-w-xs flex items-center justify-center gap-3 focus-within:border-emerald-custom transition-colors">
                      <input
                        type="number"
                        value={answers[step.id]}
                        onChange={e => setAnswer(step.id, e.target.value)}
                        placeholder={step.placeholder}
                        min={step.min}
                        max={step.max}
                        className="bg-transparent text-center text-4xl font-bold text-white w-32 outline-none placeholder-white/20 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      />
                      <span className="text-xl text-slate-400 font-medium">{step.unit}</span>
                    </div>
                    <p className="text-xs text-slate-500">Range: {step.min}–{step.max} {step.unit}</p>
                  </motion.div>
                )}

                {step.type === 'summary' && (() => {
                  const plan = calcPlan();
                  return (
                    <div className="space-y-4">
                      <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.1 }} className="glass-morphism rounded-2xl p-6 text-center">
                        <p className="text-xs text-slate-400 uppercase tracking-wider mb-2">Your Daily Calorie Target</p>
                        <motion.p
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: 0.3, type: 'spring' }}
                          className="text-5xl font-bold text-emerald-custom"
                        >{plan.calories}</motion.p>
                        <p className="text-sm text-slate-400 mt-1">kcal per day</p>
                      </motion.div>

                      <div className="grid grid-cols-3 gap-3">
                        {[
                          { label: 'Protein', value: `${plan.protein}g`, pct: `${Math.round((plan.protein * 4 / plan.calories) * 100)}%` },
                          { label: 'Carbs', value: `${plan.carbs}g`, pct: `${Math.round((plan.carbs * 4 / plan.calories) * 100)}%` },
                          { label: 'Fat', value: `${plan.fat}g`, pct: `${Math.round((plan.fat * 9 / plan.calories) * 100)}%` },
                        ].map((m, i) => (
                          <motion.div key={m.label} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 + i * 0.1 }} className="glass-morphism rounded-xl p-4 text-center">
                            <p className="text-[10px] text-slate-400 uppercase mb-1">{m.label}</p>
                            <p className="text-lg font-bold text-white">{m.value}</p>
                            <p className="text-[10px] text-emerald-custom">{m.pct}</p>
                          </motion.div>
                        ))}
                      </div>

                      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.7 }} className="glass-morphism rounded-2xl p-4 flex items-start gap-3">
                        <div className="bg-emerald-custom/20 p-2 rounded-lg shrink-0">
                          <span className="material-symbols-outlined text-emerald-custom">auto_awesome</span>
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-white">Personalized for you</p>
                          <p className="text-xs text-slate-400 leading-relaxed mt-1">
                            Based on your {answers.goal === 'lose' ? 'weight loss' : answers.goal === 'gain' ? 'muscle gain' : 'maintenance'} goal,
                            we've calculated your optimal daily intake using the Mifflin-St Jeor equation.
                            You can adjust these targets anytime in Settings.
                          </p>
                        </div>
                      </motion.div>
                    </div>
                  );
                })()}
              </motion.div>
            </AnimatePresence>
          </main>

          <footer className="p-6 pb-10 relative z-10">
            <motion.button
              whileTap={canContinue() ? { scale: 0.97 } : {}}
              onClick={handleNext}
              disabled={!canContinue() || onboardMutation.isPending}
              className={`w-full h-14 rounded-2xl font-bold text-lg flex items-center justify-center transition-all ${
                canContinue()
                  ? 'bg-emerald-custom text-white emerald-shadow hover:scale-[0.98]'
                  : 'bg-slate-700 text-slate-500 cursor-not-allowed'
              }`}
            >
              {onboardMutation.isPending ? 'Creating...' : currentStep === totalSteps - 1 ? "Let's Go!" : 'Continue'}
            </motion.button>
            <div className="mt-4 flex justify-center">
              <div className="w-32 h-1.5 bg-white/10 rounded-full" />
            </div>
          </footer>

          <div className="absolute top-[-10%] right-[-20%] w-[300px] h-[300px] bg-emerald-custom/10 blur-[100px] z-0 rounded-full pointer-events-none" />
          <div className="absolute bottom-[10%] left-[-10%] w-[250px] h-[250px] bg-primary/10 blur-[80px] z-0 rounded-full pointer-events-none" />
        </div>
      </div>
    </PageTransition>
  );
}

export default Onboarding;
