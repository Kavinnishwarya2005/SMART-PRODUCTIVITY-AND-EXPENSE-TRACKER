# Smart Productivity & Finance Tracker (SPFT) - Complete Development Roadmap

## Project Overview
The Smart Productivity & Finance Tracker is a web-based application that integrates task management with automated expense tracking through bank SMS notifications. This roadmap provides a step-by-step guide to complete your capstone project.

## 🎯 Project Goals
- Automate expense tracking via bank SMS parsing
- Integrate task management with financial tracking
- Provide real-time financial insights and budget monitoring
- Deliver secure, user-friendly web application

## 📋 Prerequisites
- Node.js and npm installed
- Visual Studio Code or similar IDE  
- Git version control
- Basic knowledge of JavaScript, React, and databases
- Access to bank SMS notifications for testing

---

# PHASE 1: PLANNING & SETUP (Week 1)

## Day 1-2: Project Setup & Environment Configuration

### 1.1 Initialize Project Structure
```bash
mkdir spft-project
cd spft-project
mkdir backend frontend
```

### 1.2 Backend Setup
```bash
cd backend
npm init -y
npm install express mongoose dotenv cors helmet bcryptjs jsonwebtoken
npm install -D nodemon
```

### 1.3 Frontend Setup  
```bash
cd ../frontend
npx create-react-app spft-frontend
cd spft-frontend
npm install axios react-router-dom chart.js react-chartjs-2 date-fns
```

### 1.4 Project Structure
```
spft-project/
├── backend/
│   ├── controllers/
│   ├── models/
│   ├── routes/
│   ├── middleware/
│   ├── utils/
│   ├── config/
│   └── server.js
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── utils/
│   │   └── styles/
└── README.md
```

## Day 3-4: Requirements Analysis & Design

### 1.5 Database Schema Design
- User management tables
- Task management tables  
- Expense tracking tables
- SMS processing logs
- Budget management tables

### 1.6 API Endpoint Planning
- Authentication endpoints
- Task CRUD operations
- Expense management APIs
- SMS processing APIs
- Dashboard data APIs

## Day 5-7: Development Environment & Version Control

### 1.7 Git Setup
```bash
git init
git add .
git commit -m "Initial project setup"
git remote add origin <your-repo-url>
git push -u origin main
```

### 1.8 Environment Configuration
Create `.env` files for both backend and frontend with necessary variables.

---

# PHASE 2: BACKEND DEVELOPMENT (Weeks 2-4)

## Week 2: Core Backend Setup

### 2.1 Express Server Setup (Days 1-2)
```javascript
// server.js
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Database connection
mongoose.connect(process.env.MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
});

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/tasks', require('./routes/tasks'));
app.use('/api/expenses', require('./routes/expenses'));
app.use('/api/sms', require('./routes/sms'));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
```

### 2.2 Database Models (Days 3-4)
```javascript
// models/User.js
const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('User', userSchema);

// models/Task.js
const taskSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  description: String,
  priority: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
  status: { type: String, enum: ['pending', 'completed'], default: 'pending' },
  dueDate: Date,
  createdAt: { type: Date, default: Date.now }
});

// models/Expense.js
const expenseSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  amount: { type: Number, required: true },
  category: { type: String, required: true },
  description: String,
  date: { type: Date, default: Date.now },
  paymentMethod: String,
  isFromSMS: { type: Boolean, default: false },
  smsData: Object
});
```

### 2.3 Authentication System (Days 5-7)
```javascript
// controllers/authController.js
const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const registerUser = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    
    // Check if user exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);
    
    // Create user
    const user = new User({
      name,
      email, 
      password: hashedPassword
    });

    await user.save();

    // Generate JWT
    const token = jwt.sign(
      { userId: user._id }, 
      process.env.JWT_SECRET, 
      { expiresIn: '7d' }
    );

    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: { id: user._id, name: user.name, email: user.email }
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};
```

## Week 3: API Development

### 2.4 Task Management APIs (Days 1-3)
```javascript
// controllers/taskController.js
const Task = require('../models/Task');

const createTask = async (req, res) => {
  try {
    const { title, description, priority, dueDate } = req.body;
    
    const task = new Task({
      user: req.userId,
      title,
      description,
      priority,
      dueDate
    });

    await task.save();
    res.status(201).json({ message: 'Task created successfully', task });
  } catch (error) {
    res.status(500).json({ message: 'Error creating task', error: error.message });
  }
};

const getTasks = async (req, res) => {
  try {
    const tasks = await Task.find({ user: req.userId }).sort({ createdAt: -1 });
    res.json(tasks);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching tasks', error: error.message });
  }
};
```

### 2.5 Expense Management APIs (Days 4-7)
```javascript
// controllers/expenseController.js  
const Expense = require('../models/Expense');

const createExpense = async (req, res) => {
  try {
    const { amount, category, description, paymentMethod } = req.body;
    
    const expense = new Expense({
      user: req.userId,
      amount,
      category,
      description,
      paymentMethod
    });

    await expense.save();
    res.status(201).json({ message: 'Expense created successfully', expense });
  } catch (error) {
    res.status(500).json({ message: 'Error creating expense', error: error.message });
  }
};

const getExpenses = async (req, res) => {
  try {
    const { startDate, endDate, category } = req.query;
    let filter = { user: req.userId };

    if (startDate && endDate) {
      filter.date = { $gte: new Date(startDate), $lte: new Date(endDate) };
    }
    
    if (category) {
      filter.category = category;
    }

    const expenses = await Expense.find(filter).sort({ date: -1 });
    res.json(expenses);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching expenses', error: error.message });
  }
};
```

## Week 4: Advanced Features & SMS Foundation

### 2.6 Budget Management (Days 1-3)
```javascript
// models/Budget.js
const budgetSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  category: { type: String, required: true },
  limit: { type: Number, required: true },
  spent: { type: Number, default: 0 },
  month: { type: Number, required: true },
  year: { type: Number, required: true }
});

// controllers/budgetController.js
const checkBudgetLimits = async (userId, category, amount) => {
  const currentMonth = new Date().getMonth() + 1;
  const currentYear = new Date().getFullYear();
  
  const budget = await Budget.findOne({
    user: userId,
    category,
    month: currentMonth,
    year: currentYear
  });

  if (budget && (budget.spent + amount) > budget.limit) {
    return {
      exceeded: true,
      message: `Budget limit exceeded for ${category}. Limit: ${budget.limit}, Spent: ${budget.spent + amount}`
    };
  }
  
  return { exceeded: false };
};
```

### 2.7 SMS Processing Foundation (Days 4-7)
```javascript
// utils/smsParser.js
const parseTransactionSMS = (smsText) => {
  // Regular expressions for different bank formats
  const patterns = {
    amount: /(?:INR|Rs\.?)\s*([0-9,]+(?:\.[0-9]{2})?)/i,
    debit: /(?:debited|debit|paid|purchase)/i,
    credit: /(?:credited|credit|received|deposit)/i,
    account: /(?:a\/c|account)[\s\*]*(\d{4,})/i,
    merchant: /(?:at|from)\s+([A-Z\s]+)/i,
    date: /(\d{2}[-\/]\d{2}[-\/]\d{2,4})/
  };

  const result = {
    amount: null,
    type: null,
    account: null,
    merchant: null,
    date: null,
    isValid: false
  };

  // Extract amount
  const amountMatch = smsText.match(patterns.amount);
  if (amountMatch) {
    result.amount = parseFloat(amountMatch[1].replace(/,/g, ''));
  }

  // Determine transaction type
  if (patterns.debit.test(smsText)) {
    result.type = 'debit';
  } else if (patterns.credit.test(smsText)) {
    result.type = 'credit';
  }

  // Extract other fields
  const accountMatch = smsText.match(patterns.account);
  if (accountMatch) {
    result.account = accountMatch[1];
  }

  result.isValid = result.amount && result.type;
  return result;
};
```

---

# PHASE 3: FRONTEND DEVELOPMENT (Weeks 5-7)

## Week 5: React Setup & Authentication UI

### 3.1 React App Structure (Days 1-2)
```javascript
// src/App.js
import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Tasks from './pages/Tasks';
import Expenses from './pages/Expenses';
import ProtectedRoute from './components/ProtectedRoute';

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="App">
          <Navbar />
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/" element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            } />
            <Route path="/tasks" element={
              <ProtectedRoute>
                <Tasks />
              </ProtectedRoute>
            } />
            <Route path="/expenses" element={
              <ProtectedRoute>
                <Expenses />
              </ProtectedRoute>
            } />
          </Routes>
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;
```

### 3.2 Authentication Context (Days 3-4)
```javascript
// src/context/AuthContext.js
import React, { createContext, useState, useContext, useEffect } from 'react';
import axios from 'axios';

const AuthContext = createContext();

export const useAuth = () => {
  return useContext(AuthContext);
};

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const login = async (email, password) => {
    try {
      const response = await axios.post('/api/auth/login', { email, password });
      const { token, user } = response.data;
      
      localStorage.setItem('token', token);
      setCurrentUser(user);
      
      return { success: true };
    } catch (error) {
      return { success: false, message: error.response.data.message };
    }
  };

  const register = async (name, email, password) => {
    try {
      const response = await axios.post('/api/auth/register', { name, email, password });
      const { token, user } = response.data;
      
      localStorage.setItem('token', token);
      setCurrentUser(user);
      
      return { success: true };
    } catch (error) {
      return { success: false, message: error.response.data.message };
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    setCurrentUser(null);
  };

  const value = {
    currentUser,
    login,
    register,
    logout
  };

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      // Verify token and get user data
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      // Add token verification logic here
    }
    setLoading(false);
  }, []);

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};
```

### 3.3 Login/Register Components (Days 5-7)
```javascript
// src/pages/Login.js
import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const result = await login(email, password);
    
    if (result.success) {
      navigate('/');
    } else {
      setError(result.message);
    }
    
    setLoading(false);
  };

  return (
    <div className="auth-container">
      <form className="auth-form" onSubmit={handleSubmit}>
        <h2>Login to SPFT</h2>
        
        {error && <div className="error-message">{error}</div>}
        
        <div className="form-group">
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        
        <div className="form-group">
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        
        <button type="submit" disabled={loading} className="btn-primary">
          {loading ? 'Logging in...' : 'Login'}
        </button>
        
        <p>
          Don't have an account? <Link to="/register">Register here</Link>
        </p>
      </form>
    </div>
  );
};

export default Login;
```

## Week 6: Core UI Components

### 3.4 Dashboard Component (Days 1-3)
```javascript
// src/pages/Dashboard.js
import React, { useState, useEffect } from 'react';
import { Line, Pie } from 'react-chartjs-2';
import axios from 'axios';

const Dashboard = () => {
  const [stats, setStats] = useState({
    totalIncome: 0,
    totalExpenses: 0,
    pendingTasks: 0,
    completedTasks: 0
  });
  
  const [expenseChartData, setExpenseChartData] = useState({});

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const response = await axios.get('/api/dashboard/stats');
      setStats(response.data.stats);
      setExpenseChartData(response.data.expenseChart);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    }
  };

  return (
    <div className="dashboard">
      <h1>Dashboard</h1>
      
      <div className="stats-grid">
        <div className="stat-card">
          <h3>Total Income</h3>
          <p className="stat-value income">₹{stats.totalIncome}</p>
        </div>
        
        <div className="stat-card">
          <h3>Total Expenses</h3>
          <p className="stat-value expense">₹{stats.totalExpenses}</p>
        </div>
        
        <div className="stat-card">
          <h3>Balance</h3>
          <p className="stat-value balance">₹{stats.totalIncome - stats.totalExpenses}</p>
        </div>
        
        <div className="stat-card">
          <h3>Pending Tasks</h3>
          <p className="stat-value tasks">{stats.pendingTasks}</p>
        </div>
      </div>
      
      <div className="charts-section">
        <div className="chart-container">
          <h3>Expense Categories</h3>
          {expenseChartData.labels && (
            <Pie data={expenseChartData} />
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
```

### 3.5 Task Management UI (Days 4-7)
```javascript
// src/pages/Tasks.js
import React, { useState, useEffect } from 'react';
import TaskForm from '../components/TaskForm';
import TaskList from '../components/TaskList';
import axios from 'axios';

const Tasks = () => {
  const [tasks, setTasks] = useState([]);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    fetchTasks();
  }, []);

  const fetchTasks = async () => {
    try {
      const response = await axios.get('/api/tasks');
      setTasks(response.data);
    } catch (error) {
      console.error('Error fetching tasks:', error);
    }
  };

  const addTask = async (taskData) => {
    try {
      const response = await axios.post('/api/tasks', taskData);
      setTasks([response.data.task, ...tasks]);
    } catch (error) {
      console.error('Error creating task:', error);
    }
  };

  const updateTask = async (taskId, updates) => {
    try {
      await axios.put(`/api/tasks/${taskId}`, updates);
      setTasks(tasks.map(task => 
        task._id === taskId ? { ...task, ...updates } : task
      ));
    } catch (error) {
      console.error('Error updating task:', error);
    }
  };

  const deleteTask = async (taskId) => {
    try {
      await axios.delete(`/api/tasks/${taskId}`);
      setTasks(tasks.filter(task => task._id !== taskId));
    } catch (error) {
      console.error('Error deleting task:', error);
    }
  };

  const filteredTasks = tasks.filter(task => {
    if (filter === 'completed') return task.status === 'completed';
    if (filter === 'pending') return task.status === 'pending';
    return true;
  });

  return (
    <div className="tasks-page">
      <h1>Task Management</h1>
      
      <TaskForm onSubmit={addTask} />
      
      <div className="task-filters">
        <button 
          className={filter === 'all' ? 'active' : ''}
          onClick={() => setFilter('all')}
        >
          All Tasks
        </button>
        <button 
          className={filter === 'pending' ? 'active' : ''}
          onClick={() => setFilter('pending')}
        >
          Pending
        </button>
        <button 
          className={filter === 'completed' ? 'active' : ''}
          onClick={() => setFilter('completed')}
        >
          Completed
        </button>
      </div>
      
      <TaskList 
        tasks={filteredTasks}
        onUpdate={updateTask}
        onDelete={deleteTask}
      />
    </div>
  );
};

export default Tasks;
```

## Week 7: Expense Management UI

### 3.6 Expense Management Components (Days 1-4)
```javascript
// src/pages/Expenses.js
import React, { useState, useEffect } from 'react';
import ExpenseForm from '../components/ExpenseForm';
import ExpenseList from '../components/ExpenseList';
import ExpenseFilters from '../components/ExpenseFilters';
import axios from 'axios';

const Expenses = () => {
  const [expenses, setExpenses] = useState([]);
  const [filteredExpenses, setFilteredExpenses] = useState([]);
  const [categories] = useState(['Food', 'Transport', 'Entertainment', 'Utilities', 'Healthcare', 'Other']);

  useEffect(() => {
    fetchExpenses();
  }, []);

  const fetchExpenses = async () => {
    try {
      const response = await axios.get('/api/expenses');
      setExpenses(response.data);
      setFilteredExpenses(response.data);
    } catch (error) {
      console.error('Error fetching expenses:', error);
    }
  };

  const addExpense = async (expenseData) => {
    try {
      const response = await axios.post('/api/expenses', expenseData);
      const newExpenses = [response.data.expense, ...expenses];
      setExpenses(newExpenses);
      setFilteredExpenses(newExpenses);
    } catch (error) {
      console.error('Error creating expense:', error);
    }
  };

  const applyFilters = (filters) => {
    let filtered = expenses;

    if (filters.category && filters.category !== 'all') {
      filtered = filtered.filter(expense => expense.category === filters.category);
    }

    if (filters.startDate) {
      filtered = filtered.filter(expense => 
        new Date(expense.date) >= new Date(filters.startDate)
      );
    }

    if (filters.endDate) {
      filtered = filtered.filter(expense => 
        new Date(expense.date) <= new Date(filters.endDate)
      );
    }

    setFilteredExpenses(filtered);
  };

  return (
    <div className="expenses-page">
      <h1>Expense Management</h1>
      
      <div className="expenses-layout">
        <div className="expense-form-section">
          <ExpenseForm 
            categories={categories}
            onSubmit={addExpense} 
          />
        </div>
        
        <div className="expense-list-section">
          <ExpenseFilters 
            categories={categories}
            onFilter={applyFilters}
          />
          
          <ExpenseList expenses={filteredExpenses} />
        </div>
      </div>
    </div>
  );
};

export default Expenses;
```

### 3.7 Responsive Design & Styling (Days 5-7)
```css
/* src/styles/main.css */
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
  background-color: #f5f5f5;
  color: #333;
}

.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 20px;
}

/* Navigation */
.navbar {
  background: #fff;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
  padding: 1rem 0;
}

.nav-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.logo {
  font-size: 1.5rem;
  font-weight: bold;
  color: #4f46e5;
}

.nav-links {
  display: flex;
  gap: 2rem;
  list-style: none;
}

.nav-links a {
  text-decoration: none;
  color: #333;
  font-weight: 500;
}

/* Buttons */
.btn-primary {
  background: #4f46e5;
  color: white;
  border: none;
  padding: 0.75rem 1.5rem;
  border-radius: 8px;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 0.2s;
}

.btn-primary:hover {
  background: #3730a3;
}

/* Forms */
.form-group {
  margin-bottom: 1rem;
}

.form-group input,
.form-group select,
.form-group textarea {
  width: 100%;
  padding: 0.75rem;
  border: 2px solid #e5e7eb;
  border-radius: 8px;
  font-size: 1rem;
}

/* Dashboard */
.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 1.5rem;
  margin: 2rem 0;
}

.stat-card {
  background: white;
  padding: 1.5rem;
  border-radius: 12px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.1);
}

.stat-value {
  font-size: 2rem;
  font-weight: bold;
  margin-top: 0.5rem;
}

.stat-value.income { color: #10b981; }
.stat-value.expense { color: #ef4444; }
.stat-value.balance { color: #3b82f6; }

/* Responsive Design */
@media (max-width: 768px) {
  .nav-content {
    flex-direction: column;
    gap: 1rem;
  }
  
  .nav-links {
    flex-direction: column;
    gap: 1rem;
    text-align: center;
  }
  
  .stats-grid {
    grid-template-columns: 1fr;
  }
  
  .expenses-layout {
    flex-direction: column;
  }
}
```

---

# PHASE 4: SMS INTEGRATION (Weeks 8-9)

## Week 8: SMS Parser Development

### 4.1 Advanced SMS Parsing (Days 1-4)
```javascript
// utils/bankSMSParsers.js
class BankSMSParser {
  constructor() {
    this.bankPatterns = {
      'HDFC': {
        patterns: {
          amount: /Rs\.?\s*([0-9,]+(?:\.[0-9]{2})?)/i,
          debit: /debited|spent|paid/i,
          credit: /credited|received/i,
          account: /A\/c\s*[X*]*(\d{4})/i,
          merchant: /at\s+([A-Z0-9\s]+)/i,
          balance: /Avbl\s*bal[:\s]*Rs\.?\s*([0-9,]+(?:\.[0-9]{2})?)/i
        }
      },
      'ICICI': {
        patterns: {
          amount: /INR\s*([0-9,]+(?:\.[0-9]{2})?)/i,
          debit: /debited|withdrawn/i,
          credit: /credited|deposited/i,
          account: /Account\s*[X*]*(\d{4})/i,
          merchant: /from\s+([A-Z0-9\s]+)/i
        }
      },
      'SBI': {
        patterns: {
          amount: /Rs[.\s]*([0-9,]+(?:\.[0-9]{2})?)/i,
          debit: /debited|used/i,
          credit: /credited|added/i,
          account: /ac\s*[X*]*(\d{4})/i
        }
      }
    };
  }

  identifyBank(smsText, sender) {
    // Common bank identifiers
    const bankIdentifiers = {
      'HDFC': ['HDFCBK', 'HDFC', 'HDFCBANK'],
      'ICICI': ['ICICIB', 'ICICI', 'ICICIBANK'],
      'SBI': ['SBIINB', 'SBI', 'SBIPSG'],
      'AXIS': ['AXISBK', 'AXIS'],
      'KOTAK': ['KOTAK', 'KOTAKBK']
    };

    for (const [bank, identifiers] of Object.entries(bankIdentifiers)) {
      if (identifiers.some(id => 
        sender.includes(id) || smsText.toUpperCase().includes(id)
      )) {
        return bank;
      }
    }
    
    return 'UNKNOWN';
  }

  parseTransaction(smsText, sender) {
    const bank = this.identifyBank(smsText, sender);
    const patterns = this.bankPatterns[bank] || this.bankPatterns['HDFC'];
    
    const transaction = {
      bank,
      amount: null,
      type: null,
      account: null,
      merchant: null,
      balance: null,
      date: new Date(),
      originalText: smsText,
      confidence: 0,
      isValid: false
    };

    try {
      // Extract amount
      const amountMatch = smsText.match(patterns.patterns.amount);
      if (amountMatch) {
        transaction.amount = parseFloat(amountMatch[1].replace(/,/g, ''));
        transaction.confidence += 30;
      }

      // Determine transaction type
      if (patterns.patterns.debit.test(smsText)) {
        transaction.type = 'expense';
        transaction.confidence += 25;
      } else if (patterns.patterns.credit.test(smsText)) {
        transaction.type = 'income';
        transaction.confidence += 25;
      }

      // Extract account info
      const accountMatch = smsText.match(patterns.patterns.account);
      if (accountMatch) {
        transaction.account = accountMatch[1];
        transaction.confidence += 15;
      }

      // Extract merchant
      const merchantMatch = smsText.match(patterns.patterns.merchant);
      if (merchantMatch) {
        transaction.merchant = merchantMatch[1].trim();
        transaction.confidence += 10;
      }

      // Extract balance if available
      const balanceMatch = smsText.match(patterns.patterns.balance);
      if (balanceMatch) {
        transaction.balance = parseFloat(balanceMatch[1].replace(/,/g, ''));
        transaction.confidence += 10;
      }

      // Determine category based on merchant
      transaction.category = this.categorizeTransaction(transaction.merchant, smsText);
      
      transaction.isValid = transaction.amount && transaction.type && transaction.confidence >= 50;

    } catch (error) {
      console.error('Error parsing SMS:', error);
      transaction.error = error.message;
    }

    return transaction;
  }

  categorizeTransaction(merchant, smsText) {
    const categoryKeywords = {
      'Food & Dining': ['restaurant', 'cafe', 'food', 'zomato', 'swiggy', 'dominos', 'kfc', 'mcdonald'],
      'Transport': ['uber', 'ola', 'metro', 'bus', 'taxi', 'petrol', 'diesel', 'fuel'],
      'Shopping': ['amazon', 'flipkart', 'mall', 'store', 'shopping', 'myntra', 'ajio'],
      'Entertainment': ['movie', 'netflix', 'spotify', 'theatre', 'bookmyshow'],
      'Utilities': ['electricity', 'water', 'gas', 'internet', 'mobile', 'recharge'],
      'Healthcare': ['hospital', 'pharmacy', 'doctor', 'medical', 'clinic'],
      'ATM': ['atm', 'cash withdrawal'],
      'Transfer': ['transfer', 'neft', 'imps', 'upi']
    };

    const text = (merchant || smsText).toLowerCase();
    
    for (const [category, keywords] of Object.entries(categoryKeywords)) {
      if (keywords.some(keyword => text.includes(keyword))) {
        return category;
      }
    }
    
    return 'Other';
  }
}

module.exports = BankSMSParser;
```

### 4.2 SMS Processing API (Days 5-7)
```javascript
// controllers/smsController.js
const BankSMSParser = require('../utils/bankSMSParsers');
const Expense = require('../models/Expense');
const SMSLog = require('../models/SMSLog');

const parser = new BankSMSParser();

const processSMS = async (req, res) => {
  try {
    const { message, sender, timestamp } = req.body;
    
    // Log the incoming SMS
    const smsLog = new SMSLog({
      user: req.userId,
      message,
      sender,
      timestamp: timestamp || new Date(),
      processed: false
    });

    // Parse the SMS
    const transaction = parser.parseTransaction(message, sender);
    
    if (transaction.isValid && transaction.type === 'expense') {
      // Create expense record
      const expense = new Expense({
        user: req.userId,
        amount: transaction.amount,
        category: transaction.category,
        description: `${transaction.bank} - ${transaction.merchant || 'Transaction'}`,
        paymentMethod: transaction.bank,
        isFromSMS: true,
        smsData: transaction,
        date: transaction.date
      });

      await expense.save();
      
      // Update SMS log
      smsLog.processed = true;
      smsLog.expenseId = expense._id;
      smsLog.parsedData = transaction;
      
      await smsLog.save();

      // Check budget limits
      const budgetCheck = await checkBudgetLimits(req.userId, transaction.category, transaction.amount);
      
      res.json({
        success: true,
        message: 'SMS processed successfully',
        expense,
        transaction,
        budgetWarning: budgetCheck.exceeded ? budgetCheck.message : null
      });
    } else {
      smsLog.processed = true;
      smsLog.parsedData = transaction;
      await smsLog.save();
      
      res.json({
        success: false,
        message: 'SMS could not be processed as expense',
        transaction,
        reason: !transaction.isValid ? 'Invalid transaction data' : 'Not an expense transaction'
      });
    }
  } catch (error) {
    console.error('Error processing SMS:', error);
    res.status(500).json({ message: 'Error processing SMS', error: error.message });
  }
};

// Get SMS processing logs
const getSMSLogs = async (req, res) => {
  try {
    const { page = 1, limit = 20, processed } = req.query;
    
    let filter = { user: req.userId };
    if (processed !== undefined) {
      filter.processed = processed === 'true';
    }

    const logs = await SMSLog.find(filter)
      .sort({ timestamp: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .populate('expenseId');

    const total = await SMSLog.countDocuments(filter);

    res.json({
      logs,
      totalPages: Math.ceil(total / limit),
      currentPage: page
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching SMS logs', error: error.message });
  }
};

module.exports = {
  processSMS,
  getSMSLogs
};
```

## Week 9: SMS Integration Frontend

### 4.3 SMS Management UI (Days 1-4)
```javascript
// src/pages/SMSManagement.js
import React, { useState, useEffect } from 'react';
import SMSProcessor from '../components/SMSProcessor';
import SMSLogs from '../components/SMSLogs';
import axios from 'axios';

const SMSManagement = () => {
  const [logs, setLogs] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    processed: 0,
    failed: 0
  });

  useEffect(() => {
    fetchSMSLogs();
    fetchStats();
  }, []);

  const fetchSMSLogs = async () => {
    try {
      const response = await axios.get('/api/sms/logs');
      setLogs(response.data.logs);
    } catch (error) {
      console.error('Error fetching SMS logs:', error);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await axios.get('/api/sms/stats');
      setStats(response.data);
    } catch (error) {
      console.error('Error fetching SMS stats:', error);
    }
  };

  const processSMSManually = async (smsData) => {
    try {
      const response = await axios.post('/api/sms/process', smsData);
      
      if (response.data.success) {
        alert('SMS processed successfully!');
        fetchSMSLogs();
        fetchStats();
      } else {
        alert(`Failed to process SMS: ${response.data.reason}`);
      }
    } catch (error) {
      alert('Error processing SMS');
      console.error(error);
    }
  };

  return (
    <div className="sms-management">
      <h1>SMS Management</h1>
      
      <div className="sms-stats">
        <div className="stat-card">
          <h3>Total SMS</h3>
          <p>{stats.total}</p>
        </div>
        <div className="stat-card">
          <h3>Processed</h3>
          <p>{stats.processed}</p>
        </div>
        <div className="stat-card">
          <h3>Failed</h3>
          <p>{stats.failed}</p>
        </div>
      </div>
      
      <div className="sms-sections">
        <div className="manual-processor">
          <h2>Manual SMS Processing</h2>
          <SMSProcessor onProcess={processSMSManually} />
        </div>
        
        <div className="sms-logs-section">
          <h2>SMS Processing Logs</h2>
          <SMSLogs logs={logs} onRefresh={fetchSMSLogs} />
        </div>
      </div>
    </div>
  );
};

export default SMSManagement;
```

### 4.4 SMS Processor Component (Days 5-7)
```javascript
// src/components/SMSProcessor.js
import React, { useState } from 'react';

const SMSProcessor = ({ onProcess }) => {
  const [smsData, setSmsData] = useState({
    message: '',
    sender: '',
    timestamp: ''
  });
  const [processing, setProcessing] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setProcessing(true);
    
    await onProcess({
      ...smsData,
      timestamp: smsData.timestamp || new Date().toISOString()
    });
    
    setSmsData({ message: '', sender: '', timestamp: '' });
    setProcessing(false);
  };

  const handleSampleSMS = () => {
    setSmsData({
      message: "Your A/c XX1234 is debited with Rs.2,500.00 on 15-Dec-23 at AMAZON INDIA. Avbl bal Rs.15,750.00",
      sender: "HDFCBK",
      timestamp: new Date().toISOString()
    });
  };

  return (
    <div className="sms-processor">
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>SMS Message</label>
          <textarea
            value={smsData.message}
            onChange={(e) => setSmsData({...smsData, message: e.target.value})}
            placeholder="Paste the bank SMS message here..."
            rows="4"
            required
          />
        </div>
        
        <div className="form-group">
          <label>Sender</label>
          <input
            type="text"
            value={smsData.sender}
            onChange={(e) => setSmsData({...smsData, sender: e.target.value})}
            placeholder="e.g., HDFCBK, ICICI, SBI"
            required
          />
        </div>
        
        <div className="form-group">
          <label>Timestamp (Optional)</label>
          <input
            type="datetime-local"
            value={smsData.timestamp}
            onChange={(e) => setSmsData({...smsData, timestamp: e.target.value})}
          />
        </div>
        
        <div className="form-actions">
          <button type="button" onClick={handleSampleSMS} className="btn-secondary">
            Load Sample SMS
          </button>
          <button type="submit" disabled={processing} className="btn-primary">
            {processing ? 'Processing...' : 'Process SMS'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default SMSProcessor;
```

---

# PHASE 5: DATABASE IMPLEMENTATION (Week 10)

## Week 10: Database Optimization & Advanced Features

### 5.1 Database Schema Refinement (Days 1-2)
```javascript
// models/enhanced models
// Enhanced User Model
const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  preferences: {
    defaultCategories: [String],
    budgetAlerts: { type: Boolean, default: true },
    smsAutoProcessing: { type: Boolean, default: false }
  },
  createdAt: { type: Date, default: Date.now },
  lastActive: { type: Date, default: Date.now }
});

// Enhanced Budget Model
const budgetSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  category: { type: String, required: true },
  limit: { type: Number, required: true },
  spent: { type: Number, default: 0 },
  month: { type: Number, required: true },
  year: { type: Number, required: true },
  alerts: [{
    percentage: Number,
    triggered: { type: Boolean, default: false },
    triggeredAt: Date
  }],
  isActive: { type: Boolean, default: true }
});

// SMS Log Model
const smsLogSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  message: { type: String, required: true },
  sender: { type: String, required: true },
  timestamp: { type: Date, required: true },
  processed: { type: Boolean, default: false },
  expenseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Expense' },
  parsedData: {
    bank: String,
    amount: Number,
    type: String,
    category: String,
    merchant: String,
    confidence: Number,
    isValid: Boolean,
    error: String
  },
  processingAttempts: { type: Number, default: 0 },
  lastProcessedAt: Date
});

// Notification Model
const notificationSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type: { 
    type: String, 
    enum: ['budget_alert', 'task_reminder', 'sms_processed', 'monthly_report'],
    required: true 
  },
  title: { type: String, required: true },
  message: { type: String, required: true },
  data: mongoose.Schema.Types.Mixed,
  read: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
});
```

### 5.2 Database Indexing & Performance (Days 3-4)
```javascript
// Database indexes for performance
// Add to your MongoDB setup

// User indexes
userSchema.index({ email: 1 });
userSchema.index({ lastActive: -1 });

// Task indexes
taskSchema.index({ user: 1, status: 1 });
taskSchema.index({ user: 1, dueDate: 1 });
taskSchema.index({ user: 1, createdAt: -1 });

// Expense indexes
expenseSchema.index({ user: 1, date: -1 });
expenseSchema.index({ user: 1, category: 1, date: -1 });
expenseSchema.index({ user: 1, isFromSMS: 1 });

// Budget indexes
budgetSchema.index({ user: 1, category: 1, month: 1, year: 1 }, { unique: true });

// SMS Log indexes
smsLogSchema.index({ user: 1, timestamp: -1 });
smsLogSchema.index({ user: 1, processed: 1 });

// Notification indexes
notificationSchema.index({ user: 1, read: 1, createdAt: -1 });

// Database aggregation functions
const getExpenseSummary = async (userId, startDate, endDate) => {
  return await Expense.aggregate([
    {
      $match: {
        user: new mongoose.Types.ObjectId(userId),
        date: { $gte: startDate, $lte: endDate }
      }
    },
    {
      $group: {
        _id: '$category',
        total: { $sum: '$amount' },
        count: { $sum: 1 },
        avgAmount: { $avg: '$amount' }
      }
    },
    {
      $sort: { total: -1 }
    }
  ]);
};

const getMonthlyTrends = async (userId, months = 6) => {
  const startDate = new Date();
  startDate.setMonth(startDate.getMonth() - months);
  
  return await Expense.aggregate([
    {
      $match: {
        user: new mongoose.Types.ObjectId(userId),
        date: { $gte: startDate }
      }
    },
    {
      $group: {
        _id: {
          year: { $year: '$date' },
          month: { $month: '$date' }
        },
        total: { $sum: '$amount' },
        count: { $sum: 1 }
      }
    },
    {
      $sort: { '_id.year': 1, '_id.month': 1 }
    }
  ]);
};
```

### 5.3 Data Migration & Seeding (Days 5-7)
```javascript
// scripts/seedDatabase.js
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Category = require('../models/Category');

const categories = [
  { name: 'Food & Dining', icon: '🍽️', color: '#ff6b6b' },
  { name: 'Transport', icon: '🚗', color: '#4ecdc4' },
  { name: 'Entertainment', icon: '🎬', color: '#45b7d1' },
  { name: 'Shopping', icon: '🛍️', color: '#96ceb4' },
  { name: 'Utilities', icon: '💡', color: '#feca57' },
  { name: 'Healthcare', icon: '🏥', color: '#ff9ff3' },
  { name: 'Education', icon: '📚', color: '#54a0ff' },
  { name: 'Other', icon: '📝', color: '#8395a7' }
];

const seedDatabase = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    
    // Clear existing categories
    await Category.deleteMany({});
    
    // Create categories
    await Category.insertMany(categories);
    
    console.log('Database seeded successfully');
  } catch (error) {
    console.error('Error seeding database:', error);
  } finally {
    mongoose.connection.close();
  }
};

// Migration script for existing data
const migrateExpenseCategories = async () => {
  try {
    // Update expenses with old category names
    const categoryMapping = {
      'food': 'Food & Dining',
      'travel': 'Transport',
      'transport': 'Transport',
      'entertainment': 'Entertainment',
      'shopping': 'Shopping',
      'utilities': 'Utilities',
      'health': 'Healthcare',
      'healthcare': 'Healthcare'
    };

    for (const [oldCategory, newCategory] of Object.entries(categoryMapping)) {
      await Expense.updateMany(
        { category: oldCategory },
        { $set: { category: newCategory } }
      );
    }
    
    console.log('Categories migrated successfully');
  } catch (error) {
    console.error('Migration error:', error);
  }
};

if (require.main === module) {
  seedDatabase();
}
```

---

# PHASE 6: TESTING & DEPLOYMENT (Weeks 11-12)

## Week 11: Testing Implementation

### 6.1 Backend Testing (Days 1-3)
```javascript
// Install testing dependencies
// npm install --save-dev jest supertest mongodb-memory-server

// tests/auth.test.js
const request = require('supertest');
const app = require('../server');
const User = require('../models/User');

describe('Authentication', () => {
  beforeEach(async () => {
    await User.deleteMany({});
  });

  describe('POST /api/auth/register', () => {
    it('should register a new user', async () => {
      const userData = {
        name: 'Test User',
        email: 'test@example.com',
        password: 'password123'
      };

      const response = await request(app)
        .post('/api/auth/register')
        .send(userData)
        .expect(201);

      expect(response.body.message).toBe('User registered successfully');
      expect(response.body.token).toBeDefined();
    });

    it('should not register user with existing email', async () => {
      const userData = {
        name: 'Test User',
        email: 'test@example.com', 
        password: 'password123'
      };

      await request(app).post('/api/auth/register').send(userData);

      const response = await request(app)
        .post('/api/auth/register')
        .send(userData)
        .expect(400);

      expect(response.body.message).toBe('User already exists');
    });
  });
});

// tests/sms.test.js
const BankSMSParser = require('../utils/bankSMSParsers');

describe('SMS Parser', () => {
  let parser;

  beforeEach(() => {
    parser = new BankSMSParser();
  });

  it('should parse HDFC debit SMS correctly', () => {
    const smsText = "Your A/c XX1234 is debited with Rs.2,500.00 on 15-Dec-23 at AMAZON INDIA. Avbl bal Rs.15,750.00";
    const result = parser.parseTransaction(smsText, 'HDFCBK');

    expect(result.isValid).toBe(true);
    expect(result.amount).toBe(2500);
    expect(result.type).toBe('expense');
    expect(result.bank).toBe('HDFC');
    expect(result.category).toBe('Shopping');
  });

  it('should handle invalid SMS gracefully', () => {
    const smsText = "This is not a transaction SMS";
    const result = parser.parseTransaction(smsText, 'UNKNOWN');

    expect(result.isValid).toBe(false);
    expect(result.amount).toBeNull();
  });
});

// Package.json test scripts
{
  "scripts": {
    "test": "jest",
    "test:watch": "jest --watch",
    "test:coverage": "jest --coverage"
  }
}
```

### 6.2 Frontend Testing (Days 4-5)
```javascript
// Install testing dependencies
// npm install --save-dev @testing-library/react @testing-library/jest-dom @testing-library/user-event

// src/components/__tests__/TaskForm.test.js
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import TaskForm from '../TaskForm';

describe('TaskForm', () => {
  const mockOnSubmit = jest.fn();

  beforeEach(() => {
    mockOnSubmit.mockClear();
  });

  it('renders all form fields', () => {
    render(<TaskForm onSubmit={mockOnSubmit} />);
    
    expect(screen.getByPlaceholderText('Task title')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Task description')).toBeInTheDocument();
    expect(screen.getByLabelText('Priority')).toBeInTheDocument();
    expect(screen.getByLabelText('Due Date')).toBeInTheDocument();
  });

  it('submits form with correct data', async () => {
    render(<TaskForm onSubmit={mockOnSubmit} />);
    
    const titleInput = screen.getByPlaceholderText('Task title');
    const descInput = screen.getByPlaceholderText('Task description');
    const prioritySelect = screen.getByLabelText('Priority');
    const submitButton = screen.getByRole('button', { name: /add task/i });

    fireEvent.change(titleInput, { target: { value: 'Test Task' } });
    fireEvent.change(descInput, { target: { value: 'Test Description' } });
    fireEvent.change(prioritySelect, { target: { value: 'high' } });
    
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(mockOnSubmit).toHaveBeenCalledWith({
        title: 'Test Task',
        description: 'Test Description',
        priority: 'high',
        dueDate: expect.any(String)
      });
    });
  });
});

// src/utils/__tests__/formatters.test.js
import { formatCurrency, formatDate } from '../formatters';

describe('Formatters', () => {
  describe('formatCurrency', () => {
    it('formats currency correctly', () => {
      expect(formatCurrency(1000)).toBe('₹1,000.00');
      expect(formatCurrency(1234.56)).toBe('₹1,234.56');
      expect(formatCurrency(0)).toBe('₹0.00');
    });
  });

  describe('formatDate', () => {
    it('formats date correctly', () => {
      const date = new Date('2023-12-15');
      expect(formatDate(date)).toBe('15 Dec 2023');
    });
  });
});
```

### 6.3 Integration Testing (Days 6-7)
```javascript
// tests/integration/expense.integration.test.js
const request = require('supertest');
const app = require('../../server');
const User = require('../../models/User');
const Expense = require('../../models/Expense');

describe('Expense Integration Tests', () => {
  let userToken;
  let userId;

  beforeEach(async () => {
    await User.deleteMany({});
    await Expense.deleteMany({});

    // Create test user
    const userResponse = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Test User',
        email: 'test@example.com',
        password: 'password123'
      });

    userToken = userResponse.body.token;
    userId = userResponse.body.user.id;
  });

  it('should create expense and update dashboard stats', async () => {
    // Create expense
    await request(app)
      .post('/api/expenses')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        amount: 1000,
        category: 'Food & Dining',
        description: 'Lunch'
      })
      .expect(201);

    // Check dashboard stats
    const statsResponse = await request(app)
      .get('/api/dashboard/stats')
      .set('Authorization', `Bearer ${userToken}`)
      .expect(200);

    expect(statsResponse.body.stats.totalExpenses).toBe(1000);
  });

  it('should process SMS and create expense', async () => {
    const smsData = {
      message: "Your A/c XX1234 is debited with Rs.500.00 on 15-Dec-23 at RESTAURANT. Avbl bal Rs.15,000.00",
      sender: "HDFCBK"
    };

    const smsResponse = await request(app)
      .post('/api/sms/process')
      .set('Authorization', `Bearer ${userToken}`)
      .send(smsData)
      .expect(200);

    expect(smsResponse.body.success).toBe(true);
    expect(smsResponse.body.expense.amount).toBe(500);

    // Verify expense was created
    const expensesResponse = await request(app)
      .get('/api/expenses')
      .set('Authorization', `Bearer ${userToken}`)
      .expect(200);

    expect(expensesResponse.body.length).toBe(1);
    expect(expensesResponse.body[0].isFromSMS).toBe(true);
  });
});
```

## Week 12: Production Deployment

### 6.4 Environment Setup (Days 1-2)
```javascript
// Production environment configuration
// backend/.env.production
NODE_ENV=production
PORT=3000
MONGODB_URI=your_production_mongodb_uri
JWT_SECRET=your_super_secure_jwt_secret_key
CORS_ORIGIN=https://your-frontend-domain.com

// frontend/.env.production
REACT_APP_API_URL=https://your-backend-api.com/api
REACT_APP_APP_NAME=Smart Productivity & Finance Tracker

// Production build scripts
// backend/package.json
{
  "scripts": {
    "start": "node server.js",
    "dev": "nodemon server.js",
    "build": "echo 'No build step required for Node.js'",
    "test": "jest",
    "test:prod": "NODE_ENV=test jest"
  }
}

// frontend/package.json
{
  "scripts": {
    "build": "react-scripts build",
    "start": "serve -s build",
    "dev": "react-scripts start"
  }
}
```

### 6.5 Backend Deployment (Days 3-4)
```yaml
# Deploy to Railway/Render
# railway.toml or render.yaml

# For Railway
[build]
command = "npm install"

[start]
command = "npm start"

# For Render (render.yaml)
services:
  - type: web
    name: spft-backend
    env: node
    buildCommand: npm install
    startCommand: npm start
    envVars:
      - key: NODE_ENV
        value: production
      - key: MONGODB_URI
        fromDatabase:
          name: spft-db
          property: connectionString
```

### 6.6 Frontend Deployment (Days 5-6)
```javascript
// Deploy to Vercel
// vercel.json
{
  "version": 2,
  "builds": [
    {
      "src": "package.json",
      "use": "@vercel/static-build",
      "config": {
        "distDir": "build"
      }
    }
  ],
  "routes": [
    {
      "src": "/static/(.*)",
      "headers": {
        "cache-control": "s-maxage=31536000,immutable"
      },
      "dest": "/static/$1"
    },
    {
      "src": "/(.*)",
      "dest": "/index.html"
    }
  ]
}

// Deploy to Netlify
// netlify.toml
[build]
  publish = "build"
  command = "npm run build"

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200

# Environment variables setup for deployment platforms
```

### 6.7 Production Monitoring (Day 7)
```javascript
// Production monitoring and logging
// utils/logger.js
const winston = require('winston');

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { service: 'spft-api' },
  transports: [
    new winston.transports.File({ filename: 'error.log', level: 'error' }),
    new winston.transports.File({ filename: 'combined.log' })
  ]
});

if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: winston.format.simple()
  }));
}

module.exports = logger;

// Error monitoring middleware
const errorHandler = (err, req, res, next) => {
  logger.error(err.message, {
    error: err.stack,
    url: req.url,
    method: req.method,
    userId: req.userId
  });

  if (process.env.NODE_ENV === 'production') {
    res.status(500).json({ message: 'Internal server error' });
  } else {
    res.status(500).json({ message: err.message, stack: err.stack });
  }
};

// Performance monitoring
const responseTime = require('response-time');
app.use(responseTime((req, res, time) => {
  logger.info(`${req.method} ${req.url} - ${time}ms`);
}));
```

---

# 🚀 DEPLOYMENT CHECKLIST

## Pre-Deployment
- [ ] All tests passing
- [ ] Environment variables configured  
- [ ] Database backed up
- [ ] HTTPS certificates ready
- [ ] Domain configured
- [ ] API documentation complete

## Backend Deployment
- [ ] Database connected and seeded
- [ ] Environment variables set
- [ ] CORS configured for frontend domain
- [ ] API endpoints tested
- [ ] Error handling implemented
- [ ] Logging configured

## Frontend Deployment  
- [ ] Build process successful
- [ ] API URLs updated for production
- [ ] Static assets optimized
- [ ] Routes configured correctly
- [ ] Performance metrics checked

## Post-Deployment
- [ ] Full application testing
- [ ] Performance monitoring setup
- [ ] User acceptance testing
- [ ] Documentation updated
- [ ] Backup procedures verified

---

# 📚 ADDITIONAL RESOURCES

## Learning Materials
- [React.js Documentation](https://reactjs.org/docs)
- [Node.js Best Practices](https://github.com/goldbergyoni/nodebestpractices)
- [MongoDB University](https://university.mongodb.com/)
- [Express.js Guide](https://expressjs.com/en/guide/routing.html)

## Tools & Libraries
- [Chart.js for Data Visualization](https://www.chartjs.org/)
- [Axios for HTTP Requests](https://axios-http.com/)
- [Mongoose for MongoDB](https://mongoosejs.com/)
- [JWT for Authentication](https://jwt.io/)

## Deployment Platforms
- **Frontend**: Vercel, Netlify, GitHub Pages
- **Backend**: Railway, Render, Heroku
- **Database**: MongoDB Atlas, PlanetScale

---

# 🎯 SUCCESS METRICS

## Technical Achievements
- ✅ Full-stack web application deployed
- ✅ SMS processing with 80%+ accuracy
- ✅ Real-time expense tracking
- ✅ Responsive mobile-friendly design
- ✅ Secure authentication system

## Academic Goals
- ✅ Comprehensive project documentation
- ✅ Technical presentation ready
- ✅ Code quality and best practices
- ✅ Test coverage > 70%
- ✅ Performance optimization

**Total Development Time: 12 weeks**
**Estimated Effort: 20-25 hours per week**

Good luck with your capstone project! Follow this roadmap step by step, and you'll successfully complete your Smart Productivity & Finance Tracker application.