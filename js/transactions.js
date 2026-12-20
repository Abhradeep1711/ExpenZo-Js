/**
 * ExpenZo - Transactions Page Logic
 * Handles adding, editing, deleting, searching, filtering, and paginating transactions.
 */

const ITEMS_PER_PAGE = 8;

let currentPage = 1;
let editingId = null;

/**
 * Populate the form Category dropdown based on selected Type (income/expense).
 */
function populateFormCategories(type, selectedValue = "") {
    const select = document.getElementById("tx-category");
    if (!select) return;

    const list = type === "income" ? EXPENZO_CATEGORIES.income : EXPENZO_CATEGORIES.expense;
    select.innerHTML = list
        .map((c) => `<option value="${escapeHtml(c.name)}">${escapeHtml(c.name)}</option>`)
        .join("");

    if (selectedValue && list.some((c) => c.name === selectedValue)) {
        select.value = selectedValue;
    }
}

/**
 * Populate the filter Category dropdown with all unique categories.
 */
function populateFilterCategories() {
    const select = document.getElementById("filter-category");
    if (!select) return;

    const names = [
        ...EXPENZO_CATEGORIES.expense.map((c) => c.name),
        ...EXPENZO_CATEGORIES.income.map((c) => c.name)
    ];
    const unique = [...new Set(names)];

    select.innerHTML =
        `<option value="all">All Categories</option>` +
        unique.map((n) => `<option value="${escapeHtml(n)}">${escapeHtml(n)}</option>`).join("");
}

/**
 * Reset the Add/Edit form back to "Add New Transaction" mode.
 */
function resetTransactionForm() {
    const form = document.getElementById("transaction-form");
    const heading = document.getElementById("form-heading");
    const submitBtn = document.getElementById("tx-submit-btn");
    const actionsWrap = document.getElementById("tx-form-actions");
    const dateInput = document.getElementById("tx-date");
    const typeSelect = document.getElementById("tx-type");

    editingId = null;
    if (form) form.reset();
    if (typeSelect) {
        typeSelect.value = "expense";
        populateFormCategories("expense");
    }
    if (dateInput) dateInput.value = getTodayISO();
    if (heading) heading.textContent = "Add New Transaction";
    if (submitBtn) submitBtn.textContent = "Add Transaction";
    if (actionsWrap) actionsWrap.classList.remove("editing");
}

/**
 * Load an existing transaction into the form for editing.
 */
function startEditTransaction(id) {
    const tx = getTransactions().find((item) => item.id === id);
    if (!tx) return;

    editingId = id;
    document.getElementById("tx-type").value = tx.type;
    populateFormCategories(tx.type, tx.category);
    document.getElementById("tx-amount").value = tx.amount;
    document.getElementById("tx-date").value = tx.date;
    document.getElementById("tx-description").value = tx.description;

    document.getElementById("form-heading").textContent = "Edit Transaction";
    document.getElementById("tx-submit-btn").textContent = "Update Transaction";
    document.getElementById("tx-form-actions").classList.add("editing");

    window.scrollTo({ top: 0, behavior: "smooth" });
    renderTransactionsTable();
}

/**
 * Read current filter values and return matching sorted transactions.
 */
function getFilteredTransactions() {
    const search = (document.getElementById("filter-search")?.value || "").trim().toLowerCase();
    const type = document.getElementById("filter-type")?.value || "all";
    const category = document.getElementById("filter-category")?.value || "all";
    const fromDate = document.getElementById("filter-date-from")?.value || "";
    const toDate = document.getElementById("filter-date-to")?.value || "";

    const sorted = sortTransactionsByDateDesc(getTransactions());

    return sorted.filter((tx) => {
        if (type !== "all" && tx.type !== type) return false;
        if (category !== "all" && tx.category.toLowerCase() !== category.toLowerCase()) return false;
        if (fromDate && tx.date < fromDate) return false;
        if (toDate && tx.date > toDate) return false;
        if (search) {
            const hay = `${tx.description} ${tx.category} ${tx.type} ${tx.amount} ${formatDateDMY(tx.date)}`.toLowerCase();
            if (!hay.includes(search)) return false;
        }
        return true;
    });
}

/**
 * Render the paginated transaction table and footer summary.
 */
function renderTransactionsTable() {
    const tbody = document.getElementById("transactions-tbody");
    const summaryEl = document.getElementById("table-summary");
    const paginationEl = document.getElementById("pagination-controls");
    if (!tbody) return;

    const filtered = getFilteredTransactions();
    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / ITEMS_PER_PAGE));

    if (currentPage > totalPages) currentPage = totalPages;
    if (currentPage < 1) currentPage = 1;

    const startIdx = (currentPage - 1) * ITEMS_PER_PAGE;
    const pageItems = filtered.slice(startIdx, startIdx + ITEMS_PER_PAGE);

    if (total === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" class="empty-state">No transactions found matching your filters.</td>
            </tr>
        `;
        if (summaryEl) summaryEl.textContent = "Showing 0 of 0 transactions";
        if (paginationEl) paginationEl.innerHTML = "";
        return;
    }

    tbody.innerHTML = pageItems
        .map((tx, idx) => {
            const rowNum = startIdx + idx + 1;
            const badgeText = tx.type === "income" ? "Income" : "Expense";
            const amountText = formatCurrency(tx.amount, true, tx.type);
            const rowClass = tx.id === editingId ? "editing-row" : "";

            return `
                <tr class="${rowClass}">
                    <td>${rowNum}</td>
                    <td>${escapeHtml(formatDateDMY(tx.date))}</td>
                    <td><span class="type-badge ${tx.type}">${badgeText}</span></td>
                    <td>${escapeHtml(tx.category)}</td>
                    <td>${escapeHtml(tx.description)}</td>
                    <td class="amount-cell ${tx.type}">${escapeHtml(amountText)}</td>
                    <td>
                        <div class="action-btns">
                            <button type="button" class="icon-btn edit" data-action="edit" data-id="${escapeHtml(tx.id)}" title="Edit transaction" aria-label="Edit transaction">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                    <path d="M12 20h9"/>
                                    <path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z"/>
                                </svg>
                            </button>
                            <button type="button" class="icon-btn delete" data-action="delete" data-id="${escapeHtml(tx.id)}" title="Delete transaction" aria-label="Delete transaction">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                    <polyline points="3 6 5 6 21 6"/>
                                    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
                                    <path d="M10 11v6M14 11v6"/>
                                    <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
                                </svg>
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        })
        .join("");

    if (summaryEl) {
        const endIdx = Math.min(startIdx + ITEMS_PER_PAGE, total);
        summaryEl.textContent = `Showing ${startIdx + 1} to ${endIdx} of ${total} transactions`;
    }

    // Pagination buttons
    if (paginationEl) {
        let html = `<button type="button" class="page-btn" data-page="${currentPage - 1}" ${currentPage === 1 ? "disabled" : ""}>&lsaquo; Previous</button>`;
        for (let p = 1; p <= totalPages; p++) {
            if (p === 1 || p === totalPages || Math.abs(p - currentPage) <= 1) {
                html += `<button type="button" class="page-btn ${p === currentPage ? "active" : ""}" data-page="${p}">${p}</button>`;
            }
        }
        html += `<button type="button" class="page-btn" data-page="${currentPage + 1}" ${currentPage === totalPages ? "disabled" : ""}>Next &rsaquo;</button>`;
        paginationEl.innerHTML = html;
    }
}

function initTransactionsPage() {
    if (!requireAuth()) return;
    initAppShell();

    const typeSelect = document.getElementById("tx-type");
    const dateInput = document.getElementById("tx-date");
    const form = document.getElementById("transaction-form");
    const cancelBtn = document.getElementById("tx-cancel-edit");
    const tbody = document.getElementById("transactions-tbody");
    const paginationEl = document.getElementById("pagination-controls");

    // Pre-select type if navigated via ?type=income or ?type=expense
    const params = new URLSearchParams(window.location.search);
    const presetType = params.get("type");
    const initialType = presetType === "income" || presetType === "expense" ? presetType : "expense";

    typeSelect.value = initialType;
    populateFormCategories(initialType);
    populateFilterCategories();
    dateInput.value = getTodayISO();

    typeSelect.addEventListener("change", () => {
        populateFormCategories(typeSelect.value);
    });

    // Handle Add / Update form submit
    form.addEventListener("submit", (e) => {
        e.preventDefault();

        const payload = {
            type: typeSelect.value,
            amount: document.getElementById("tx-amount").value,
            category: document.getElementById("tx-category").value,
            date: dateInput.value,
            description: document.getElementById("tx-description").value
        };

        const check = validateTransactionInput(payload);
        if (!check.valid) {
            showToast(check.message, "error");
            return;
        }

        if (editingId) {
            updateTransaction(editingId, payload);
            showToast("Transaction updated successfully!", "success");
        } else {
            addTransaction(payload);
            showToast("Transaction added successfully!", "success");
            currentPage = 1;
        }

        resetTransactionForm();
        renderTransactionsTable();
    });

    if (cancelBtn) {
        cancelBtn.addEventListener("click", () => {
            resetTransactionForm();
            renderTransactionsTable();
        });
    }

    // Event delegation for Edit and Delete buttons
    tbody.addEventListener("click", (e) => {
        const btn = e.target.closest("button[data-action]");
        if (!btn) return;

        const action = btn.dataset.action;
        const id = btn.dataset.id;

        if (action === "edit") {
            startEditTransaction(id);
        } else if (action === "delete") {
            if (confirm("Are you sure you want to delete this transaction?")) {
                deleteTransaction(id);
                if (editingId === id) resetTransactionForm();
                showToast("Transaction deleted.", "info");
                renderTransactionsTable();
            }
        }
    });

    // Pagination clicks
    if (paginationEl) {
        paginationEl.addEventListener("click", (e) => {
            const btn = e.target.closest("button[data-page]");
            if (!btn || btn.disabled) return;
            currentPage = Number(btn.dataset.page);
            renderTransactionsTable();
        });
    }

    // Search & filter listeners
    ["filter-search", "filter-type", "filter-category", "filter-date-from", "filter-date-to"].forEach((id) => {
        const el = document.getElementById(id);
        if (!el) return;
        const evt = el.tagName === "INPUT" && el.type === "text" ? "input" : "change";
        el.addEventListener(evt, () => {
            currentPage = 1;
            renderTransactionsTable();
        });
    });

    const resetBtn = document.getElementById("filter-reset-btn");
    if (resetBtn) {
        resetBtn.addEventListener("click", () => {
            document.getElementById("filter-search").value = "";
            document.getElementById("filter-type").value = "all";
            document.getElementById("filter-category").value = "all";
            document.getElementById("filter-date-from").value = "";
            document.getElementById("filter-date-to").value = "";
            currentPage = 1;
            renderTransactionsTable();
        });
    }

    renderTransactionsTable();
}

document.addEventListener("DOMContentLoaded", initTransactionsPage);
