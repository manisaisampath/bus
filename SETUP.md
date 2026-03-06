# 🚌 BusTrack — Setup Guide

## Step 1: Create a Free Supabase Project

1. Go to [https://supabase.com](https://supabase.com) and click **Start for Free**
2. Create a new project (choose any name, e.g. `college-bus-tracker`)
3. Wait ~2 minutes for the project to be ready

---

## Step 2: Run the Database Setup SQL

1. In your Supabase project, go to **SQL Editor** → **New Query**
2. Open `sql/setup.sql` from this project folder
3. Copy all the SQL and paste it into the editor
4. Click **Run** ✅

---

## Step 3: Add Your Supabase Credentials

1. In Supabase, go to **Project Settings → API**
2. Copy your **Project URL** and **anon public key**
3. Open `js/supabase.js` in this project
4. Replace the placeholders:

```js
const SUPABASE_URL = 'https://YOUR_PROJECT_ID.supabase.co';
const SUPABASE_ANON_KEY = 'YOUR_ANON_KEY_HERE';
```

---

## Step 4: Create All 30 Student Accounts

1. Open `seed.html` in your browser (double-click it)
2. Fill in:
   - **Supabase URL** (same as above)
   - **Service Role Key** — from Project Settings → API → `service_role` key (keep this secret!)
   - **Default Student Password** (e.g. `Student@123`)
3. Click **🚀 Create All Accounts**
4. Wait ~30 seconds for all accounts to be created

> ⚠️ The service role key is NOT saved anywhere. It is only used in your browser for this setup.

---

## Step 5: Open the App

Open `index.html` in your browser and login!

| Role | Email (internal) | Password |
|------|-----------------|----------|
| Student | `23331A4201@bustrack.edu` | `Student@123` |
| Admin | `admin@bustrack.edu` | `Admin@123` |
| Driver | `driver@bustrack.edu` | `Driver@123` |

> 💡 Students only type their **roll number** on the login page — the email suffix is added automatically.

---

## How to Use

### 👨‍🎓 As a Student
- Login with your roll number + password
- You'll see the live bus location on the map (Vizag → Vizianagaram route)
- The map updates automatically — no need to refresh!

### 🚌 As a Driver
- Login as Driver
- Click **▶ Start Sharing Location**
- Allow GPS access in your browser
- Your location is sent to all students every few seconds
- Click **⏹ Stop** when you reach the destination

### ⚙️ As Admin
- Login as Admin
- **Today's Attendance**: Mark each student Present or Absent, then click **Save**
- **30-Day Grid**: Visual heatmap of all student attendance for 30 days
- **Analytics**: Attendance % per student with bar charts

---

## 🔧 Troubleshooting

| Issue | Fix |
|-------|-----|
| "Invalid credentials" on login | Run `seed.html` first to create accounts |
| Map not showing | Check internet connection (Leaflet uses OpenStreetMap tiles) |
| Location not updating | Allow GPS in browser; use HTTPS or localhost |
| Attendance not saving | Check that student profiles exist (run seed.html) |

---

## 📁 Project Structure

```
college-bus-tracker/
├── index.html      ← Login page (all roles)
├── student.html    ← Live bus map for students
├── driver.html     ← GPS sharing for driver
├── admin.html      ← Attendance management
├── seed.html       ← One-time account setup
├── css/style.css   ← Styles
├── js/
│   ├── supabase.js ← ⚙️ PUT YOUR CREDENTIALS HERE
│   ├── auth.js     ← Login logic
│   ├── student.js  ← Live tracking
│   ├── driver.js   ← GPS sharing
│   └── admin.js    ← Attendance + analytics
└── sql/setup.sql   ← Run this in Supabase
```
