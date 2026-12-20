/**
 * ExpenZo - Shared Utility Functions
 * Contains formatting, DOM helpers, category metadata, toast notifications,
 * and shared layout initialization (sidebar & topbar).
 */

const EXPENZO_CATEGORIES = {
    income: [
        { name: "Salary", color: "#16a34a", bg: "#dcfce7", iconColor: "#16a34a" },
        { name: "Freelance", color: "#059669", bg: "#d1fae5", iconColor: "#059669" },
        { name: "Scholarship", color: "#0284c7", bg: "#e0f2fe", iconColor: "#0284c7" },
        { name: "Pocket Money", color: "#0d9488", bg: "#ccfbf1", iconColor: "#0d9488" },
        { name: "Investment", color: "#2563eb", bg: "#dbeafe", iconColor: "#2563eb" },
        { name: "Other Income", color: "#15803d", bg: "#dcfce7", iconColor: "#15803d" }
    ],
    expense: [
        { name: "Food", color: "#3b82f6", bg: "#fef3c7", iconColor: "#d97706" },
        { name: "Transport", color: "#ef4444", bg: "#fee2e2", iconColor: "#dc2626" },
        { name: "Education", color: "#f59e0b", bg: "#fef3c7", iconColor: "#b45309" },
        { name: "Bills", color: "#f97316", bg: "#ffedd5", iconColor: "#ea580c" },
        { name: "Entertainment", color: "#a855f7", bg: "#f3e8ff", iconColor: "#9333ea" },
        { name: "Shopping", color: "#ec4899", bg: "#fce7f3", iconColor: "#db2777" },
        { name: "Health", color: "#14b8a6", bg: "#ccfbf1", iconColor: "#0d9488" },
        { name: "Others", color: "#60a5fa", bg: "#e2e8f0", iconColor: "#475569" }
    ]
};

/**
 * Format a number as Indian Rupee currency (e.g. ₹ 18,000).
 */
function formatCurrency(amount, showSign = false, type = "") {
    const num = Math.abs(Number(amount) || 0);
    const formatted = num.toLocaleString("en-IN", {
        maximumFractionDigits: num % 1 === 0 ? 0 : 2
    });
    if (showSign && type === "income") return `+ ₹ ${formatted}`;
    if (showSign && type === "expense") return `- ₹ ${formatted}`;
    if (amount < 0) return `- ₹ ${formatted}`;
    return `₹ ${formatted}`;
}

/**
 * Format an ISO date string (YYYY-MM-DD) as DD-MM-YYYY for table display.
 */
function formatDateDMY(isoDate) {
    if (!isoDate) return "";
    const parts = isoDate.split("-");
    if (parts.length !== 3) return isoDate;
    return `${parts[2]}-${parts[1]}-${parts[0]}`;
}

/**
 * Format an ISO date string (YYYY-MM-DD) as "29 Sep 2026".
 */
function formatDateReadable(isoDate) {
    if (!isoDate) return "";
    const date = new Date(isoDate + "T00:00:00");
    if (Number.isNaN(date.getTime())) return isoDate;
    return date.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}

/**
 * Format current date for topbar display (e.g. "Mon, 21 Dec 2026").
 */
function getFormattedToday() {
    const now = new Date();
    const weekday = now.toLocaleDateString("en-US", { weekday: "short" });
    const day = now.getDate();
    const month = now.toLocaleDateString("en-US", { month: "short" });
    const year = now.getFullYear();
    return `${weekday}, ${day} ${month} ${year}`;
}

/**
 * Return today's date in YYYY-MM-DD local format.
 */
function getTodayISO() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
}

/**
 * Generate a simple unique transaction ID.
 */
function generateId(prefix = "tx") {
    return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
}

/**
 * Escape HTML special characters to prevent XSS in dynamic markup.
 */
function escapeHtml(value) {
    const div = document.createElement("div");
    div.textContent = value == null ? "" : String(value);
    return div.innerHTML;
}

/**
 * Look up styling metadata for a given category and transaction type.
 */
function getCategoryMeta(categoryName, type = "expense") {
    const list = type === "income" ? EXPENZO_CATEGORIES.income : EXPENZO_CATEGORIES.expense;
    const found = list.find((c) => c.name.toLowerCase() === String(categoryName).toLowerCase());
    if (found) return found;
    // Fallback search across all categories
    const all = [...EXPENZO_CATEGORIES.income, ...EXPENZO_CATEGORIES.expense];
    return all.find((c) => c.name.toLowerCase() === String(categoryName).toLowerCase()) || {
        name: categoryName,
        color: "#64748b",
        bg: "#f1f5f9",
        iconColor: "#475569"
    };
}

/**
 * Return a clean inline SVG icon for a transaction category.
 */
function getCategoryIconSvg(categoryName, type = "expense") {
    const key = String(categoryName || "").toLowerCase();
    if (key === "food") {
        return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>`;
    }
    if (key === "bills") {
        return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/></svg>`;
    }
    if (key === "entertainment") {
        return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="6" width="20" height="12" rx="4"/><line x1="6" y1="12" x2="10" y2="12"/><line x1="8" y1="10" x2="8" y2="14"/><circle cx="15" cy="11" r="1"/><circle cx="17" cy="13" r="1"/></svg>`;
    }
    if (key === "transport") {
        return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 16v-8a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v8"/><path d="M4 12h16"/><circle cx="7.5" cy="16.5" r="1.5"/><circle cx="16.5" cy="16.5" r="1.5"/><path d="M6 19v1m12-1v1"/></svg>`;
    }
    if (key === "education") {
        return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`;
    }
    if (key === "shopping") {
        return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>`;
    }
    if (key === "health") {
        return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`;
    }
    if (key === "salary") {
        return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>`;
    }
    if (type === "income" || key === "freelance" || key === "pocket money") {
        return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12V7a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-1"/><path d="M16 12h5v4h-5a2 2 0 0 1 0-4z"/></svg>`;
    }
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>`;
}

/**
 * Show a temporary toast notification in the bottom-right corner.
 */
function showToast(message, type = "success") {
    let container = document.getElementById("toast-container");
    if (!container) {
        container = document.createElement("div");
        container.id = "toast-container";
        container.className = "toast-container";
        document.body.appendChild(container);
    }

    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;
    toast.setAttribute("role", "status");
    toast.textContent = message;
    container.appendChild(toast);

    requestAnimationFrame(() => toast.classList.add("show"));

    setTimeout(() => {
        toast.classList.remove("show");
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

/**
 * Initialize shared app shell behavior: sidebar toggle, date, user profile,
 * profile dropdown menu, and logout buttons.
 */
function initAppShell() {
    const user = typeof getCurrentUser === "function" ? getCurrentUser() : null;

    // Populate today's date in topbar
    const dateEl = document.getElementById("current-date");
    if (dateEl) {
        dateEl.textContent = getFormattedToday();
    }

    // Populate user name and initial
    if (user) {
        const displayName = user.name || "Rana Tarafdar";
        const firstName = displayName.trim().split(/\s+/)[0];
        const initial = firstName.charAt(0).toUpperCase() || "R";

        const userNameEl = document.getElementById("header-user-name");
        const avatarEl = document.getElementById("header-user-avatar");
        const greetingEl = document.getElementById("welcome-user-name");
        const menuEmailEl = document.getElementById("menu-user-email");

        if (userNameEl) userNameEl.textContent = displayName;
        if (avatarEl) avatarEl.textContent = initial;
        if (greetingEl) greetingEl.textContent = firstName;
        if (menuEmailEl) menuEmailEl.textContent = user.email || user.username || "";
    }

    // Mobile sidebar drawer toggle
    const menuBtn = document.getElementById("sidebar-toggle");
    const sidebar = document.getElementById("sidebar");
    const backdrop = document.getElementById("sidebar-backdrop");

    const closeSidebar = () => {
        if (sidebar) sidebar.classList.remove("open");
        if (backdrop) backdrop.classList.remove("open");
    };

    if (menuBtn && sidebar) {
        menuBtn.addEventListener("click", () => {
            sidebar.classList.toggle("open");
            if (backdrop) backdrop.classList.toggle("open");
        });
    }
    if (backdrop) {
        backdrop.addEventListener("click", closeSidebar);
    }

    // User profile dropdown menu
    const profileBtn = document.getElementById("user-profile-btn");
    const profileMenu = document.getElementById("user-profile-menu");
    if (profileBtn && profileMenu) {
        profileBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            profileMenu.classList.toggle("open");
        });
        document.addEventListener("click", () => {
            profileMenu.classList.remove("open");
        });
    }

    // Logout buttons (sidebar + dropdown)
    document.querySelectorAll("[data-action='logout']").forEach((btn) => {
        btn.addEventListener("click", (e) => {
            e.preventDefault();
            if (typeof logoutUser === "function") {
                logoutUser();
            } else {
                window.location.href = "login.html";
            }
        });
    });
}
