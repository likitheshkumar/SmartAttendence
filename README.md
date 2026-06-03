# 🎓 Smart Attendance System

### Intelligent Attendance Management Made Simple

Automate attendance tracking with modern technology, real-time monitoring, and powerful analytics.

![Platform](https://img.shields.io/badge/Platform-Web-blue)
![Frontend](https://img.shields.io/badge/Frontend-React%20%2B%20TypeScript-3178c6)
![Backend](https://img.shields.io/badge/Backend-Supabase-3ecf8e)
![Deploy](https://img.shields.io/badge/Deploy-Vercel-black)
![Status](https://img.shields.io/badge/Status-Active-success)

---

## 📌 Overview

Smart Attendance System is a modern, web-based attendance management platform designed for educational institutions. It eliminates manual tracking, reduces errors, and provides real-time insights through an intuitive dashboard — accessible from any device.

---

## ✨ Features

### 👨‍🎓 Student Management
- Add and manage student records
- Search and filter students instantly
- Store student information securely

### ✅ Attendance Tracking
- Mark attendance digitally with real-time updates
- View complete attendance history per student
- Generate and export attendance reports

### 📊 Analytics Dashboard
- Monthly attendance statistics
- Student performance insights
- Data visualizations for quick decision-making

### 🔐 Secure Authentication
- User login and registration via Supabase Auth
- Role-based access control for staff and admins
- Secure data management

### 📱 Responsive Design
- Mobile-friendly interface
- Modern UI built with React + Tailwind CSS
- Fast and smooth experience on all devices

---

## 🛠️ Tech Stack

| Layer      | Technology                    |
|------------|-------------------------------|
| Frontend   | React, TypeScript, Vite       |
| Styling    | Tailwind CSS                  |
| Backend    | Supabase (Auth + Database)    |
| Database   | PostgreSQL (via Supabase)     |
| Deployment | Vercel                        |
| Tooling    | ESLint, Bun                   |

---

## 📂 Project Structure

```
SmartAttendence/
│
├── src/
│   ├── components/
│   ├── pages/
│   ├── hooks/
│   ├── lib/
│   └── types/
├── supabase/
│   └── migrations/
├── public/
├── server/
├── vercel.json
├── vite.config.ts
└── package.json
```

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ or Bun
- Supabase account

### Installation

```bash
# Clone the repository
git clone https://github.com/likitheshkumar/SmartAttendence.git
cd SmartAttendence

# Install dependencies
bun install

# Set up environment variables
cp .env.example .env
# Add your Supabase URL and anon key to .env

# Start the development server
bun run dev
```

---

## 🔑 Environment Variables

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

---

## 🌐 Deployment

This project is configured for deployment on **Vercel**. Simply connect your GitHub repo to Vercel and add the environment variables in the project settings.

---

## 📄 License

This project is open source and available under the [MIT License](LICENSE).

---

> Built by [Likithesh Kumar](https://github.com/likitheshkumar)
