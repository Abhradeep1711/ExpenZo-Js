/**
 * ExpenZo - Reports & Analytics Page Logic
 * Handles date-range filters (This Week, This Month, This Year, Custom Range),
 * summary cards, Income vs Expense bar chart, Expense by Category doughnut chart,
 * and Monthly Spending Trend line/area chart.
 */

let activePeriod = "month";
let customFrom = "";
let customTo = "";
let analyticsResizeTimer = null;

function getPeriodLabel(period) {
    if (period === "week") return "This Week";
    if (period === "month") return "This Month";
    if (period === "year") return "This Year";
    if (period === "custom") {
        if (customFrom && customTo) return `${formatDateDMY(customFrom)} - ${formatDateDMY(customTo)}`;
        if (customFrom) return `From ${formatDateDMY(customFrom)}`;
        if (customTo) return `Until ${formatDateDMY(customTo)}`;
        return "Custom Range";
    }
    return "This Month";
}

function renderReportsView() {
    const allTransactions = getTransactions();
    const filtered = filterTransactionsByPeriod(allTransactions, activePeriod, customFrom, customTo);
    const totals = calculateTotals(filtered);
    const periodLabel = getPeriodLabel(activePeriod);

    // Summary KPI cards
    document.getElementById("report-income").textContent = formatCurrency(totals.income);
    document.getElementById("report-expense").textContent = formatCurrency(totals.expense);
    document.getElementById("report-balance").textContent = formatCurrency(totals.balance);
    document.querySelectorAll(".report-period-label").forEach((el) => {
        el.textContent = periodLabel;
    });

    // Monthly series for bar & trend charts (shows year overview clearly)
    const monthlySeries = getMonthlySeries(allTransactions, 12);
    drawBarChart(document.getElementById("reports-bar-chart"), monthlySeries);
    drawLineAreaChart(document.getElementById("spending-trend-chart"), monthlySeries);

    // Expense by Category doughnut chart (reflects selected period!)
    const breakdown = getCategoryBreakdown(filtered);
    drawDoughnutChart(
        document.getElementById("category-doughnut-chart"),
        breakdown.items,
        breakdown.total
    );

    const legendEl = document.getElementById("category-legend");
    if (legendEl) {
        if (breakdown.items.length === 0) {
            legendEl.innerHTML = `<div class="empty-state" style="padding: 10px 0;">No expenses in this period.</div>`;
        } else {
            legendEl.innerHTML = breakdown.items
                .map(
                    (item) => `
                        <div class="cat-legend-row">
                            <div class="cat-legend-left">
                                <span class="cat-dot" style="background-color: ${item.color};"></span>
                                <span>${escapeHtml(item.name)}</span>
                            </div>
                            <span class="cat-percent">${item.percent}%</span>
                        </div>
                    `
                )
                .join("");
        }
    }
}

function initAnalyticsPage() {
    if (!requireAuth()) return;
    initAppShell();

    const pills = document.querySelectorAll(".filter-pill[data-period]");
    const customPanel = document.getElementById("custom-range-panel");
    const fromInput = document.getElementById("report-date-from");
    const toInput = document.getElementById("report-date-to");
    const applyBtn = document.getElementById("apply-custom-range");

    // Default custom range inputs to current month
    const now = new Date();
    const firstOfMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
    if (fromInput) fromInput.value = firstOfMonth;
    if (toInput) toInput.value = getTodayISO();

    pills.forEach((pill) => {
        pill.addEventListener("click", () => {
            pills.forEach((p) => p.classList.remove("active"));
            pill.classList.add("active");

            activePeriod = pill.dataset.period;
            if (activePeriod === "custom") {
                customPanel.classList.add("open");
                customFrom = fromInput.value;
                customTo = toInput.value;
            } else {
                customPanel.classList.remove("open");
            }
            renderReportsView();
        });
    });

    if (applyBtn) {
        applyBtn.addEventListener("click", () => {
            customFrom = fromInput.value;
            customTo = toInput.value;
            if (customFrom && customTo && customFrom > customTo) {
                showToast("Start date cannot be after end date.", "error");
                return;
            }
            activePeriod = "custom";
            renderReportsView();
        });
    }

    renderReportsView();

    window.addEventListener("resize", () => {
        clearTimeout(analyticsResizeTimer);
        analyticsResizeTimer = setTimeout(renderReportsView, 120);
    });
}

document.addEventListener("DOMContentLoaded", initAnalyticsPage);
