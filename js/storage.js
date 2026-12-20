/**
 * ExpenZo - LocalStorage Data Layer
 * Handles persisting users, active session, remembered credentials,
 * and transactions in the browser's localStorage.
 */

const STORAGE_KEYS = {
    USERS: "expenzo_users",
    SESSION: "expenzo_session",
    REMEMBER: "expenzo_remember_email",
    TRANSACTIONS_PREFIX: "expenzo_transactions_"
};

/**
 * Default sample user so reviewers can log in right away.
 */
const DEFAULT_USER = {
    id: "user-rana",
    name: "Rana Tarafdar",
    username: "rana",
    email: "rana@expenzo.app",
    password: "password123"
};

/**
 * Initial sample transactions mirroring the dashboard and reports views.
 * Dates span the full current year (2026) so charts look rich immediately.
 */
function buildDefaultTransactions() {
    const year = new Date().getFullYear();
    const y = (m, d) => `${year}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    const currentMonth = new Date().getMonth() + 1;
    const todayDay = Math.min(new Date().getDate(), 28);
    const dayAgo = (offset) => Math.max(1, todayDay - offset);

    const list = [
        // Current month transactions (matches total income ₹18,000+ & realistic expenses)
        { id: "tx-1001", type: "expense", category: "Food", amount: 120, date: y(currentMonth, dayAgo(0)), description: "Lunch" },
        { id: "tx-1002", type: "income", category: "Freelance", amount: 2000, date: y(currentMonth, dayAgo(1)), description: "Project payment" },
        { id: "tx-1003", type: "expense", category: "Transport", amount: 300, date: y(currentMonth, dayAgo(2)), description: "Bus pass" },
        { id: "tx-1004", type: "expense", category: "Education", amount: 650, date: y(currentMonth, dayAgo(3)), description: "Books" },
        { id: "tx-1005", type: "income", category: "Salary", amount: 18000, date: y(currentMonth, 1), description: "Monthly salary" },
        { id: "tx-1006", type: "expense", category: "Entertainment", amount: 400, date: y(currentMonth, dayAgo(4)), description: "Movie" },
        { id: "tx-1007", type: "expense", category: "Bills", amount: 1200, date: y(currentMonth, dayAgo(5)), description: "Electricity Bill" },
        { id: "tx-1008", type: "expense", category: "Food", amount: 850, date: y(currentMonth, dayAgo(6)), description: "Grocery Shopping" },
        { id: "tx-1009", type: "expense", category: "Others", amount: 530, date: y(currentMonth, dayAgo(7)), description: "Stationery & misc" }
    ];

    // Seed earlier months of the year for smooth bar & trend charts
    const monthlySeeds = [
        { m: 1, inc: 10500, food: 1500, tr: 600, bill: 980 },
        { m: 2, inc: 12500, food: 1650, tr: 700, bill: 1020 },
        { m: 3, inc: 11000, food: 2100, tr: 850, bill: 1000 },
        { m: 4, inc: 11500, food: 1750, tr: 620, bill: 1050 },
        { m: 5, inc: 16000, food: 1900, tr: 750, bill: 1100 },
        { m: 6, inc: 13000, food: 2000, tr: 800, bill: 1150 },
        { m: 7, inc: 14500, food: 1850, tr: 900, bill: 1200 },
        { m: 8, inc: 13500, food: 2200, tr: 780, bill: 1350 },
        { m: 9, inc: 15500, food: 1950, tr: 750, bill: 1250 },
        { m: 10, inc: 16500, food: 2400, tr: 850, bill: 1100 },
        { m: 11, inc: 15000, food: 2100, tr: 900, bill: 1150 },
        { m: 12, inc: 18000, food: 2100, tr: 900, bill: 1200 }
    ];

    let seq = 2000;
    monthlySeeds.forEach((seed) => {
        if (seed.m === currentMonth) return;
        list.push(
            { id: `tx-${seq++}`, type: "income", category: "Salary", amount: seed.inc, date: y(seed.m, 1), description: "Monthly salary" },
            { id: `tx-${seq++}`, type: "expense", category: "Food", amount: seed.food, date: y(seed.m, 10), description: "Monthly groceries" },
            { id: `tx-${seq++}`, type: "expense", category: "Transport", amount: seed.tr, date: y(seed.m, 15), description: "Commute & pass" },
            { id: `tx-${seq++}`, type: "expense", category: "Bills", amount: seed.bill, date: y(seed.m, 22), description: "Electricity & Wi-Fi" }
        );
    });

    return list;
}

/**
 * Safely read and parse JSON from localStorage.
 */
function readStorage(key, fallback) {
    try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
    } catch {
        return fallback;
    }
}

/**
 * Safely write JSON to localStorage.
 */
function writeStorage(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
    } catch {
        // Ignore quota or privacy-mode storage errors
    }
}

/**
 * Ensure the default demo user exists in localStorage.
 */
function getUsers() {
    const users = readStorage(STORAGE_KEYS.USERS, []);
    if (!Array.isArray(users) || users.length === 0) {
        writeStorage(STORAGE_KEYS.USERS, [DEFAULT_USER]);
        return [DEFAULT_USER];
    }
    return users;
}

function saveUsers(users) {
    writeStorage(STORAGE_KEYS.USERS, users);
}

/**
 * Session helpers.
 */
function getCurrentUser() {
    return readStorage(STORAGE_KEYS.SESSION, null);
}

function setCurrentUser(user) {
    if (!user) {
        localStorage.removeItem(STORAGE_KEYS.SESSION);
        return;
    }
    const safeUser = {
        id: user.id,
        name: user.name,
        username: user.username,
        email: user.email
    };
    writeStorage(STORAGE_KEYS.SESSION, safeUser);
}

function clearSession() {
    localStorage.removeItem(STORAGE_KEYS.SESSION);
}

function getRememberedEmail() {
    return localStorage.getItem(STORAGE_KEYS.REMEMBER) || "";
}

function setRememberedEmail(email) {
    if (email) {
        localStorage.setItem(STORAGE_KEYS.REMEMBER, email);
    } else {
        localStorage.removeItem(STORAGE_KEYS.REMEMBER);
    }
}

/**
 * Transaction storage scoped per user (defaults to current user's id).
 */
function getTransactionsKey() {
    const user = getCurrentUser();
    const uid = user ? user.id : DEFAULT_USER.id;
    return STORAGE_KEYS.TRANSACTIONS_PREFIX + uid;
}

function getTransactions() {
    const key = getTransactionsKey();
    const existing = readStorage(key, null);
    if (!Array.isArray(existing)) {
        const seeded = buildDefaultTransactions();
        writeStorage(key, seeded);
        return seeded;
    }
    return existing;
}

function saveTransactions(transactions) {
    writeStorage(getTransactionsKey(), transactions);
}

function addTransaction(tx) {
    const list = getTransactions();
    const newTx = {
        id: tx.id || generateId("tx"),
        type: tx.type === "income" ? "income" : "expense",
        category: String(tx.category || "Others").trim(),
        amount: Number(tx.amount),
        date: tx.date || getTodayISO(),
        description: String(tx.description || "").trim() || String(tx.category || "Transaction")
    };
    list.unshift(newTx);
    saveTransactions(list);
    return newTx;
}

function updateTransaction(id, updatedFields) {
    const list = getTransactions();
    const index = list.findIndex((item) => item.id === id);
    if (index === -1) return null;

    list[index] = {
        ...list[index],
        ...updatedFields,
        amount: Number(updatedFields.amount !== undefined ? updatedFields.amount : list[index].amount),
        description: String(
            updatedFields.description !== undefined ? updatedFields.description : list[index].description
        ).trim() || String(updatedFields.category || list[index].category)
    };
    saveTransactions(list);
    return list[index];
}

function deleteTransaction(id) {
    const list = getTransactions();
    const next = list.filter((item) => item.id !== id);
    saveTransactions(next);
    return next.length !== list.length;
}
