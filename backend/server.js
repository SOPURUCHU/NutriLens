import express from 'express';
import cors from 'cors';
import { 
  initDatabase,
  createUser, getUserById, updateUser,
  addMeal, getMealsByDate, deleteMeal,
  updateWaterLog,
  getDashboardData, getProgressData
} from './database.js';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

let dbReady = false;

const ensureDb = (req, res, next) => {
  if (!dbReady) {
    return res.status(503).json({ error: 'Database not ready' });
  }
  next();
};

app.use(ensureDb);

const DEMO_USER_ID = 'demo-user';

app.post('/api/users/onboard', (req, res) => {
  try {
    const userData = req.body;
    
    if (!userData.gender || !userData.age || !userData.height || !userData.weight) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    
    const user = createUser({
      name: userData.name || 'User',
      email: userData.email,
      gender: userData.gender,
      age: parseInt(userData.age),
      height: parseFloat(userData.height),
      weight: parseFloat(userData.weight),
      targetWeight: parseFloat(userData.targetWeight) || parseFloat(userData.weight),
      activity: userData.activity || 'moderate',
      goal: userData.goal || 'maintain',
      diet: userData.diet || [],
      allergies: userData.allergies || []
    });
    
    res.json({ success: true, user });
  } catch (error) {
    console.error('Onboard error:', error);
    res.status(500).json({ error: 'Failed to create user' });
  }
});

app.get('/api/users/me', (req, res) => {
  try {
    const userId = req.headers['x-user-id'] || DEMO_USER_ID;
    let user = getUserById(userId);
    
    if (!user) {
      user = createUser({
        name: 'Alex Johnson',
        email: 'alex@nutrilens.app',
        gender: 'male',
        age: 28,
        height: 175,
        weight: 78,
        targetWeight: 72,
        activity: 'moderate',
        goal: 'lose',
        diet: ['standard'],
        allergies: []
      });
    }
    
    res.json({ user });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Failed to get user' });
  }
});

app.put('/api/users/me', (req, res) => {
  try {
    const userId = req.headers['x-user-id'] || DEMO_USER_ID;
    const updates = req.body;
    
    const user = updateUser(userId, updates);
    res.json({ success: true, user });
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({ error: 'Failed to update user' });
  }
});

app.get('/api/dashboard', (req, res) => {
  try {
    const userId = req.headers['x-user-id'] || DEMO_USER_ID;
    const date = req.query.date || new Date().toISOString().split('T')[0];
    
    const data = getDashboardData(userId, date);
    res.json(data);
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({ error: 'Failed to get dashboard data' });
  }
});

app.post('/api/water', (req, res) => {
  try {
    const userId = req.headers['x-user-id'] || DEMO_USER_ID;
    const { date, water_glasses } = req.body;
    
    if (!date || water_glasses === undefined) {
      return res.status(400).json({ error: 'Missing date or water_glasses' });
    }
    
    const waterLog = updateWaterLog(userId, date, water_glasses);
    res.json({ success: true, water_log: waterLog });
  } catch (error) {
    console.error('Water update error:', error);
    res.status(500).json({ error: 'Failed to update water' });
  }
});

app.get('/api/meals', (req, res) => {
  try {
    const userId = req.headers['x-user-id'] || DEMO_USER_ID;
    const date = req.query.date || new Date().toISOString().split('T')[0];
    
    const meals = getMealsByDate(userId, date);
    res.json({ meals });
  } catch (error) {
    console.error('Get meals error:', error);
    res.status(500).json({ error: 'Failed to get meals' });
  }
});

app.post('/api/meals', (req, res) => {
  try {
    const userId = req.headers['x-user-id'] || DEMO_USER_ID;
    const mealData = req.body;
    
    if (!mealData.name || !mealData.type) {
      return res.status(400).json({ error: 'Missing name or type' });
    }
    
    const meal = addMeal(userId, {
      ...mealData,
      logged_at: mealData.logged_at || new Date().toISOString()
    });
    
    res.json({ success: true, meal });
  } catch (error) {
    console.error('Add meal error:', error);
    res.status(500).json({ error: 'Failed to add meal' });
  }
});

app.delete('/api/meals/:id', (req, res) => {
  try {
    const userId = req.headers['x-user-id'] || DEMO_USER_ID;
    const { id } = req.params;
    
    const success = deleteMeal(id, userId);
    res.json({ success });
  } catch (error) {
    console.error('Delete meal error:', error);
    res.status(500).json({ error: 'Failed to delete meal' });
  }
});

app.post('/api/scan', async (req, res) => {
  try {
    const { image: _image } = req.body;
    
    const sampleFoods = [
      { name: 'Grilled Chicken Breast', calories: 165, protein: 31, carbs: 0, fat: 3.6 },
      { name: 'Brown Rice', calories: 216, protein: 5, carbs: 45, fat: 1.8 },
      { name: 'Steamed Broccoli', calories: 55, protein: 3.7, carbs: 11, fat: 0.6 },
      { name: 'Avocado', calories: 160, protein: 2, carbs: 8.5, fat: 15 },
      { name: 'Salmon Fillet', calories: 208, protein: 20, carbs: 0, fat: 13 },
      { name: 'Quinoa', calories: 222, protein: 8, carbs: 39, fat: 3.6 },
      { name: 'Greek Yogurt', calories: 100, protein: 17, carbs: 6, fat: 0.7 },
      { name: 'Mixed Salad', calories: 35, protein: 2, carbs: 7, fat: 0.3 }
    ];
    
    const numItems = Math.floor(Math.random() * 3) + 1;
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
    
    const totalCalories = selectedFoods.reduce((sum, f) => sum + f.calories, 0);
    const totalProtein = selectedFoods.reduce((sum, f) => sum + f.protein, 0);
    const totalCarbs = selectedFoods.reduce((sum, f) => sum + f.carbs, 0);
    const totalFat = selectedFoods.reduce((sum, f) => sum + f.fat, 0);
    
    res.json({
      success: true,
      foods: selectedFoods,
      totals: {
        calories: totalCalories,
        protein: totalProtein,
        carbs: totalCarbs,
        fat: totalFat
      }
    });
  } catch (error) {
    console.error('Scan error:', error);
    res.status(500).json({ error: 'Failed to analyze image' });
  }
});

app.get('/api/progress', (req, res) => {
  try {
    const userId = req.headers['x-user-id'] || DEMO_USER_ID;
    const range = req.query.range || 'weekly';
    
    const data = getProgressData(userId, range);
    res.json(data);
  } catch (error) {
    console.error('Progress error:', error);
    res.status(500).json({ error: 'Failed to get progress data' });
  }
});

app.get('/api/goals', (req, res) => {
  try {
    const userId = req.headers['x-user-id'] || DEMO_USER_ID;
    const user = getUserById(userId);
    
    if (!user || !user.daily_goal) {
      const defaultGoals = {
        calories: 2100,
        protein: 120,
        carbs: 200,
        fat: 60
      };
      return res.json({ goals: defaultGoals });
    }
    
    res.json({
      goals: {
        calories: user.daily_goal.calories_target,
        protein: user.daily_goal.protein_target_g,
        carbs: user.daily_goal.carbs_target_g,
        fat: user.daily_goal.fat_target_g
      }
    });
  } catch (error) {
    console.error('Get goals error:', error);
    res.status(500).json({ error: 'Failed to get goals' });
  }
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

initDatabase().then(() => {
  dbReady = true;
  console.log('Database initialized');
  
  app.listen(PORT, () => {
    console.log(`NutriLens API running on http://localhost:${PORT}`);
  console.log('Endpoints:');
  console.log('  POST /api/users/onboard - Create new user');
  console.log('  GET  /api/users/me      - Get user profile');
  console.log('  PUT  /api/users/me      - Update user profile');
  console.log('  GET  /api/dashboard     - Get dashboard data');
  console.log('  POST /api/water         - Update water intake');
  console.log('  GET  /api/meals         - Get meals by date');
  console.log('  POST /api/meals         - Add new meal');
  console.log('  DELETE /api/meals/:id   - Delete meal');
  console.log('  POST /api/scan          - AI food scan');
  console.log('  GET  /api/progress      - Get progress data');
    console.log('  GET  /api/health        - Health check');
  });
}).catch(err => {
  console.error('Failed to initialize database:', err);
  globalThis.process.exit(1);
});
