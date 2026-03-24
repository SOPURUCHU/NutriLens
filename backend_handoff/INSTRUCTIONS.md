# NutriLens Backend Implementation Plan
## Handoff Instructions for OpenCode

This document outlines the exact backend architecture and API endpoints required to make the NutriLens frontend fully functional. The frontend is built with React, Vite, Tailwind CSS v4, and Framer Motion. It currently uses hardcoded state. 

Your goal as OpenCode is to build a backend (e.g., Node.js/Express + PostgreSQL/MongoDB or Next.js API Routes) and wire it to the frontend.

---

## 1. Core Database Schema Requirements

### **User Profile (`User`)**
- `id`: UUID (Primary Key)
- `name`: String
- `email`: String (Unique)
- `avatar_url`: String
- `age`: Integer
- `height_cm`: Float
- `weight_kg`: Float
- `target_weight_kg`: Float
- `gender`: Enum (`male`, `female`, `other`)
- `activity_level`: Enum (`sedentary`, `light`, `moderate`, `very`, `athlete`)
- `goal`: Enum (`lose`, `maintain`, `gain`)
- `diet_preferences`: Array of Strings (e.g., `["standard", "keto"]`)
- `allergies`: Array of Strings (e.g., `["dairy", "nuts"]`)
- `streak_days`: Integer
- `created_at`: Timestamp

### **Daily Nutrition Goal (`DailyGoal`)**
- `user_id`: UUID (Foreign Key)
- `calories_target`: Integer (Calculated via Mifflin-St Jeor)
- `protein_target_g`: Integer
- `carbs_target_g`: Integer
- `fat_target_g`: Integer

### **Meal Log (`Meal`)**
- `id`: UUID (Primary Key)
- `user_id`: UUID (Foreign Key)
- `type`: Enum (`breakfast`, `lunch`, `dinner`, `snack`)
- `name`: String
- `description`: String
- `calories`: Integer
- `protein_g`: Integer
- `carbs_g`: Integer
- `fat_g`: Integer
- `image_url`: String (Nullable, for AI scans)
- `logged_at`: Timestamp (Date and Time of the meal)

### **Daily Progress Log (`DailyLog`)**
- `user_id`: UUID (Foreign Key)
- `date`: Date (YYYY-MM-DD)
- `water_glasses`: Integer (Goal is 8)
- `current_weight_kg`: Float (For daily weigh-ins)

---

## 2. API Endpoint Requirements

### **A. Authentication & Onboarding**
The frontend `Onboarding.jsx` collects user data across 10 steps.
- **POST `/api/auth/register`** or **POST `/api/users/onboard`**
  - **Payload**: Full user object from the onboarding state (gender, age, height, weight, goals, diet, allergies).
  - **Action**: Create user, calculate BMR/TDEE on the backend, and generate the `DailyGoal` record.

### **B. Dashboard (`/dashboard`)**
The `Dashboard.jsx` needs data for the current date selected by the user.
- **GET `/api/dashboard?date=YYYY-MM-DD`**
  - **Response**:
    - User's `DailyGoal` (target calories, macros).
    - Sum of calories/macros from `Meal` logs for that date.
    - `water_glasses` count for that date.
    - List of `Meal` objects for that date to display in "Today's Meals".
- **POST `/api/water`** (or PUT)
  - **Payload**: `{ date: 'YYYY-MM-DD', water_glasses: 5 }`
  - **Action**: Updates the water counter for the day.

### **C. Food Log (`/log`)**
The `FoodLog.jsx` shows all meals for a day and allows manual addition.
- **GET `/api/meals?date=YYYY-MM-DD`**
  - **Response**: Array of `Meal` objects.
- **POST `/api/meals`**
  - **Payload**: `{ type, name, description, calories, protein, carbs, fat, logged_at }`
  - **Action**: Add a new manual meal entry.
- **DELETE `/api/meals/:id`**
  - **Action**: Remove a logged meal.

### **D. AI Scan (`/scan`)**
The `AiScan.jsx` allows users to take a photo. It currently simulates scanning.
- **POST `/api/scan`**
  - **Payload**: `FormData` containing the image blob.
  - **Action**: Process image via an AI Vision API (e.g., OpenAI gpt-4-vision or Google Gemini Pro Vision).
  - **Response**: Analyzed food data `{ name, description, calories, protein, carbs, fat }`.
  *(Note: After the frontend gets this response, it will call `POST /api/meals` to actually log it).*

### **E. Progress (`/progress`)**
The `Progress.jsx` has a Weekly and Monthly segmented control.
- **GET `/api/progress?range=weekly`** (or `monthly`)
  - **Response**: 
    - Historical weight data points for the chart.
    - Average macro intake over the specified period.
    - Current streak data.

### **F. Profile (`/profile`)**
- **GET `/api/users/me`**
  - **Response**: Full user profile, streak data, and goals.
- **PUT `/api/users/me`**
  - **Action**: Update settings (e.g., weight, goals, notifications).

---

## 3. Frontend Integration Guidelines

1. **State Management**: The frontend currently uses React `useState` for everything. OpenCode should integrate a data-fetching library like **TanStack React Query** (`@tanstack/react-query`) or standard `axios`/`fetch` inside `useEffect` hooks to replace the hardcoded state.
2. **Environment Variables**: Add a `.env.local` file for the frontend to point to the backend URL (e.g., `VITE_API_BASE_URL=http://localhost:3000/api`).
3. **Loading States**: Add proper loading skeletons or Spinners in the frontend components while waiting for API responses, since the Framer Motion animations look best when data drops in smoothly.

---

**OpenCode Goal**: Read this document, set up the backend server, design the database, implement these REST routes, and modify the `nutrilens-app/src/pages/*.jsx` components to fetch data from your new backend instead of using the hardcoded variables!
