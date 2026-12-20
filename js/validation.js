/**
 * ExpenZo - Form Validation Helpers
 * Simple, clear validation rules for login, signup, and transaction forms.
 */

function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || "").trim());
}

/**
 * Validate a transaction form submission.
 * Returns { valid: boolean, message: string }.
 */
function validateTransactionInput(data) {
    if (!data.type || (data.type !== "income" && data.type !== "expense")) {
        return { valid: false, message: "Please select a valid transaction type." };
    }
    const amount = Number(data.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
        return { valid: false, message: "Please enter a valid amount greater than 0." };
    }
    if (!data.category || !String(data.category).trim()) {
        return { valid: false, message: "Please select a category." };
    }
    if (!data.date) {
        return { valid: false, message: "Please select a transaction date." };
    }
    return { valid: true, message: "" };
}

/**
 * Validate signup form fields.
 */
function validateSignupInput({ name, email, password, confirmPassword }) {
    if (!name || String(name).trim().length < 2) {
        return { valid: false, message: "Please enter your full name (at least 2 characters)." };
    }
    if (!isValidEmail(email)) {
        return { valid: false, message: "Please enter a valid email address." };
    }
    if (!password || String(password).length < 6) {
        return { valid: false, message: "Password must be at least 6 characters long." };
    }
    if (confirmPassword !== undefined && password !== confirmPassword) {
        return { valid: false, message: "Passwords do not match." };
    }
    return { valid: true, message: "" };
}

/**
 * Validate login form fields.
 */
function validateLoginInput({ identifier, password }) {
    if (!identifier || !String(identifier).trim()) {
        return { valid: false, message: "Please enter your email or username." };
    }
    if (!password || !String(password).trim()) {
        return { valid: false, message: "Please enter your password." };
    }
    return { valid: true, message: "" };
}
