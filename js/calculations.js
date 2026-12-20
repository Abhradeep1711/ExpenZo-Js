/**
 * ExpenZo - Financial Calculations & Data Aggregation
 * Pure helper functions for computing totals, balances, date filtering,
 * category breakdowns, and chart series.
 */

const MONTH_LABELS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/**
 * Sort transactions newest first by date (and preserve insertion order on ties).
 */
function sortTransactionsByDateDesc(transactions) {
    return [...transactions].sort((a, b) => {
        if (b.date !== a.date) return b.date.localeCompare(a.date);
        return String(b.id).localeCompare(String(a.id));
    });
}

/**
 * Calculate total income, total expenses, and current balance.
 */
function calculateTotals(transactions) {
    let income = 0;
    let expense = 0;

    transactions.forEach((tx) => {
        const amt = Number(tx.amount) || 0;
        if (tx.type === "income") {
            income += amt;
        } else {
            expense += amt;
        }
    });

    return {
        income,
        expense,
        balance: income - expense
    };
}

/**
 * Filter transactions by period: 'week', 'month', 'year', or 'custom'.
 */
function filterTransactionsByPeriod(transactions, period, customFrom = "", customTo = "") {
    const now = new Date();
    const todayStr = getTodayISO();

    if (period === "custom") {
        return transactions.filter((tx) => {
            if (customFrom && tx.date < customFrom) return false;
            if (customTo && tx.date > customTo) return false;
            return true;
        });
    }

    if (period === "week") {
        const weekAgo = new Date(now);
        weekAgo.setDate(now.getDate() - 6);
        const startStr = `${weekAgo.getFullYear()}-${String(weekAgo.getMonth() + 1).padStart(2, "0")}-${String(weekAgo.getDate()).padStart(2, "0")}`;
        return transactions.filter((tx) => tx.date >= startStr && tx.date <= todayStr);
    }

    if (period === "month") {
        const prefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
        return transactions.filter((tx) => tx.date && tx.date.startsWith(prefix));
    }

    if (period === "year") {
        const yearPrefix = `${now.getFullYear()}-`;
        return transactions.filter((tx) => tx.date && tx.date.startsWith(yearPrefix));
    }

    return [...transactions];
}

/**
 * Calculate percentage change between current and previous values.
 */
function calculatePercentChange(current, previous) {
    if (!previous || previous === 0) {
        return current > 0 ? 100 : 0;
    }
    return Math.round(((current - previous) / previous) * 100);
}

/**
 * Get totals for the previous calendar month for dashboard comparison labels.
 */
function getPreviousMonthTotals(transactions) {
    const now = new Date();
    const prevDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const prefix = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, "0")}`;
    const prevTx = transactions.filter((tx) => tx.date && tx.date.startsWith(prefix));
    return calculateTotals(prevTx);
}

/**
 * Aggregate monthly income and expenses for the given year.
 * Returns array of { label, income, expense }.
 */
function getMonthlySeries(transactions, monthCount = 12) {
    const now = new Date();
    const year = now.getFullYear();
    const maxMonth = now.getMonth(); // 0-indexed
    const months = [];

    if (monthCount === 6) {
        for (let i = 5; i >= 0; i--) {
            const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
            months.push({ year: d.getFullYear(), monthIndex: d.getMonth(), label: MONTH_LABELS[d.getMonth()] });
        }
    } else {
        const endIdx = Math.max(8, maxMonth); // show at least Jan-Sep
        for (let m = 0; m <= endIdx; m++) {
            months.push({ year, monthIndex: m, label: MONTH_LABELS[m] });
        }
    }

    return months.map(({ year: y, monthIndex, label }) => {
        const prefix = `${y}-${String(monthIndex + 1).padStart(2, "0")}`;
        const slice = transactions.filter((tx) => tx.date && tx.date.startsWith(prefix));
        const totals = calculateTotals(slice);
        return { label, income: totals.income, expense: totals.expense };
    });
}

/**
 * Aggregate expenses by category for doughnut chart.
 * Returns sorted array of { name, amount, percent, color }.
 */
function getCategoryBreakdown(transactions) {
    const map = {};
    let total = 0;

    transactions.forEach((tx) => {
        if (tx.type !== "expense") return;
        const amt = Number(tx.amount) || 0;
        map[tx.category] = (map[tx.category] || 0) + amt;
        total += amt;
    });

    const entries = Object.entries(map)
        .map(([name, amount]) => {
            const meta = getCategoryMeta(name, "expense");
            return {
                name,
                amount,
                percent: total > 0 ? Math.round((amount / total) * 100) : 0,
                color: meta.color
            };
        })
        .sort((a, b) => b.amount - a.amount);

    return { total, items: entries };
}
