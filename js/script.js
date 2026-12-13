const STORAGE_KEYS = {
    users: "ct_users",
    session: "ct_session",
};

const PUBLIC_PAGES = ["", "index.html", "login.html"];

function readJSON(key, fallback) {
    try {
        const value = JSON.parse(localStorage.getItem(key));
        return value ?? fallback;
    } catch {
        return fallback;
    }
}

function writeJSON(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
}

function escapeHTML(value) {
    const div = document.createElement("div");
    div.textContent = String(value);
    return div.innerHTML;
}

function getUsers() {
    return readJSON(STORAGE_KEYS.users, []);
}

function saveUsers(users) {
    writeJSON(STORAGE_KEYS.users, users);
}

function getCurrentEmail() {
    return localStorage.getItem(STORAGE_KEYS.session);
}

function getCurrentUser() {
    const email = getCurrentEmail();
    if (!email) return null;
    return getUsers().find((user) => user.email === email) || null;
}

function dataKey(type) {
    return `ct_${type}_${getCurrentEmail()}`;
}

function getEntries(type) {
    return readJSON(dataKey(type), []);
}

function saveEntries(type, entries) {
    writeJSON(dataKey(type), entries);
}

function todayString() {
    return new Date().toLocaleDateString();
}

function createId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

/* AUTH */

function register(event) {
    event.preventDefault();

    const name = document.getElementById("regName").value.trim();
    const email = document.getElementById("regEmail").value.trim().toLowerCase();
    const password = document.getElementById("regPassword").value;

    if (!name || !email || password.length < 6) {
        alert("Please fill in all fields. Password must be at least 6 characters.");
        return;
    }

    const users = getUsers();
    if (users.some((user) => user.email === email)) {
        alert("An account with this email already exists. Please log in.");
        window.location.href = "login.html";
        return;
    }

    users.push({ name, email, password });
    saveUsers(users);

    alert("Account created! Please log in.");
    window.location.href = "login.html";
}

function login(event) {
    event.preventDefault();

    const email = document.getElementById("loginEmail").value.trim().toLowerCase();
    const password = document.getElementById("loginPassword").value;

    const user = getUsers().find(
        (u) => u.email === email && u.password === password
    );

    if (!user) {
        alert("Invalid email or password.");
        return;
    }

    localStorage.setItem(STORAGE_KEYS.session, user.email);
    window.location.href = "dashboard.html";
}

function logout(event) {
    if (event) event.preventDefault();
    localStorage.removeItem(STORAGE_KEYS.session);
    window.location.href = "login.html";
}

/* FOOD */

function addFood(event) {
    event.preventDefault();

    const name = document.getElementById("foodName").value.trim();
    const meal = document.getElementById("mealType").value;
    const calories = Number(document.getElementById("calories").value);

    if (!name || !Number.isFinite(calories) || calories < 0) {
        alert("Please enter a valid food name and calories.");
        return;
    }

    const foods = getEntries("food");
    foods.push({ id: createId(), date: todayString(), name, meal, calories });
    saveEntries("food", foods);

    event.target.reset();
    alert("Food saved!");
}

function deleteFood(id) {
    saveEntries("food", getEntries("food").filter((item) => item.id !== id));
    renderFoodHistory();
}

function renderFoodHistory() {
    const table = document.getElementById("foodTable");
    const empty = document.getElementById("noFood");
    if (!table) return;

    const foods = getEntries("food");
    table.innerHTML = foods
        .map(
            (item) => `
        <tr>
            <td>${escapeHTML(item.date)}</td>
            <td>${escapeHTML(item.name)}</td>
            <td>${escapeHTML(item.meal)}</td>
            <td>${escapeHTML(item.calories)} kcal</td>
            <td><button class="delete-btn" data-id="${escapeHTML(item.id)}">Delete</button></td>
        </tr>`
        )
        .join("");

    table.querySelectorAll(".delete-btn").forEach((btn) => {
        btn.addEventListener("click", () => deleteFood(btn.dataset.id));
    });

    if (empty) empty.style.display = foods.length ? "none" : "block";
}

/* EXERCISE */

function addExercise(event) {
    event.preventDefault();

    const name = document.getElementById("exerciseName").value.trim();
    const duration = Number(document.getElementById("duration").value);
    const caloriesBurned = Math.round(Number(document.getElementById("caloriesBurned").value));

    if (!name || !Number.isFinite(duration) || duration < 1) {
        alert("Please enter a valid exercise and duration.");
        return;
    }

    if (!Number.isFinite(caloriesBurned) || caloriesBurned < 0 || caloriesBurned > 5000) {
        alert("Please enter calories burned between 0 and 5000 kcal.");
        return;
    }

    const exercises = getEntries("exercise");
    exercises.push({ id: createId(), date: todayString(), name, duration, caloriesBurned });
    saveEntries("exercise", exercises);

    event.target.reset();
    renderExerciseLog();
}

function burnedCalories(item) {
    const value = Number(item.caloriesBurned);
    return Number.isFinite(value) && value > 0 ? value : 0;
}

function deleteExercise(id) {
    saveEntries("exercise", getEntries("exercise").filter((item) => item.id !== id));
    renderExerciseLog();
}

function renderExerciseLog() {
    const table = document.getElementById("exerciseTable");
    const empty = document.getElementById("noExercise");
    if (!table) return;

    const exercises = getEntries("exercise");
    table.innerHTML = exercises
        .map(
            (item) => `
        <tr>
            <td>${escapeHTML(item.date)}</td>
            <td>${escapeHTML(item.name)}</td>
            <td>${escapeHTML(item.duration)} min</td>
            <td>${escapeHTML(burnedCalories(item))} kcal</td>
            <td><button class="delete-btn" data-id="${escapeHTML(item.id)}">Delete</button></td>
        </tr>`
        )
        .join("");

    table.querySelectorAll(".delete-btn").forEach((btn) => {
        btn.addEventListener("click", () => deleteExercise(btn.dataset.id));
    });

    if (empty) empty.style.display = exercises.length ? "none" : "block";
}

/* DASHBOARD */

function renderDashboard() {
    const nameEl = document.getElementById("dashboardName");
    if (!nameEl) return;

    const user = getCurrentUser();
    nameEl.textContent = user ? user.name : "User";

    const today = todayString();
    const todaysFood = getEntries("food").filter((item) => item.date === today);
    const exercises = getEntries("exercise");
    const todaysExercise = exercises.filter((item) => item.date === today);

    const totalCalories = todaysFood.reduce((sum, item) => sum + Number(item.calories || 0), 0);
    const totalMinutes = todaysExercise.reduce((sum, item) => sum + Number(item.duration || 0), 0);
    const totalBurned = todaysExercise.reduce((sum, item) => sum + burnedCalories(item), 0);
    const netCalories = totalCalories - totalBurned;

    document.getElementById("foodCount").textContent = todaysFood.length;
    document.getElementById("totalCalories").textContent = `${totalCalories} kcal`;
    document.getElementById("totalBurned").textContent = `${totalBurned} kcal`;
    document.getElementById("totalExercise").textContent = `${totalMinutes} min of exercise`;
    document.getElementById("netCalories").textContent = `${netCalories} kcal`;
    document.getElementById("netBreakdown").textContent = `${totalCalories} eaten - ${totalBurned} burned`;

    renderCalorieGoal(netCalories);

    const recentFood = document.getElementById("recentFood");
    if (todaysFood.length) {
        recentFood.innerHTML = `<ul class="about-list">${todaysFood
            .map((item) => `<li>${escapeHTML(item.name)} (${escapeHTML(item.meal)}) - ${escapeHTML(item.calories)} kcal</li>`)
            .join("")}</ul>`;
    }

    const recentExercise = document.getElementById("recentExercise");
    const latest = exercises.slice(-5).reverse();
    if (latest.length) {
        recentExercise.innerHTML = `<ul class="about-list">${latest
            .map((item) => `<li>${escapeHTML(item.date)}: ${escapeHTML(item.name)} - ${escapeHTML(item.duration)} min, ${escapeHTML(burnedCalories(item))} kcal</li>`)
            .join("")}</ul>`;
    }
}

/* CALORIE GOAL */

const DEFAULT_CALORIE_GOAL = 2000;
const MIN_CALORIE_GOAL = 500;
const MAX_CALORIE_GOAL = 10000;

function getCalorieGoal() {
    const goal = Number(getCurrentUser()?.calorieGoal);
    return Number.isFinite(goal) && goal > 0 ? goal : DEFAULT_CALORIE_GOAL;
}

function renderCalorieGoal(netCalories) {
    const status = document.getElementById("goalStatus");
    if (!status) return;

    const goal = getCalorieGoal();
    const percent = Math.max(0, Math.round((netCalories / goal) * 100));
    const difference = goal - netCalories;
    const over = difference < 0;

    status.textContent = `Net ${netCalories} of ${goal} kcal (${percent}%)`;

    const fill = document.getElementById("goalFill");
    fill.style.width = `${Math.min(percent, 100)}%`;
    fill.classList.toggle("over", over);

    const progress = document.getElementById("goalProgress");
    progress.setAttribute("aria-valuenow", String(Math.min(percent, 100)));
    progress.setAttribute("aria-valuetext", status.textContent);

    const remaining = document.getElementById("goalRemaining");
    remaining.textContent = over
        ? `${Math.abs(difference)} kcal over your goal`
        : `${difference} kcal remaining`;
    remaining.classList.toggle("over", over);

    const input = document.getElementById("calorieGoal");
    if (document.activeElement !== input) input.value = goal;
}

function saveCalorieGoal(event) {
    event.preventDefault();

    const user = getCurrentUser();
    if (!user) return logout();

    const goal = Math.round(Number(document.getElementById("calorieGoal").value));
    if (!Number.isFinite(goal) || goal < MIN_CALORIE_GOAL || goal > MAX_CALORIE_GOAL) {
        alert(`Please enter a goal between ${MIN_CALORIE_GOAL} and ${MAX_CALORIE_GOAL} kcal.`);
        return;
    }

    saveUsers(getUsers().map((u) => (u.email === user.email ? { ...u, calorieGoal: goal } : u)));
    document.getElementById("calorieGoal").blur();
    renderDashboard();
}

/* PROFILE */

function renderProfile() {
    const nameInput = document.getElementById("profileName");
    const emailInput = document.getElementById("profileEmail");
    if (!nameInput || !emailInput) return;

    const user = getCurrentUser();
    if (!user) return;
    nameInput.value = user.name;
    emailInput.value = user.email;
}

function updateProfile(event) {
    event.preventDefault();

    const user = getCurrentUser();
    if (!user) return logout();

    const newName = document.getElementById("profileName").value.trim();
    const newEmail = document.getElementById("profileEmail").value.trim().toLowerCase();

    if (!newName || !newEmail) {
        alert("Name and email cannot be empty.");
        return;
    }

    const users = getUsers();
    if (newEmail !== user.email && users.some((u) => u.email === newEmail)) {
        alert("That email is already used by another account.");
        return;
    }

    if (newEmail !== user.email) {
        ["food", "exercise"].forEach((type) => {
            const entries = getEntries(type);
            localStorage.removeItem(dataKey(type));
            writeJSON(`ct_${type}_${newEmail}`, entries);
        });
    }

    saveUsers(
        users.map((u) => (u.email === user.email ? { ...u, name: newName, email: newEmail } : u))
    );
    localStorage.setItem(STORAGE_KEYS.session, newEmail);

    alert("Profile updated!");
}

/* INIT */

function currentPage() {
    return window.location.pathname.split("/").pop();
}

document.addEventListener("DOMContentLoaded", () => {
    const page = currentPage();
    const loggedIn = Boolean(getCurrentUser());

    if (!PUBLIC_PAGES.includes(page) && !loggedIn) {
        window.location.replace("login.html");
        return;
    }

    if (PUBLIC_PAGES.includes(page) && loggedIn) {
        window.location.replace("dashboard.html");
        return;
    }

    renderDashboard();
    renderFoodHistory();
    renderExerciseLog();
    renderProfile();
});
