// Smart Productivity & Finance Tracker (SPFT) Application
class SPFTApp {
    constructor() {
        this.tasks = [];
        this.expenses = [];
        this.currentEditingTask = null;
        this.currentEditingExpense = null;
        this.expenseChart = null;
        this.confirmCallback = null;
        this.user = null;
        this.db = null;
        this.auth = null;
        this.isOnline = false;
        this.unsubscribeTasks = null;
        this.unsubscribeExpenses = null;
        
        this.firebaseConfig = {
            apiKey: "AIzaSyCfFOPYgUeC2hFtvYqe_TqPAsSECRviWMM",
            authDomain: "smsbank-f739e.firebaseapp.com",
            projectId: "smsbank-f739e",
            storageBucket: "smsbank-f739e.firebasestorage.app",
            messagingSenderId: "459782836003",
            appId: "1:459782836003:web:6296ca7a45e88cfb0a8696",
            measurementId: "G-11TBH88S4J"
        };

        // Categories configuration
        this.categories = [
            {id: "food", name: "Food & Dining", emoji: "🍽️", color: "#ff6b6b"},
            {id: "transport", name: "Transport", emoji: "🚗", color: "#4ecdc4"},
            {id: "shopping", name: "Shopping", emoji: "🛍️", color: "#45b7d1"},
            {id: "utilities", name: "Utilities", emoji: "💡", color: "#96ceb4"},
            {id: "entertainment", name: "Entertainment", emoji: "🎬", color: "#feca57"},
            {id: "healthcare", name: "Healthcare", emoji: "🏥", color: "#ff9ff3"},
            {id: "other", name: "Other", emoji: "📝", color: "#8395a7"}
        ];

        // Sample SMS messages for testing
        this.sampleSMS = [
            "Your A/c XX1234 is debited with Rs.2,500.00 on 10-Aug-25 at AMAZON INDIA. Avbl bal Rs.15,750.00",
            "HDFC Bank: Rs 1200.00 debited from A/c **4567 on 10-Aug-25 at ZOMATO ONLINE. Available Balance: Rs 45,230.50",
            "SBI: Rs.750.00 debited from your account XXXX9876 for UPI transaction at UBER INDIA on 09-Aug-25.",
            "ICICI Bank: INR 3500.00 withdrawn from A/c **2341 at PVR CINEMAS COIMBATORE on 08-Aug-25 14:25.",
            "Your AXIS Bank A/c **7890 is debited Rs.900.00 on 07-Aug-25 at NETFLIX.COM. Avl Bal: Rs.28,470.00"
        ];

        // Initialize when DOM is ready
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => this.initialize());
        } else {
            this.initialize();
        }
    }

    async initialize() {
        console.log('Initializing SPFT App...');
        
        try {
            // Initialize Firebase
            await this.initializeFirebase();
            
            // Setup auth state listener
            this.setupAuthListener();
            
            // Load data and setup UI
            this.setupEventListeners();
            this.initSampleSMS();
            this.setCurrentDate();
            
            console.log('SPFT App initialized successfully');
        } catch (error) {
            console.error('Error initializing app:', error);
            this.showMessage('Error initializing app. Using offline mode.', 'warning');
            this.loadLocalData();
        }
    }

    // Firebase Initialization
    async initializeFirebase() {
        try {
            // Initialize Firebase
            firebase.initializeApp(this.firebaseConfig);
            this.db = firebase.firestore();
            this.auth = firebase.auth();
            
            console.log('Firebase initialized successfully');
            
            // Enable offline persistence
            await this.db.enablePersistence({
                synchronizeTabs: true
            });
            
            console.log('Offline persistence enabled');
            this.isOnline = true;
        } catch (error) {
            console.error('Firebase initialization error:', error);
            this.isOnline = false;
            throw error;
        }
    }

    // Authentication Management
    setupAuthListener() {
        firebase.auth().onAuthStateChanged(async (user) => {
            console.log('Auth state changed, user:', user);
            
            if (user) {
                this.user = user;
                await this.handleUserLogin(user);
            } else {
                this.handleUserLogout();
            }
        });
    }

    async handleUserLogin(user) {
        console.log('User logged in:', user.email);
        this.user = user;
        
        // Update UI
        this.updateAuthUI(true);
        
        // Setup Firestore listeners for real-time data
        await this.setupFirestoreListeners();
        
        this.showMessage(`Welcome back, ${user.email}`, 'success');
    }

    handleUserLogout() {
        console.log('User logged out');
        
        // Remove Firestore listeners
        this.removeFirestoreListeners();
        
        this.user = null;
        this.updateAuthUI(false);
        
        // Switch to auth tab
        this.switchTab('auth-tab');
        
        // Clear data
        this.tasks = [];
        this.expenses = [];
        this.renderTasks();
        this.renderExpenses();
        this.updateDashboard();
    }

    // Firestore Real-time Listeners
    async setupFirestoreListeners() {
        if (!this.user) {
            console.log('No user logged in, skipping Firestore listeners');
            return;
        }

        try {
            console.log('Setting up Firestore listeners for user:', this.user.uid);

            // Remove existing listeners if any
            this.removeFirestoreListeners();

            // Task Listener - Real-time updates for tasks
            this.unsubscribeTasks = this.db
                .collection('users')
                .doc(this.user.uid)
                .collection('tasks')
                .orderBy('createdAt', 'desc')
                .onSnapshot((snapshot) => {
                    console.log('Tasks snapshot received:', snapshot.size, 'documents');
                    this.tasks = [];
                    snapshot.forEach((doc) => {
                        this.tasks.push({
                            id: doc.id,
                            ...doc.data()
                        });
                    });
                    this.renderTasks();
                    this.updateDashboard();
                    console.log('Tasks loaded from Firestore:', this.tasks.length);
                }, (error) => {
                    console.error('Error listening to tasks:', error);
                    this.showMessage('Error loading tasks', 'error');
                });

            // Expense Listener - Real-time updates for expenses
            this.unsubscribeExpenses = this.db
                .collection('users')
                .doc(this.user.uid)
                .collection('expenses')
                .orderBy('date', 'desc')
                .onSnapshot((snapshot) => {
                    console.log('Expenses snapshot received:', snapshot.size, 'documents');
                    this.expenses = [];
                    snapshot.forEach((doc) => {
                        this.expenses.push({
                            id: doc.id,
                            ...doc.data()
                        });
                    });
                    this.renderExpenses();
                    this.updateDashboard();
                    console.log('Expenses loaded from Firestore:', this.expenses.length);
                }, (error) => {
                    console.error('Error listening to expenses:', error);
                    this.showMessage('Error loading expenses', 'error');
                });

            console.log('Firestore listeners setup completed');

        } catch (error) {
            console.error('Error setting up Firestore listeners:', error);
            this.showMessage('Error setting up data sync', 'error');
        }
    }

    removeFirestoreListeners() {
        if (this.unsubscribeTasks) {
            this.unsubscribeTasks();
            this.unsubscribeTasks = null;
            console.log('Tasks listener removed');
        }
        if (this.unsubscribeExpenses) {
            this.unsubscribeExpenses();
            this.unsubscribeExpenses = null;
            console.log('Expenses listener removed');
        }
    }

    updateAuthUI(isLoggedIn) {
        const authSection = document.getElementById('authSection');
        const loginSection = document.getElementById('loginSection');
        const userEmail = document.getElementById('userEmail');
        
        if (isLoggedIn && this.user) {
            authSection.style.display = 'block';
            loginSection.style.display = 'none';
            userEmail.textContent = this.user.email;
            
            // Show main tabs, hide auth tab
            document.querySelectorAll('.tab-btn').forEach(btn => btn.style.display = 'inline-block');
            document.getElementById('auth-tab').classList.remove('active');
        } else {
            authSection.style.display = 'none';
            loginSection.style.display = 'block';
            
            // Hide main tabs, show auth tab
            document.querySelectorAll('.tab-btn').forEach(btn => btn.style.display = 'none');
            document.getElementById('auth-tab').classList.add('active');
        }
    }

    async signIn(email, password) {
        try {
            await firebase.auth().signInWithEmailAndPassword(email, password);
            this.showMessage('Signed in successfully', 'success');
        } catch (error) {
            console.error('Sign in error:', error);
            this.showAuthMessage(error.message, 'error');
        }
    }

    async signUp(email, password) {
        try {
            await firebase.auth().createUserWithEmailAndPassword(email, password);
            this.showMessage('Account created successfully', 'success');
        } catch (error) {
            console.error('Sign up error:', error);
            this.showAuthMessage(error.message, 'error');
        }
    }

    async logout() {
        try {
            await firebase.auth().signOut();
            this.showMessage('Signed out successfully', 'success');
        } catch (error) {
            console.error('Logout error:', error);
            this.showMessage('Error signing out', 'error');
        }
    }

    showAuthMessage(message, type) {
        const authMessage = document.getElementById('authMessage');
        if (authMessage) {
            authMessage.textContent = message;
            authMessage.className = `auth-message auth-message--${type}`;
        }
    }

    // Local Data Management (Fallback)
    loadLocalData() {
        try {
            // Load from localStorage as fallback
            const savedTasks = localStorage.getItem('spft_tasks');
            const savedExpenses = localStorage.getItem('spft_expenses');
            
            if (savedTasks) this.tasks = JSON.parse(savedTasks);
            if (savedExpenses) this.expenses = JSON.parse(savedExpenses);
            
            this.renderTasks();
            this.renderExpenses();
            this.updateDashboard();
        } catch (error) {
            console.error('Error loading local data:', error);
            this.tasks = [];
            this.expenses = [];
        }
    }

    saveLocalData() {
        try {
            localStorage.setItem('spft_tasks', JSON.stringify(this.tasks));
            localStorage.setItem('spft_expenses', JSON.stringify(this.expenses));
        } catch (error) {
            console.error('Error saving local data:', error);
        }
    }

    // Event Listeners Setup
    setupEventListeners() {
        console.log('Setting up event listeners...');
        
        // Auth event listeners
        this.attachEventListener('signInBtn', 'click', () => this.handleAuthSubmit('signin'));
        this.attachEventListener('signUpBtn', 'click', () => this.handleAuthSubmit('signup'));
        this.attachEventListener('logoutBtn', 'click', () => this.logout());
        this.attachEventListener('loginBtn', 'click', () => this.switchTab('auth-tab'));

        // Tab navigation
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('tab-btn')) {
                e.preventDefault();
                const tabName = e.target.getAttribute('data-tab');
                console.log('Tab clicked:', tabName);
                this.switchTab(tabName);
                return;
            }
        });

        // Task management buttons
        this.attachEventListener('addTaskBtn', 'click', () => this.openTaskModal());
        this.attachEventListener('closeTaskModal', 'click', () => this.closeTaskModal());
        this.attachEventListener('cancelTask', 'click', () => this.closeTaskModal());
        
        // Task form submission
        const taskForm = document.getElementById('taskForm');
        if (taskForm) {
            taskForm.addEventListener('submit', (e) => this.handleTaskSubmit(e));
        }

        // Expense management buttons
        this.attachEventListener('addExpenseBtn', 'click', () => this.openExpenseModal());
        this.attachEventListener('closeExpenseModal', 'click', () => this.closeExpenseModal());
        this.attachEventListener('cancelExpense', 'click', () => this.closeExpenseModal());
        
        // Expense form submission
        const expenseForm = document.getElementById('expenseForm');
        if (expenseForm) {
            expenseForm.addEventListener('submit', (e) => this.handleExpenseSubmit(e));
        }

        // SMS Parser buttons
        this.attachEventListener('parseSmsBtn', 'click', () => this.parseSMS());
        this.attachEventListener('sampleSmsBtn', 'click', () => this.loadSampleSMS());

        // Filters
        this.attachEventListener('taskStatusFilter', 'change', () => this.renderTasks());
        this.attachEventListener('taskPriorityFilter', 'change', () => this.renderTasks());
        this.attachEventListener('expenseCategoryFilter', 'change', () => this.renderExpenses());
        this.attachEventListener('expenseSearch', 'input', () => this.renderExpenses());

        // Data management buttons
        this.attachEventListener('exportBtn', 'click', () => this.exportToExcel());
        this.attachEventListener('clearDataBtn', 'click', () => this.confirmClearData());
        
        // Import functionality
        this.attachEventListener('importBtn', 'click', () => {
            const importFile = document.getElementById('importFile');
            if (importFile) importFile.click();
        });
        
        const importFile = document.getElementById('importFile');
        if (importFile) {
            importFile.addEventListener('change', (e) => {
                const file = e.target.files[0];
                if (file && file.name.endsWith('.xlsx')) {
                    this.importExcelFile(e);
                } else {
                    this.importData(e);
                }
            });
        }

        // Confirm modal buttons
        this.attachEventListener('closeConfirmModal', 'click', () => this.closeConfirmModal());
        this.attachEventListener('cancelConfirm', 'click', () => this.closeConfirmModal());
        this.attachEventListener('confirmAction', 'click', () => this.executeConfirmAction());

        // Close modals when clicking outside
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal')) {
                e.target.classList.add('hidden');
            }
        });

        console.log('Event listeners set up successfully');
    }

    handleAuthSubmit(action) {
        const email = document.getElementById('authEmail').value;
        const password = document.getElementById('authPassword').value;

        if (!email || !password) {
            this.showAuthMessage('Please enter both email and password', 'error');
            return;
        }

        if (action === 'signin') {
            this.signIn(email, password);
        } else {
            this.signUp(email, password);
        }
    }

    // Tab Management
    switchTab(tabName) {
        console.log('Switching to tab:', tabName);
        
        try {
            // Update tab buttons
            const allTabButtons = document.querySelectorAll('.tab-btn');
            allTabButtons.forEach(btn => btn.classList.remove('active'));
            
            const activeTabButton = document.querySelector(`[data-tab="${tabName}"]`);
            if (activeTabButton) {
                activeTabButton.classList.add('active');
            }

            // Update tab content
            const allTabContent = document.querySelectorAll('.tab-content');
            allTabContent.forEach(content => content.classList.remove('active'));
            
            const activeTabContent = document.getElementById(tabName);
            if (activeTabContent) {
                activeTabContent.classList.add('active');
            }

            // Special handling for dashboard
            if (tabName === 'dashboard') {
                setTimeout(() => this.updateDashboard(), 100);
            }

            console.log('Successfully switched to tab:', tabName);
        } catch (error) {
            console.error('Error switching tabs:', error);
        }
    }

    // Task Management
    openTaskModal(task = null) {
        try {
            this.currentEditingTask = task;
            const modal = document.getElementById('taskModal');
            const form = document.getElementById('taskForm');
            
            if (task) {
                document.getElementById('taskModalTitle').textContent = 'Edit Task';
                document.getElementById('taskTitle').value = task.title;
                document.getElementById('taskDescription').value = task.description || '';
                document.getElementById('taskPriority').value = task.priority;
                document.getElementById('taskDueDate').value = task.dueDate || '';
                document.getElementById('saveTask').textContent = 'Update Task';
            } else {
                document.getElementById('taskModalTitle').textContent = 'Add New Task';
                form.reset();
                document.getElementById('saveTask').textContent = 'Save Task';
            }
            
            modal.classList.remove('hidden');
        } catch (error) {
            console.error('Error opening task modal:', error);
        }
    }

    closeTaskModal() {
        try {
            document.getElementById('taskModal').classList.add('hidden');
            this.currentEditingTask = null;
        } catch (error) {
            console.error('Error closing task modal:', error);
        }
    }

    async handleTaskSubmit(e) {
        e.preventDefault();
        try {
            const taskData = {
                title: document.getElementById('taskTitle').value.trim(),
                description: document.getElementById('taskDescription').value.trim(),
                priority: document.getElementById('taskPriority').value,
                dueDate: document.getElementById('taskDueDate').value
            };

            if (!taskData.title) {
                this.showMessage('Task title is required', 'error');
                return;
            }

            if (this.currentEditingTask) {
                // Update existing task in Firestore
                await this.db
                    .collection('users')
                    .doc(this.user.uid)
                    .collection('tasks')
                    .doc(this.currentEditingTask.id)
                    .update({
                        ...taskData,
                        updatedAt: new Date().toISOString()
                    });
                
                this.showMessage('Task updated successfully', 'success');
            } else {
                // Create new task in Firestore
                const newTask = {
                    ...taskData,
                    completed: false,
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString()
                };
                
                await this.db
                    .collection('users')
                    .doc(this.user.uid)
                    .collection('tasks')
                    .add(newTask);
                
                this.showMessage('Task created successfully', 'success');
            }

            this.closeTaskModal();
        } catch (error) {
            console.error('Error handling task submit:', error);
            this.showMessage('Error saving task', 'error');
        }
    }

    async toggleTaskComplete(taskId) {
        try {
            const task = this.tasks.find(t => t.id === taskId);
            if (task) {
                await this.db
                    .collection('users')
                    .doc(this.user.uid)
                    .collection('tasks')
                    .doc(taskId)
                    .update({
                        completed: !task.completed,
                        updatedAt: new Date().toISOString()
                    });
                
                this.showMessage(`Task marked as ${!task.completed ? 'completed' : 'pending'}`, 'success');
            }
        } catch (error) {
            console.error('Error toggling task completion:', error);
            this.showMessage('Error updating task', 'error');
        }
    }

    async deleteTask(taskId) {
        this.confirmAction('Delete Task', 'Are you sure you want to delete this task?', async () => {
            try {
                await this.db
                    .collection('users')
                    .doc(this.user.uid)
                    .collection('tasks')
                    .doc(taskId)
                    .delete();
                
                this.showMessage('Task deleted successfully', 'success');
            } catch (error) {
                console.error('Error deleting task:', error);
                this.showMessage('Error deleting task', 'error');
            }
        });
    }

    // Expense Management with Firebase Integration
    openExpenseModal(expense = null) {
        try {
            this.currentEditingExpense = expense;
            const modal = document.getElementById('expenseModal');
            const form = document.getElementById('expenseForm');
            
            if (expense) {
                document.getElementById('expenseModalTitle').textContent = 'Edit Expense';
                document.getElementById('expenseAmount').value = expense.amount;
                document.getElementById('expenseCategory').value = expense.category;
                document.getElementById('expenseDescription').value = expense.description || '';
                document.getElementById('expenseDate').value = expense.date;
                document.getElementById('saveExpense').textContent = 'Update Expense';
            } else {
                document.getElementById('expenseModalTitle').textContent = 'Add New Expense';
                form.reset();
                document.getElementById('expenseDate').value = new Date().toISOString().split('T')[0];
                document.getElementById('saveExpense').textContent = 'Save Expense';
            }
            
            modal.classList.remove('hidden');
        } catch (error) {
            console.error('Error opening expense modal:', error);
        }
    }

    closeExpenseModal() {
        try {
            document.getElementById('expenseModal').classList.add('hidden');
            this.currentEditingExpense = null;
        } catch (error) {
            console.error('Error closing expense modal:', error);
        }
    }

    async handleExpenseSubmit(e) {
        e.preventDefault();
        
        if (!this.user) {
            this.showMessage('Please sign in to manage expenses', 'error');
            return;
        }

        try {
            const expenseData = {
                amount: parseFloat(document.getElementById('expenseAmount').value),
                category: document.getElementById('expenseCategory').value,
                description: document.getElementById('expenseDescription').value.trim(),
                date: document.getElementById('expenseDate').value,
                isFromSMS: false,
                smsData: null,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            };

            if (!expenseData.amount || expenseData.amount <= 0) {
                this.showMessage('Please enter a valid amount', 'error');
                return;
            }

            if (this.currentEditingExpense) {
                // Update existing expense in Firestore
                await this.db
                    .collection('users')
                    .doc(this.user.uid)
                    .collection('expenses')
                    .doc(this.currentEditingExpense.id)
                    .update({
                        ...expenseData,
                        updatedAt: new Date().toISOString()
                    });
                
                this.showMessage('Expense updated successfully', 'success');
            } else {
                // Create new expense in Firestore
                await this.db
                    .collection('users')
                    .doc(this.user.uid)
                    .collection('expenses')
                    .add(expenseData);
                
                this.showMessage('Expense added successfully', 'success');
            }

            this.closeExpenseModal();
        } catch (error) {
            console.error('Error handling expense submit:', error);
            this.showMessage('Error saving expense', 'error');
        }
    }

    async deleteExpense(expenseId) {
        if (!this.user) {
            this.showMessage('Please sign in to manage expenses', 'error');
            return;
        }

        this.confirmAction('Delete Expense', 'Are you sure you want to delete this expense?', async () => {
            try {
                await this.db
                    .collection('users')
                    .doc(this.user.uid)
                    .collection('expenses')
                    .doc(expenseId)
                    .delete();
                
                this.showMessage('Expense deleted successfully', 'success');
            } catch (error) {
                console.error('Error deleting expense:', error);
                this.showMessage('Error deleting expense', 'error');
            }
        });
    }

    // SMS Parser
    parseSMS() {
        try {
            const smsInput = document.getElementById('smsInput').value.trim();
            if (!smsInput) {
                this.showMessage('Please enter an SMS message to parse', 'error');
                return;
            }

            const parsedData = this.parseSMSMessage(smsInput);
            this.displaySMSResults(parsedData, smsInput);
        } catch (error) {
            console.error('Error parsing SMS:', error);
            this.showMessage('Error parsing SMS message', 'error');
        }
    }

    parseSMSMessage(sms) {
        // Enhanced SMS parsing for Indian bank messages
        const patterns = [
            // Pattern 1: Standard debit message
            /(?:debited|withdrawn)\s*(?:with|by|Rs?\.?)\s*([\d,]+\.?\d*)/i,
            // Pattern 2: Amount at start
            /Rs?\.?\s*([\d,]+\.?\d*)\s*(?:debited|spent)/i,
            // Pattern 3: UPI transaction
            /UPI.*?Rs?\.?\s*([\d,]+\.?\d*)/i
        ];

        let amount = null;
        for (const pattern of patterns) {
            const match = sms.match(pattern);
            if (match && match[1]) {
                amount = parseFloat(match[1].replace(/,/g, ''));
                break;
            }
        }

        // Extract merchant/description
        let merchant = 'Unknown Merchant';
        const merchantPatterns = [
            /at\s+([A-Za-z0-9\s\.\-&]+?)(?:\s+on|\s+Avbl|\s+Available|\s+\.|$)/i,
            /at\s+([A-Z\s]+)(?:\s+on|$)/,
            /for\s+([A-Za-z0-9\s]+?)(?:\s+on|$)/i
        ];

        for (const pattern of merchantPatterns) {
            const match = sms.match(pattern);
            if (match && match[1]) {
                merchant = match[1].trim();
                break;
            }
        }

        // Extract date
        let date = new Date().toISOString().split('T')[0];
        const datePatterns = [
            /on\s+(\d{1,2}-[A-Za-z]{3}-\d{2,4})/i,
            /on\s+(\d{1,2}\/\d{1,2}\/\d{2,4})/i,
            /(\d{1,2}-[A-Za-z]{3}-\d{2,4})/i
        ];

        for (const pattern of datePatterns) {
            const match = sms.match(pattern);
            if (match && match[1]) {
                try {
                    const parsedDate = new Date(match[1]);
                    if (!isNaN(parsedDate.getTime())) {
                        date = parsedDate.toISOString().split('T')[0];
                    }
                } catch (e) {
                    // Keep current date if parsing fails
                }
                break;
            }
        }

        // Auto-categorize based on merchant
        const category = this.autoCategorizeExpense(merchant);

        return {
            amount,
            merchant,
            date,
            category,
            isValid: amount !== null && !isNaN(amount)
        };
    }

    autoCategorizeExpense(merchant) {
        const merchantLower = merchant.toLowerCase();
        
        if (merchantLower.includes('zomato') || merchantLower.includes('swiggy') || 
            merchantLower.includes('restaurant') || merchantLower.includes('cafe')) {
            return 'food';
        } else if (merchantLower.includes('uber') || merchantLower.includes('ola') || 
                   merchantLower.includes('petrol') || merchantLower.includes('fuel')) {
            return 'transport';
        } else if (merchantLower.includes('amazon') || merchantLower.includes('flipkart') || 
                   merchantLower.includes('shopping') || merchantLower.includes('mall')) {
            return 'shopping';
        } else if (merchantLower.includes('netflix') || merchantLower.includes('prime') || 
                   merchantLower.includes('cinema') || merchantLower.includes('movie')) {
            return 'entertainment';
        } else if (merchantLower.includes('hospital') || merchantLower.includes('clinic') || 
                   merchantLower.includes('medical') || merchantLower.includes('pharmacy')) {
            return 'healthcare';
        } else {
            return 'other';
        }
    }

    displaySMSResults(parsedData, originalSMS) {
        const resultsContainer = document.getElementById('smsResults');
        
        if (!parsedData.isValid) {
            resultsContainer.innerHTML = `
                <div class="sms-result error">
                    <h4>❌ Unable to Parse SMS</h4>
                    <p>Could not extract transaction details from the SMS. Please ensure it's a valid bank transaction message.</p>
                    <div class="sms-original">
                        <strong>Original SMS:</strong>
                        <p>${originalSMS}</p>
                    </div>
                </div>
            `;
            return;
        }

        const categoryInfo = this.categories.find(c => c.id === parsedData.category);
        
        resultsContainer.innerHTML = `
            <div class="sms-result success">
                <h4>✅ Transaction Parsed Successfully</h4>
                <div class="sms-details">
                    <div class="sms-detail">
                        <strong>Amount:</strong>
                        <span class="amount">₹${parsedData.amount.toFixed(2)}</span>
                    </div>
                    <div class="sms-detail">
                        <strong>Merchant:</strong>
                        <span>${parsedData.merchant}</span>
                    </div>
                    <div class="sms-detail">
                        <strong>Date:</strong>
                        <span>${parsedData.date}</span>
                    </div>
                    <div class="sms-detail">
                        <strong>Category:</strong>
                        <span class="category-tag" style="background-color: ${categoryInfo.color}">
                            ${categoryInfo.emoji} ${categoryInfo.name}
                        </span>
                    </div>
                </div>
                <div class="sms-original">
                    <strong>Original SMS:</strong>
                    <p>${originalSMS}</p>
                </div>
                <div class="sms-actions">
                    <button class="btn btn--primary" id="saveSmsExpense">Save as Expense</button>
                    <button class="btn btn--outline" id="editSmsExpense">Edit Before Saving</button>
                </div>
            </div>
        `;

        // Add event listeners for the action buttons
        this.attachEventListener('saveSmsExpense', 'click', () => this.saveParsedExpense(parsedData, originalSMS));
        this.attachEventListener('editSmsExpense', 'click', () => this.editParsedExpense(parsedData, originalSMS));
    }

    async saveParsedExpense(parsedData, originalSMS) {
        if (!this.user) {
            this.showMessage('Please sign in to save expenses', 'error');
            return;
        }

        try {
            const expenseData = {
                amount: parsedData.amount,
                category: parsedData.category,
                description: parsedData.merchant,
                date: parsedData.date,
                isFromSMS: true,
                smsData: originalSMS,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            };

            // Save to Firestore
            await this.db
                .collection('users')
                .doc(this.user.uid)
                .collection('expenses')
                .add(expenseData);

            document.getElementById('smsInput').value = '';
            document.getElementById('smsResults').innerHTML = '';
            
            this.showMessage('Expense saved successfully from SMS!', 'success');
        } catch (error) {
            console.error('Error saving parsed expense:', error);
            this.showMessage('Error saving expense from SMS', 'error');
        }
    }

    editParsedExpense(parsedData, originalSMS) {
        // Open expense modal with parsed data
        const expense = {
            amount: parsedData.amount,
            category: parsedData.category,
            description: parsedData.merchant,
            date: parsedData.date,
            isFromSMS: true,
            smsData: originalSMS
        };
        this.openExpenseModal(expense);
    }

    loadSampleSMS() {
        const randomSMS = this.sampleSMS[Math.floor(Math.random() * this.sampleSMS.length)];
        document.getElementById('smsInput').value = randomSMS;
    }

    initSampleSMS() {
        const sampleList = document.getElementById('sampleSmsList');
        if (sampleList) {
            sampleList.innerHTML = this.sampleSMS.map((sms, index) => `
                <div class="sample-sms-item">
                    <p>${sms}</p>
                    <button class="btn btn--outline btn--sm" onclick="document.getElementById('smsInput').value = \`${sms}\`">Use This</button>
                </div>
            `).join('');
        }
    }

    // Rendering Functions
    renderTasks() {
        try {
            const tasksList = document.getElementById('tasksList');
            if (!tasksList) return;

            const statusFilter = document.getElementById('taskStatusFilter').value;
            const priorityFilter = document.getElementById('taskPriorityFilter').value;

            let filteredTasks = [...this.tasks];

            // Apply status filter
            if (statusFilter === 'pending') {
                filteredTasks = filteredTasks.filter(task => !task.completed);
            } else if (statusFilter === 'completed') {
                filteredTasks = filteredTasks.filter(task => task.completed);
            }

            // Apply priority filter
            if (priorityFilter !== 'all') {
                filteredTasks = filteredTasks.filter(task => task.priority === priorityFilter);
            }

            if (filteredTasks.length === 0) {
                tasksList.innerHTML = `
                    <div class="empty-state">
                        <div class="empty-icon">📝</div>
                        <h3>No tasks found</h3>
                        <p>${this.tasks.length === 0 ? 'Get started by adding your first task!' : 'No tasks match your current filters.'}</p>
                        ${this.tasks.length === 0 ? '<button class="btn btn--primary" id="addFirstTask">Add Your First Task</button>' : ''}
                    </div>
                `;
                
                if (this.tasks.length === 0) {
                    this.attachEventListener('addFirstTask', 'click', () => this.openTaskModal());
                }
                return;
            }

            tasksList.innerHTML = filteredTasks.map(task => `
                <div class="task-item ${task.completed ? 'completed' : ''} priority-${task.priority}">
                    <div class="task-checkbox">
                        <input type="checkbox" ${task.completed ? 'checked' : ''} 
                               onchange="app.toggleTaskComplete('${task.id}')">
                    </div>
                    <div class="task-content">
                        <div class="task-header">
                            <h4 class="task-title">${this.escapeHtml(task.title)}</h4>
                            <span class="task-priority priority-${task.priority}">
                                ${this.getPriorityEmoji(task.priority)} ${task.priority.charAt(0).toUpperCase() + task.priority.slice(1)}
                            </span>
                        </div>
                        ${task.description ? `<p class="task-description">${this.escapeHtml(task.description)}</p>` : ''}
                        <div class="task-meta">
                            ${task.dueDate ? `<span class="task-due-date">📅 ${new Date(task.dueDate).toLocaleDateString()}</span>` : ''}
                            <span class="task-created">Added: ${new Date(task.createdAt).toLocaleDateString()}</span>
                        </div>
                    </div>
                    <div class="task-actions">
                        <button class="btn btn--icon" onclick="app.openTaskModal(${this.escapeHtml(JSON.stringify(task))})" title="Edit">
                            ✏️
                        </button>
                        <button class="btn btn--icon" onclick="app.deleteTask('${task.id}')" title="Delete">
                            🗑️
                        </button>
                    </div>
                </div>
            `).join('');
        } catch (error) {
            console.error('Error rendering tasks:', error);
        }
    }

    renderExpenses() {
        try {
            const expensesList = document.getElementById('expensesList');
            if (!expensesList) return;

            const categoryFilter = document.getElementById('expenseCategoryFilter').value;
            const searchTerm = document.getElementById('expenseSearch').value.toLowerCase();

            let filteredExpenses = [...this.expenses];

            // Apply category filter
            if (categoryFilter !== 'all') {
                filteredExpenses = filteredExpenses.filter(expense => expense.category === categoryFilter);
            }

            // Apply search filter
            if (searchTerm) {
                filteredExpenses = filteredExpenses.filter(expense => 
                    expense.description?.toLowerCase().includes(searchTerm) ||
                    expense.category?.toLowerCase().includes(searchTerm)
                );
            }

            if (filteredExpenses.length === 0) {
                expensesList.innerHTML = `
                    <div class="empty-state">
                        <div class="empty-icon">💰</div>
                        <h3>No expenses found</h3>
                        <p>${this.expenses.length === 0 ? 'Start tracking your expenses!' : 'No expenses match your current filters.'}</p>
                        ${this.expenses.length === 0 ? '<button class="btn btn--primary" id="addFirstExpense">Add Your First Expense</button>' : ''}
                    </div>
                `;
                
                if (this.expenses.length === 0) {
                    this.attachEventListener('addFirstExpense', 'click', () => this.openExpenseModal());
                }
                return;
            }

            expensesList.innerHTML = filteredExpenses.map(expense => {
                const categoryInfo = this.categories.find(c => c.id === expense.category) || this.categories[this.categories.length - 1];
                return `
                    <div class="expense-item">
                        <div class="expense-icon" style="background-color: ${categoryInfo.color}20; color: ${categoryInfo.color}">
                            ${categoryInfo.emoji}
                        </div>
                        <div class="expense-content">
                            <div class="expense-header">
                                <h4 class="expense-amount">₹${expense.amount.toFixed(2)}</h4>
                                <span class="expense-category" style="color: ${categoryInfo.color}">
                                    ${categoryInfo.name}
                                </span>
                            </div>
                            ${expense.description ? `<p class="expense-description">${this.escapeHtml(expense.description)}</p>` : ''}
                            <div class="expense-meta">
                                <span class="expense-date">📅 ${new Date(expense.date).toLocaleDateString()}</span>
                                ${expense.isFromSMS ? '<span class="expense-source">📱 From SMS</span>' : ''}
                            </div>
                        </div>
                        <div class="expense-actions">
                            <button class="btn btn--icon" onclick="app.openExpenseModal(${this.escapeHtml(JSON.stringify(expense))})" title="Edit">
                                ✏️
                            </button>
                            <button class="btn btn--icon" onclick="app.deleteExpense('${expense.id}')" title="Delete">
                                🗑️
                            </button>
                        </div>
                    </div>
                `;
            }).join('');
        } catch (error) {
            console.error('Error rendering expenses:', error);
        }
    }

    updateDashboard() {
        try {
            // Update task statistics
            const totalTasks = this.tasks.length;
            const pendingTasks = this.tasks.filter(task => !task.completed).length;
            
            document.getElementById('totalTasks').textContent = totalTasks;
            document.getElementById('pendingTasks').textContent = pendingTasks;

            // Update expense statistics
            const totalExpenses = this.expenses.reduce((sum, expense) => sum + expense.amount, 0);
            const smsExpenses = this.expenses.filter(expense => expense.isFromSMS).length;
            
            document.getElementById('totalExpenses').textContent = `₹${totalExpenses.toFixed(2)}`;
            document.getElementById('smsExpenses').textContent = smsExpenses;

            // Update expense chart
            this.updateExpenseChart();
        } catch (error) {
            console.error('Error updating dashboard:', error);
        }
    }

    updateExpenseChart() {
        try {
            const ctx = document.getElementById('expenseChart');
            if (!ctx) return;

            // Calculate expenses by category
            const categoryTotals = {};
            this.categories.forEach(category => {
                categoryTotals[category.id] = 0;
            });

            this.expenses.forEach(expense => {
                if (categoryTotals.hasOwnProperty(expense.category)) {
                    categoryTotals[expense.category] += expense.amount;
                }
            });

            // Filter out categories with no expenses
            const labels = [];
            const data = [];
            const backgroundColors = [];
            const borderColors = [];

            this.categories.forEach(category => {
                if (categoryTotals[category.id] > 0) {
                    labels.push(category.name);
                    data.push(categoryTotals[category.id]);
                    backgroundColors.push(category.color + '40');
                    borderColors.push(category.color);
                }
            });

            // Destroy existing chart if it exists
            if (this.expenseChart) {
                this.expenseChart.destroy();
            }

            // Create new chart
            this.expenseChart = new Chart(ctx, {
                type: 'pie',
                data: {
                    labels: labels,
                    datasets: [{
                        data: data,
                        backgroundColor: backgroundColors,
                        borderColor: borderColors,
                        borderWidth: 2
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            position: 'bottom',
                            labels: {
                                padding: 20,
                                usePointStyle: true,
                                pointStyle: 'circle'
                            }
                        },
                        tooltip: {
                            callbacks: {
                                label: function(context) {
                                    const label = context.label || '';
                                    const value = context.raw || 0;
                                    const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                    const percentage = ((value / total) * 100).toFixed(1);
                                    return `${label}: ₹${value.toFixed(2)} (${percentage}%)`;
                                }
                            }
                        }
                    }
                }
            });
        } catch (error) {
            console.error('Error updating expense chart:', error);
        }
    }

    // Data Management
    async exportToExcel() {
        if (!this.user) {
            this.showMessage('Please sign in to export data', 'error');
            return;
        }

        try {
            // Get data directly from Firestore
            const tasksSnapshot = await this.db
                .collection('users')
                .doc(this.user.uid)
                .collection('tasks')
                .get();
            
            const expensesSnapshot = await this.db
                .collection('users')
                .doc(this.user.uid)
                .collection('expenses')
                .get();

            const taskData = tasksSnapshot.docs.map(doc => ({
                'Title': doc.data().title,
                'Description': doc.data().description,
                'Priority': doc.data().priority,
                'Due Date': doc.data().dueDate,
                'Completed': doc.data().completed ? 'Yes' : 'No',
                'Created Date': doc.data().createdAt
            }));

            const expensesData = expensesSnapshot.docs.map(doc => ({
                'Amount': doc.data().amount,
                'Category': doc.data().category,
                'Description': doc.data().description,
                'Date': doc.data().date,
                'From SMS': doc.data().isFromSMS ? 'Yes' : 'No',
                'Created Date': doc.data().createdAt
            }));

            // Create workbook and download
            const wb = XLSX.utils.book_new();
            const tasksWS = XLSX.utils.json_to_sheet(taskData);
            const expensesWS = XLSX.utils.json_to_sheet(expensesData);
            
            XLSX.utils.book_append_sheet(wb, tasksWS, 'Tasks');
            XLSX.utils.book_append_sheet(wb, expensesWS, 'Expenses');
            
            const fileName = `spft_export_${new Date().toISOString().split('T')[0]}.xlsx`;
            XLSX.writeFile(wb, fileName);
            
            this.showMessage('Data exported successfully', 'success');
        } catch (error) {
            console.error('Error exporting data:', error);
            this.showMessage('Error exporting data', 'error');
        }
    }

    importExcelFile(event) {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = new Uint8Array(e.target.result);
                const workbook = XLSX.read(data, { type: 'array' });

                // Import tasks
                if (workbook.Sheets['Tasks']) {
                    const tasksData = XLSX.utils.sheet_to_json(workbook.Sheets['Tasks']);
                    tasksData.forEach(task => {
                        const newTask = {
                            id: Date.now().toString() + Math.random(),
                            title: task['Title'],
                            description: task['Description'],
                            priority: task['Priority'],
                            dueDate: task['Due Date'],
                            completed: task['Completed'] === 'Yes',
                            createdAt: task['Created Date'] || new Date().toISOString()
                        };
                        this.tasks.push(newTask);
                    });
                }

                // Import expenses
                if (workbook.Sheets['Expenses']) {
                    const expensesData = XLSX.utils.sheet_to_json(workbook.Sheets['Expenses']);
                    expensesData.forEach(expense => {
                        const newExpense = {
                            id: Date.now().toString() + Math.random(),
                            amount: parseFloat(expense['Amount']),
                            category: expense['Category'],
                            description: expense['Description'],
                            date: expense['Date'],
                            isFromSMS: expense['From SMS'] === 'Yes',
                            createdAt: expense['Created Date'] || new Date().toISOString()
                        };
                        this.expenses.push(newExpense);
                    });
                }

                this.saveLocalData();
                this.renderTasks();
                this.renderExpenses();
                this.updateDashboard();
                
                // Clear file input
                event.target.value = '';
                
                this.showMessage('Data imported successfully from Excel', 'success');
            } catch (error) {
                console.error('Error importing Excel file:', error);
                this.showMessage('Error importing Excel file', 'error');
            }
        };
        reader.readAsArrayBuffer(file);
    }

    importData(event) {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target.result);
                
                if (data.tasks) {
                    this.tasks = data.tasks.map(task => ({
                        ...task,
                        id: task.id || Date.now().toString() + Math.random()
                    }));
                }
                
                if (data.expenses) {
                    this.expenses = data.expenses.map(expense => ({
                        ...expense,
                        id: expense.id || Date.now().toString() + Math.random()
                    }));
                }

                this.saveLocalData();
                this.renderTasks();
                this.renderExpenses();
                this.updateDashboard();
                
                // Clear file input
                event.target.value = '';
                
                this.showMessage('Data imported successfully', 'success');
            } catch (error) {
                console.error('Error importing data:', error);
                this.showMessage('Error importing data file', 'error');
            }
        };
        reader.readAsText(file);
    }

    async confirmClearData() {
        if (!this.user) {
            this.showMessage('Please sign in to clear data', 'error');
            return;
        }

        this.confirmAction('Clear All Data', 'Are you sure you want to clear all tasks and expenses? This action cannot be undone.', async () => {
            try {
                // Clear tasks from Firestore
                const tasksSnapshot = await this.db
                    .collection('users')
                    .doc(this.user.uid)
                    .collection('tasks')
                    .get();
                
                const taskDeletes = tasksSnapshot.docs.map(doc => doc.ref.delete());
                
                // Clear expenses from Firestore
                const expensesSnapshot = await this.db
                    .collection('users')
                    .doc(this.user.uid)
                    .collection('expenses')
                    .get();
                
                const expenseDeletes = expensesSnapshot.docs.map(doc => doc.ref.delete());
                
                // Wait for all deletions to complete
                await Promise.all([...taskDeletes, ...expenseDeletes]);
                
                // Clear local storage as backup
                localStorage.removeItem('spft_tasks');
                localStorage.removeItem('spft_expenses');
                
                this.showMessage('All data cleared successfully', 'success');
            } catch (error) {
                console.error('Error clearing data:', error);
                this.showMessage('Error clearing data', 'error');
            }
        });
    }

    // Utility Functions
    attachEventListener(id, event, handler) {
        const element = document.getElementById(id);
        if (element) {
            element.addEventListener(event, handler);
        }
    }

    showMessage(message, type = 'info') {
        const messageContainer = document.getElementById('messageContainer');
        if (!messageContainer) return;

        const messageEl = document.createElement('div');
        messageEl.className = `message message--${type}`;
        messageEl.innerHTML = `
            <span class="message-text">${message}</span>
            <button class="message-close" onclick="this.parentElement.remove()">&times;</button>
        `;

        messageContainer.appendChild(messageEl);

        // Auto-remove after 5 seconds
        setTimeout(() => {
            if (messageEl.parentElement) {
                messageEl.remove();
            }
        }, 5000);
    }

    confirmAction(title, message, callback) {
        this.confirmCallback = callback;
        
        document.getElementById('confirmTitle').textContent = title;
        document.getElementById('confirmMessage').textContent = message;
        document.getElementById('confirmModal').classList.remove('hidden');
    }

    closeConfirmModal() {
        document.getElementById('confirmModal').classList.add('hidden');
        this.confirmCallback = null;
    }

    executeConfirmAction() {
        if (this.confirmCallback) {
            this.confirmCallback();
        }
        this.closeConfirmModal();
    }

    setCurrentDate() {
        const today = new Date().toISOString().split('T')[0];
        const dateInputs = document.querySelectorAll('input[type="date"]');
        dateInputs.forEach(input => {
            if (!input.value) {
                input.value = today;
            }
        });
    }

    getPriorityEmoji(priority) {
        switch (priority) {
            case 'high': return '🔴';
            case 'medium': return '🟡';
            case 'low': return '🟢';
            default: return '⚪';
        }
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// Initialize the application
const app = new SPFTApp();