import initSqlJs from 'sql.js';
import { v4 as uuidv4 } from 'uuid';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { Buffer } from 'buffer';

globalThis.Buffer = Buffer;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DB_PATH = path.join(__dirname, 'nutrilens.db');

let db = null;

export const initDatabase = async () => {
  const SQL = await initSqlJs();
  
  try {
    if (fs.existsSync(DB_PATH)) {
      const buffer = fs.readFileSync(DB_PATH);
      db = new SQL.Database(buffer);
    } else {
      db = new SQL.Database();
    }
  } catch {
    db = new SQL.Database();
  }
  
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT,
      email TEXT UNIQUE,
      avatar_url TEXT,
      age INTEGER,
      height_cm REAL,
      weight_kg REAL,
      target_weight_kg REAL,
      gender TEXT,
      activity_level TEXT,
      goal TEXT,
      diet_preferences TEXT,
      allergies TEXT,
      streak_days INTEGER DEFAULT 0,
      last_log_date TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);
  
  db.run(`
    CREATE TABLE IF NOT EXISTS daily_goals (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      calories_target INTEGER,
      protein_target_g INTEGER,
      carbs_target_g INTEGER,
      fat_target_g INTEGER,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);
  
  db.run(`
    CREATE TABLE IF NOT EXISTS meals (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      type TEXT,
      name TEXT NOT NULL,
      description TEXT,
      calories INTEGER,
      protein_g INTEGER,
      carbs_g INTEGER,
      fat_g INTEGER,
      image_url TEXT,
      logged_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);
  
  db.run(`
    CREATE TABLE IF NOT EXISTS daily_logs (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      date TEXT NOT NULL,
      water_glasses INTEGER DEFAULT 0,
      current_weight_kg REAL
    )
  `);
  
  saveDatabase();
  return db;
};

export const saveDatabase = () => {
  if (db) {
    const data = db.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(DB_PATH, buffer);
  }
};

const queryOne = (sql, params = []) => {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  if (stmt.step()) {
    const row = stmt.getAsObject();
    stmt.free();
    return row;
  }
  stmt.free();
  return null;
};

const queryAll = (sql, params = []) => {
  const results = [];
  const stmt = db.prepare(sql);
  stmt.bind(params);
  while (stmt.step()) {
    results.push(stmt.getAsObject());
  }
  stmt.free();
  return results;
};

const runQuery = (sql, params = []) => {
  db.run(sql, params);
  saveDatabase();
  return { changes: db.getRowsModified() };
};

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

export const createUser = (userData) => {
  const id = uuidv4();
  const goals = calculateGoals(
    userData.weight, userData.height, userData.age, userData.gender,
    userData.activity, userData.goal
  );
  
  runQuery(`
    INSERT INTO users (id, name, email, age, height_cm, weight_kg, target_weight_kg, gender, activity_level, goal, diet_preferences, allergies)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, [
    id,
    userData.name || 'User',
    userData.email || `${id}@nutrilens.app`,
    userData.age,
    userData.height,
    userData.weight,
    userData.targetWeight,
    userData.gender,
    userData.activity,
    userData.goal,
    JSON.stringify(userData.diet || []),
    JSON.stringify(userData.allergies || [])
  ]);
  
  runQuery(`
    INSERT INTO daily_goals (id, user_id, calories_target, protein_target_g, carbs_target_g, fat_target_g)
    VALUES (?, ?, ?, ?, ?, ?)
  `, [uuidv4(), id, goals.calories, goals.protein, goals.carbs, goals.fat]);
  
  const today = new Date().toISOString().split('T')[0];
  runQuery(`
    INSERT INTO daily_logs (id, user_id, date, water_glasses, current_weight_kg)
    VALUES (?, ?, ?, 0, ?)
  `, [uuidv4(), id, today, userData.weight]);
  
  return getUserById(id);
};

export const getUserById = (id) => {
  const user = queryOne('SELECT * FROM users WHERE id = ?', [id]);
  if (!user) return null;
  
  const goals = queryOne('SELECT * FROM daily_goals WHERE user_id = ? ORDER BY created_at DESC LIMIT 1', [id]);
  
  return {
    ...user,
    diet_preferences: JSON.parse(user.diet_preferences || '[]'),
    allergies: JSON.parse(user.allergies || '[]'),
    daily_goal: goals
  };
};

export const getUserByEmail = (email) => {
  const user = queryOne('SELECT * FROM users WHERE email = ?', [email]);
  if (!user) return null;
  return getUserById(user.id);
};

export const updateUser = (id, updates) => {
  const fields = [];
  const values = [];
  
  if (updates.name !== undefined) { fields.push('name = ?'); values.push(updates.name); }
  if (updates.age !== undefined) { fields.push('age = ?'); values.push(updates.age); }
  if (updates.height_cm !== undefined) { fields.push('height_cm = ?'); values.push(updates.height_cm); }
  if (updates.weight_kg !== undefined) { fields.push('weight_kg = ?'); values.push(updates.weight_kg); }
  if (updates.target_weight_kg !== undefined) { fields.push('target_weight_kg = ?'); values.push(updates.target_weight_kg); }
  if (updates.goal !== undefined) { fields.push('goal = ?'); values.push(updates.goal); }
  if (updates.diet_preferences !== undefined) { fields.push('diet_preferences = ?'); values.push(JSON.stringify(updates.diet_preferences)); }
  if (updates.allergies !== undefined) { fields.push('allergies = ?'); values.push(JSON.stringify(updates.allergies)); }
  
  if (fields.length > 0) {
    values.push(id);
    runQuery(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`, values);
  }
  
  if (updates.recalculate_goals) {
    const user = getUserById(id);
    if (user) {
      const newGoals = calculateGoals(user.weight_kg, user.height_cm, user.age, user.gender, user.activity_level, user.goal);
      runQuery(`
        UPDATE daily_goals SET calories_target = ?, protein_target_g = ?, carbs_target_g = ?, fat_target_g = ?
        WHERE user_id = ?
      `, [newGoals.calories, newGoals.protein, newGoals.carbs, newGoals.fat, id]);
    }
  }
  
  return getUserById(id);
};

export const addMeal = (userId, mealData) => {
  const id = uuidv4();
  const loggedAt = mealData.logged_at || new Date().toISOString();
  
  runQuery(`
    INSERT INTO meals (id, user_id, type, name, description, calories, protein_g, carbs_g, fat_g, image_url, logged_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, [
    id, userId, mealData.type, mealData.name, mealData.description || '',
    mealData.calories || 0, mealData.protein || 0, mealData.carbs || 0, mealData.fat || 0,
    mealData.image_url || null, loggedAt
  ]);
  
  return getMealById(id);
};

export const getMealById = (id) => {
  return queryOne('SELECT * FROM meals WHERE id = ?', [id]);
};

export const getMealsByDate = (userId, date) => {
  return queryAll(`
    SELECT * FROM meals 
    WHERE user_id = ? AND date(logged_at) = date(?)
    ORDER BY logged_at ASC
  `, [userId, date]);
};

export const deleteMeal = (id, userId) => {
  const result = runQuery('DELETE FROM meals WHERE id = ? AND user_id = ?', [id, userId]);
  return result.changes > 0;
};

export const getWaterLog = (userId, date) => {
  return queryOne('SELECT * FROM daily_logs WHERE user_id = ? AND date = ?', [userId, date]);
};

export const updateWaterLog = (userId, date, waterGlasses) => {
  const existing = getWaterLog(userId, date);
  if (existing) {
    runQuery('UPDATE daily_logs SET water_glasses = ? WHERE user_id = ? AND date = ?', [waterGlasses, userId, date]);
  } else {
    runQuery('INSERT INTO daily_logs (id, user_id, date, water_glasses) VALUES (?, ?, ?, ?)', [uuidv4(), userId, date, waterGlasses]);
  }
  return getWaterLog(userId, date);
};

export const updateDailyWeight = (userId, date, weight) => {
  const existing = getWaterLog(userId, date);
  if (existing) {
    runQuery('UPDATE daily_logs SET current_weight_kg = ? WHERE user_id = ? AND date = ?', [weight, userId, date]);
  } else {
    runQuery('INSERT INTO daily_logs (id, user_id, date, current_weight_kg) VALUES (?, ?, ?, ?)', [uuidv4(), userId, date, weight]);
  }
};

export const getDashboardData = (userId, date) => {
  const user = getUserById(userId);
  const meals = getMealsByDate(userId, date);
  const waterLog = getWaterLog(userId, date);
  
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
};

export const getProgressData = (userId, range) => {
  const user = getUserById(userId);
  const today = new Date();
  let startDate = new Date(today);
  
  if (range === 'weekly') {
    startDate.setDate(today.getDate() - 7);
  } else {
    startDate.setDate(today.getDate() - 30);
  }
  
  const dailyLogs = queryAll(`
    SELECT * FROM daily_logs 
    WHERE user_id = ? AND date >= ? AND date <= ?
    ORDER BY date ASC
  `, [userId, startDate.toISOString().split('T')[0], today.toISOString().split('T')[0]]);
  
  const mealsData = queryAll(`
    SELECT date(logged_at) as log_date,
           AVG(protein_g) as avg_protein,
           AVG(carbs_g) as avg_carbs,
           AVG(fat_g) as avg_fat,
           SUM(calories) as total_calories
    FROM meals
    WHERE user_id = ? AND date(logged_at) >= ? AND date(logged_at) <= ?
    GROUP BY date(logged_at)
  `, [userId, startDate.toISOString().split('T')[0], today.toISOString().split('T')[0]]);
  
  const currentWeight = dailyLogs.length > 0 ? dailyLogs[dailyLogs.length - 1].current_weight_kg : user?.weight_kg;
  const startWeight = dailyLogs.length > 0 ? dailyLogs[0].current_weight_kg : user?.weight_kg;
  const weightChange = currentWeight && startWeight ? (currentWeight - startWeight).toFixed(1) : '0';
  
  const avgMacros = mealsData.length > 0 ? {
    protein: Math.round(mealsData.reduce((sum, m) => sum + (m.avg_protein || 0), 0) / mealsData.length),
    carbs: Math.round(mealsData.reduce((sum, m) => sum + (m.avg_carbs || 0), 0) / mealsData.length),
    fat: Math.round(mealsData.reduce((sum, m) => sum + (m.avg_fat || 0), 0) / mealsData.length)
  } : { protein: 0, carbs: 0, fat: 0 };
  
  return {
    current_weight: currentWeight,
    weight_change: parseFloat(weightChange),
    daily_logs: dailyLogs,
    avg_macros: avgMacros,
    streak_days: user?.streak_days || 0
  };
};

export default { initDatabase, getUserById, createUser };
