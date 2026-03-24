import { supabase } from '../lib/supabase';
const uuidv4 = () => crypto.randomUUID();

// Helper functions for BMR/TDEE calculations
export const calculateBMR = (weight, height, age, gender) => {
  const w = parseFloat(weight);
  const h = parseFloat(height);
  const a = parseInt(age);
  if (gender === 'male') {
    return 10 * w + 6.25 * h - 5 * a + 5;
  }
  return 10 * w + 6.25 * h - 5 * a - 161;
};

export const calculateTDEE = (bmr, activityLevel) => {
  const multipliers = {
    sedentary: 1.2,
    light: 1.375,
    moderate: 1.55,
    very: 1.725,
    athlete: 1.9
  };
  return bmr * (multipliers[activityLevel] || 1.55);
};

export const calculateGoals = (weight, height, age, gender, activityLevel, goal) => {
  const bmr = calculateBMR(weight, height, age, gender);
  const tdee = calculateTDEE(bmr, activityLevel);
  
  let goalAdjust = 0;
  if (goal === 'lose') goalAdjust = -500;
  else if (goal === 'gain') goalAdjust = 300;
  
  const calories = Math.round(tdee + goalAdjust);
  const protein = Math.round(parseFloat(weight) * 1.6);
  const fat = Math.round((calories * 0.25) / 9);
  const carbs = Math.round((calories - protein * 4 - fat * 9) / 4);
  
  return { calories, protein, carbs, fat };
};

// Gets current user from localstorage (since full Supabase Auth isn't required in plan)
const getUserId = () => localStorage.getItem('nutrilens_user_id');

export const authApi = {
  onboard: async (userData) => {
    try {
      const id = uuidv4();
      
      const goals = calculateGoals(
        userData.weight, userData.height, userData.age, userData.gender,
        userData.activity, userData.goal
      );

      // Insert User
      const { data: user, error: userError } = await supabase.from('users').insert({
        id,
        name: userData.name || 'User',
        email: userData.email || `${id}@nutrilens.app`,
        age: parseInt(userData.age),
        height_cm: parseFloat(userData.height),
        weight_kg: parseFloat(userData.weight),
        target_weight_kg: parseFloat(userData.targetWeight) || parseFloat(userData.weight),
        gender: userData.gender,
        activity_level: userData.activity || 'moderate',
        goal: userData.goal || 'maintain',
        diet_preferences: userData.diet || [],
        allergies: userData.allergies || []
      }).select().single();

      if (userError) throw userError;

      // Insert Goals
      const { error: goalError } = await supabase.from('daily_goals').insert({
        user_id: id,
        calories_target: goals.calories,
        protein_target_g: goals.protein,
        carbs_target_g: goals.carbs,
        fat_target_g: goals.fat
      });

      if (goalError) throw goalError;

      // Insert Initial DB Log
      const today = new Date().toISOString().split('T')[0];
      const { error: logError } = await supabase.from('daily_logs').insert({
        user_id: id,
        date: today,
        current_weight_kg: parseFloat(userData.weight),
        water_glasses: 0
      });

      if (logError) throw logError;

      localStorage.setItem('nutrilens_user_id', id);
      return { success: true, user };
    } catch (err) {
      console.error('Onboard error:', err);
      throw err;
    }
  },
};

export const userApi = {
  getProfile: async () => {
    const userId = getUserId();
    if (!userId) return null;

    const { data: user, error } = await supabase
      .from('users')
      .select('*, daily_goals(*)')
      .eq('id', userId)
      .single();

    if (error) {
      console.error('Error fetching profile:', error);
      return null;
    }

    if (user && user.daily_goals && user.daily_goals.length > 0) {
      // Get the most recent goal
      user.daily_goal = user.daily_goals.sort((a,b) => new Date(b.created_at) - new Date(a.created_at))[0];
    }

    return { user };
  },
  updateProfile: async (updates) => {
    const userId = getUserId();
    if (!userId) throw new Error("Not logged in");
    
    // Map frontend camelCase to snake_case if doing partial updates, but simplest is passing mapped object from component
    const { data, error } = await supabase
      .from('users')
      .update(updates)
      .eq('id', userId)
      .select()
      .single();
      
    if (error) throw error;
    return { success: true, user: data };
  },
};

export const dashboardApi = {
  getData: async (date) => {
    const userId = getUserId();
    if (!userId) return null;

    const [profileRes, mealsRes, logsRes] = await Promise.all([
      userApi.getProfile(),
      mealsApi.getMeals(date),
      supabase.from('daily_logs').select('*').eq('user_id', userId).eq('date', date).maybeSingle()
    ]);

    const user = profileRes?.user;
    const meals = mealsRes?.meals || [];
    const waterLog = logsRes?.data;

    const totals = meals.reduce((acc, meal) => ({
      calories: acc.calories + (meal.calories || 0),
      protein: acc.protein + (meal.protein_g || 0),
      carbs: acc.carbs + (meal.carbs_g || 0),
      fat: acc.fat + (meal.fat_g || 0)
    }), { calories: 0, protein: 0, carbs: 0, fat: 0 });

    return {
      user,
      daily_goal: user?.daily_goal,
      meals,
      totals,
      water_glasses: waterLog?.water_glasses || 0,
      current_weight: waterLog?.current_weight_kg || user?.weight_kg
    };
  },
  updateWater: async (date, waterGlasses) => {
    const userId = getUserId();
    if (!userId) throw new Error("Not logged in");

    // Check if entry exists first to UPSERT properly
    const { data: existing } = await supabase
      .from('daily_logs')
      .select('id')
      .eq('user_id', userId)
      .eq('date', date)
      .maybeSingle();

    let res;
    if (existing) {
      res = await supabase
        .from('daily_logs')
        .update({ water_glasses: waterGlasses })
        .eq('id', existing.id)
        .select()
        .single();
    } else {
      res = await supabase
        .from('daily_logs')
        .insert({ user_id: userId, date, water_glasses: waterGlasses })
        .select()
        .single();
    }
    
    if (res.error) throw res.error;
    return { success: true, water_log: res.data };
  },
};

export const mealsApi = {
  getMeals: async (date) => {
    const userId = getUserId();
    if (!userId) return { meals: [] };

    const { data, error } = await supabase
      .from('meals')
      .select('*')
      .eq('user_id', userId)
      .gte('logged_at', `${date}T00:00:00.000Z`)
      .lte('logged_at', `${date}T23:59:59.999Z`)
      .order('logged_at', { ascending: true });

    if (error) {
      console.error('Error fetching meals:', error);
      return { meals: [] };
    }
    return { meals: data };
  },
  addMeal: async (mealData) => {
    const userId = getUserId();
    if (!userId) throw new Error("Not logged in");

    const loggedAt = mealData.logged_at || new Date().toISOString();
    
    const { data, error } = await supabase.from('meals').insert({
      user_id: userId,
      type: mealData.type,
      name: mealData.name,
      description: mealData.description || '',
      calories: mealData.calories || 0,
      protein_g: mealData.protein || 0,
      carbs_g: mealData.carbs || 0,
      fat_g: mealData.fat || 0,
      image_url: mealData.image_url || null,
      logged_at: loggedAt
    }).select().single();

    if (error) throw error;
    return { success: true, meal: data };
  },
  deleteMeal: async (id) => {
    const userId = getUserId();
    const { error } = await supabase.from('meals').delete().eq('id', id).eq('user_id', userId);
    if (error) throw error;
    return { success: true };
  },
};

export const scanApi = {
  analyzeFood: async (image) => {
    // Mocking the AI scan response since we don't have a backend Edge Function yet
    await new Promise(resolve => setTimeout(resolve, 1500)); // Simulate artificial delay
    
    const sampleFoods = [
      { name: 'Grilled Chicken Breast', calories: 165, protein: 31, carbs: 0, fat: 3.6 },
      { name: 'Brown Rice', calories: 216, protein: 5, carbs: 45, fat: 1.8 },
      { name: 'Steamed Broccoli', calories: 55, protein: 3.7, carbs: 11, fat: 0.6 },
      { name: 'Avocado', calories: 160, protein: 2, carbs: 8.5, fat: 15 },
      { name: 'Salmon Fillet', calories: 208, protein: 20, carbs: 0, fat: 13 },
    ];
    
    const numItems = Math.floor(Math.random() * 2) + 1;
    const selectedFoods = [];
    
    for (let i = 0; i < numItems; i++) {
      const food = sampleFoods[Math.floor(Math.random() * sampleFoods.length)];
      const portion = (Math.random() * 1.5 + 0.5).toFixed(1);
      selectedFoods.push({
        name: food.name,
        amount: `${parseFloat(portion) * 100}g`,
        calories: Math.round(food.calories * parseFloat(portion)),
        protein: Math.round(food.protein * parseFloat(portion)),
        carbs: Math.round(food.carbs * parseFloat(portion)),
        fat: Math.round(food.fat * parseFloat(portion))
      });
    }
    
    const totals = selectedFoods.reduce((acc, f) => ({
      calories: acc.calories + f.calories,
      protein: acc.protein + f.protein,
      carbs: acc.carbs + f.carbs,
      fat: acc.fat + f.fat
    }), { calories: 0, protein: 0, carbs: 0, fat: 0 });
    
    return {
      success: true,
      foods: selectedFoods,
      totals
    };
  },
};

export const progressApi = {
  getData: async (range = 'weekly') => {
    const userId = getUserId();
    if (!userId) return null;

    const today = new Date();
    const startDate = new Date(today);
    if (range === 'weekly') {
      startDate.setDate(today.getDate() - 7);
    } else {
      startDate.setDate(today.getDate() - 30);
    }

    const startIso = startDate.toISOString().split('T')[0];
    const todayIso = today.toISOString().split('T')[0];

    const { data: dailyLogs } = await supabase
      .from('daily_logs')
      .select('*')
      .eq('user_id', userId)
      .gte('date', startIso)
      .lte('date', todayIso)
      .order('date', { ascending: true });

    const { data: meals } = await supabase
      .from('meals')
      .select('*')
      .eq('user_id', userId)
      .gte('logged_at', `${startIso}T00:00:00.000Z`)
      .lte('logged_at', `${todayIso}T23:59:59.999Z`);
      
    // Manual JS grouping/aggregation since Supabase REST doesn't easily let you do SQL GROUP BY averages directly
    const grouped = {};
    (meals || []).forEach(m => {
      const d = m.logged_at.split('T')[0];
      if (!grouped[d]) grouped[d] = { p:0, c:0, f:0, count:0 };
      grouped[d].p += m.protein_g || 0;
      grouped[d].c += m.carbs_g || 0;
      grouped[d].f += m.fat_g || 0;
      grouped[d].count += 1;
    });

    let avgP = 0, avgC = 0, avgF = 0;
    const days = Object.keys(grouped);
    if (days.length > 0) {
      avgP = Math.round(days.reduce((s,d) => s + grouped[d].p, 0) / days.length);
      avgC = Math.round(days.reduce((s,d) => s + grouped[d].c, 0) / days.length);
      avgF = Math.round(days.reduce((s,d) => s + grouped[d].f, 0) / days.length);
    }

    const { data: user } = await supabase.from('users').select('weight_kg, streak_days').eq('id', userId).single();
    
    const safeLogs = dailyLogs || [];
    const currentWeight = safeLogs.length > 0 ? safeLogs[safeLogs.length - 1].current_weight_kg : user?.weight_kg;
    const startWeight = safeLogs.length > 0 ? safeLogs[0].current_weight_kg : user?.weight_kg;
    const weightChange = currentWeight && startWeight ? (currentWeight - startWeight).toFixed(1) : '0';

    return {
      current_weight: currentWeight,
      weight_change: parseFloat(weightChange),
      daily_logs: safeLogs,
      avg_macros: { protein: avgP, carbs: avgC, fat: avgF },
      streak_days: user?.streak_days || 0
    };
  },
};
