/**
 * ExpenZo - Authentication Logic
 * Handles login, signup, logout, session guard, password visibility toggle,
 * and forgot password modal.
 */

/**
 * Guard protected pages. If no user is logged in, automatically start
 * a session only when explicitly coming through login; otherwise redirect to login.html.
 */
function requireAuth() {
    const user = getCurrentUser();
    if (!user) {
        window.location.href = "login.html";
        return null;
    }
    return user;
}

/**
 * Log out the current user and return to the login page.
 */
function logoutUser() {
    clearSession();
    window.location.href = "login.html";
}

/**
 * Toggle password visibility for inputs with an eye button.
 */
function initPasswordToggles() {
    document.querySelectorAll("[data-toggle-password]").forEach((btn) => {
        btn.addEventListener("click", () => {
            const targetId = btn.getAttribute("data-toggle-password");
            const input = document.getElementById(targetId);
            if (!input) return;

            const isHidden = input.type === "password";
            input.type = isHidden ? "text" : "password";
            btn.setAttribute("aria-label", isHidden ? "Hide password" : "Show password");
            btn.classList.toggle("active", isHidden);
        });
    });
}

/**
 * Initialize Login page behavior.
 */
function initLoginPage() {
    const form = document.getElementById("login-form");
    if (!form) return;

    const identifierInput = document.getElementById("login-identifier");
    const passwordInput = document.getElementById("login-password");
    const rememberCheckbox = document.getElementById("remember-me");
    const errorBox = document.getElementById("auth-error");

    // Pre-fill remembered email/username if present
    const remembered = getRememberedEmail();
    if (remembered && identifierInput) {
        identifierInput.value = remembered;
        if (rememberCheckbox) rememberCheckbox.checked = true;
    }

    const showError = (msg) => {
        if (!errorBox) return;
        errorBox.textContent = msg;
        errorBox.classList.add("visible");
    };

    const clearError = () => {
        if (!errorBox) return;
        errorBox.textContent = "";
        errorBox.classList.remove("visible");
    };

    form.addEventListener("submit", (e) => {
        e.preventDefault();
        clearError();

        const identifier = identifierInput.value.trim();
        const password = passwordInput.value;

        const check = validateLoginInput({ identifier, password });
        if (!check.valid) {
            showError(check.message);
            return;
        }

        const users = getUsers();
        const user = users.find(
            (u) =>
                (u.email && u.email.toLowerCase() === identifier.toLowerCase()) ||
                (u.username && u.username.toLowerCase() === identifier.toLowerCase())
        );

        if (!user || user.password !== password) {
            showError("Invalid email/username or password. Demo login: rana@expenzo.app / password123");
            return;
        }

        if (rememberCheckbox && rememberCheckbox.checked) {
            setRememberedEmail(identifier);
        } else {
            setRememberedEmail("");
        }

        setCurrentUser(user);
        window.location.href = "dashboard.html";
    });

    // Quick Forgot Password modal
    const forgotLink = document.getElementById("forgot-password-link");
    const modal = document.getElementById("forgot-modal");
    const closeBtn = document.getElementById("close-forgot-modal");
    const resetForm = document.getElementById("forgot-form");
    const resetMsg = document.getElementById("forgot-message");

    if (forgotLink && modal) {
        forgotLink.addEventListener("click", (e) => {
            e.preventDefault();
            if (resetMsg) {
                resetMsg.textContent = "";
                resetMsg.className = "modal-message";
            }
            modal.classList.add("open");
        });
    }
    if (closeBtn && modal) {
        closeBtn.addEventListener("click", () => modal.classList.remove("open"));
    }
    if (modal) {
        modal.addEventListener("click", (e) => {
            if (e.target === modal) modal.classList.remove("open");
        });
    }
    if (resetForm && resetMsg) {
        resetForm.addEventListener("submit", (e) => {
            e.preventDefault();
            const emailVal = document.getElementById("forgot-email").value.trim();
            if (!isValidEmail(emailVal)) {
                resetMsg.textContent = "Please enter a valid email address.";
                resetMsg.className = "modal-message error";
                return;
            }
            resetMsg.textContent = "Since this is a browser-only demo, use rana@expenzo.app with password: password123.";
            resetMsg.className = "modal-message success";
        });
    }
}

/**
 * Initialize Sign Up page behavior.
 */
function initSignupPage() {
    const form = document.getElementById("signup-form");
    if (!form) return;

    const nameInput = document.getElementById("firstname-input");
    const emailInput = document.getElementById("email-input");
    const passwordInput = document.getElementById("password-input");
    const confirmInput = document.getElementById("repeat-password-input");
    const errorBox = document.getElementById("auth-error");

    const showError = (msg) => {
        if (!errorBox) return;
        errorBox.textContent = msg;
        errorBox.classList.add("visible");
    };

    form.addEventListener("submit", (e) => {
        e.preventDefault();
        if (errorBox) {
            errorBox.textContent = "";
            errorBox.classList.remove("visible");
        }

        const name = nameInput.value.trim();
        const email = emailInput.value.trim();
        const password = passwordInput.value;
        const confirmPassword = confirmInput.value;

        const check = validateSignupInput({ name, email, password, confirmPassword });
        if (!check.valid) {
            showError(check.message);
            return;
        }

        const users = getUsers();
        const exists = users.some((u) => u.email.toLowerCase() === email.toLowerCase());
        if (exists) {
            showError("An account with this email already exists. Please log in instead.");
            return;
        }

        const username = email.split("@")[0].toLowerCase().replace(/[^a-z0-9]/g, "") || "user";
        const newUser = {
            id: generateId("user"),
            name,
            username,
            email,
            password
        };

        users.push(newUser);
        saveUsers(users);
        setCurrentUser(newUser);

        // Seed default sample transactions for the new user so dashboard isn't empty
        saveTransactions(buildDefaultTransactions());

        window.location.href = "dashboard.html";
    });
}

document.addEventListener("DOMContentLoaded", () => {
    initPasswordToggles();
    initLoginPage();
    initSignupPage();
});
