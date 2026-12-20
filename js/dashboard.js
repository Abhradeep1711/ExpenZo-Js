/**
 * ExpenZo - Dashboard Page Logic
 * Loads user transactions from localStorage, renders KPI cards,
 * the Income vs Expense bar chart, and the 5 most recent transactions.
 */

let dashboardResizeTimer = null;

function renderDashboardKPIs(allTransactions) {
    const currentMonthTx = filterTransactionsByPeriod(allTransactions, "month");
    const totals = calculateTotals(currentMonthTx);
    const prevTotals = getPreviousMonthTotals(allTransactions);

    const incomeEl = document.getElementById("total-income");
    const expenseEl = document.getElementById("total-expenses");
    const balanceEl = document.getElementById("current-balance");
    const incomeMetaEl = document.getElementById("income-meta");
    const expenseMetaEl = document.getElementById("expense-meta");
    const balanceMetaEl = document.getElementById("balance-meta");

    if (incomeEl) incomeEl.textContent = formatCurrency(totals.income);
    if (expenseEl) expenseEl.textContent = formatCurrency(totals.expense);
    if (balanceEl) balanceEl.textContent = formatCurrency(totals.balance);

    if (incomeMetaEl) {
        const diff = calculatePercentChange(totals.income, prevTotals.income);
        const sign = diff >= 0 ? "+" : "";
        incomeMetaEl.textContent = `${sign}${diff}% from last month`;
    }

    if (expenseMetaEl) {
        const diff = calculatePercentChange(totals.expense, prevTotals.expense);
        const sign = diff >= 0 ? "+" : "";
        expenseMetaEl.textContent = `${sign}${diff}% from last month`;
    }

    if (balanceMetaEl) {
        const timeStr = new Date().toLocaleTimeString("en-US", {
            hour: "numeric",
            minute: "2-digit"
        });
        balanceMetaEl.textContent = `Updated today, ${timeStr}`;
    }
}

function renderDashboardChart(allTransactions) {
    const canvas = document.getElementById("dashboard-bar-chart");
    const rangeSelect = document.getElementById("dashboard-chart-range");
    if (!canvas) return;

    const monthCount = rangeSelect && rangeSelect.value === "6months" ? 6 : 12;
    const series = getMonthlySeries(allTransactions, monthCount);
    drawBarChart(canvas, series);
}

function renderRecentTransactions(allTransactions) {
    const container = document.getElementById("recent-transactions-list");
    if (!container) return;

    const recent = sortTransactionsByDateDesc(allTransactions).slice(0, 5);
    if (recent.length === 0) {
        container.innerHTML = `<div class="empty-state">No transactions yet. Click <strong>+ Add Income</strong> or <strong>+ Add Expense</strong> below to get started.</div>`;
        return;
    }

    container.innerHTML = recent
        .map((tx) => {
            const meta = getCategoryMeta(tx.category, tx.type);
            const iconSvg = getCategoryIconSvg(tx.category, tx.type);
            const amountText = formatCurrency(tx.amount, true, tx.type);
            const dateLabel = formatDateReadable(tx.date);

            return `
                <a href="transactions.html" class="recent-item" title="Open in Transactions">
                    <div class="recent-left">
                        <div class="tx-icon-circle" style="background-color: ${meta.bg}; color: ${meta.iconColor};">
                            ${iconSvg}
                        </div>
                        <div class="recent-info">
                            <div class="recent-title">${escapeHtml(tx.description)}</div>
                            <div class="recent-meta">${escapeHtml(tx.category)} &bull; ${escapeHtml(dateLabel)}</div>
                        </div>
                    </div>
                    <div class="recent-amount ${tx.type}">${escapeHtml(amountText)}</div>
                </a>
            `;
        })
        .join("");
}

function initDashboard() {
    if (!requireAuth()) return;
    initAppShell();

    const transactions = getTransactions();
    renderDashboardKPIs(transactions);
    renderDashboardChart(transactions);
    renderRecentTransactions(transactions);

    const rangeSelect = document.getElementById("dashboard-chart-range");
    if (rangeSelect) {
        rangeSelect.addEventListener("change", () => renderDashboardChart(getTransactions()));
    }

    window.addEventListener("resize", () => {
        clearTimeout(dashboardResizeTimer);
        dashboardResizeTimer = setTimeout(() => {
            renderDashboardChart(getTransactions());
        }, 120);
    });
}

document.addEventListener("DOMContentLoaded", initDashboard);
