let currentPlayerId = null;

async function ensureSupabasePlayer() {
    const { data: { session }, error: sessionError } =
        await supabaseClient.auth.getSession();

    if (sessionError) throw sessionError;

    if (session?.user) {
        currentPlayerId = session.user.id;
        return currentPlayerId;
    }

    const { data, error } =
        await supabaseClient.auth.signInAnonymously();

    if (error) throw error;

    currentPlayerId = data.user.id;
    return currentPlayerId;
}
// SUPABASE CONNECTION

const SUPABASE_URL = "https://eujtcgtthzmzinymlcwo.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_AHoF23smy0jD90KYRB_YLA_1jY2bCZa";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);

let currentPage = 0;
const levelsPerPage = 12;

let moviesLoadPromise = null;
let movies = [];
let moviesLoaded = false;

const csvUrl = "https://docs.google.com/spreadsheets/d/e/2PACX-1vSG-_H6iKN8eGobFmB6lbofqLnBTLDgs6V7S3pyy-y35Fa6PDpgcNBF-E0pc72r7e67LnZLtQFdFPlY/pub?output=csv";

// Convert CSV text into rows, handling commas and quoted text
function parseCSV(text) {
    const rows = [];
    let row = [];
    let value = "";
    let insideQuotes = false;

    for (let i = 0; i < text.length; i++) {
        const char = text[i];
        const next = text[i + 1];

        if (char === '"' && insideQuotes && next === '"') {
            value += '"';
            i++;
        } else if (char === '"') {
            insideQuotes = !insideQuotes;
        } else if (char === "," && !insideQuotes) {
            row.push(value.trim());
            value = "";
        } else if ((char === "\n" || char === "\r") && !insideQuotes) {
            if (char === "\r" && next === "\n") i++;

            row.push(value.trim());

            if (row.some(cell => cell !== "")) {
                rows.push(row);
            }

            row = [];
            value = "";
        } else {
            value += char;
        }
    }

    row.push(value.trim());

    if (row.some(cell => cell !== "")) {
        rows.push(row);
    }

    return rows;
}

// Fetch movies from Google Sheets

async function loadMovies() {
    if (moviesLoaded) return;

    // Reuse an existing request instead of fetching again
    if (moviesLoadPromise) {
        return moviesLoadPromise;
    }

    moviesLoadPromise = (async () => {
        const response = await fetch(csvUrl, {
            cache: "no-store"
        });

        if (!response.ok) {
            throw new Error("Could not load Google Sheets data.");
        }

        const csvText = await response.text();
        const rows = parseCSV(csvText);

        const headers = rows[0].map(header =>
            header.replace(/^\uFEFF/, "").trim().toLowerCase()
        );

        const getColumn = name => headers.indexOf(name.toLowerCase());

        const nameCol = getColumn("Movie Name");
        const answersCol = getColumn("Accepted Answers");
        const hint1Col = getColumn("Hint 1");
        const hint2Col = getColumn("Hint 2");
        const hint3Col = getColumn("Hint 3");

        if ([nameCol, hint1Col, hint2Col, hint3Col].includes(-1)) {
            throw new Error("Check your Google Sheet column headings.");
        }

        movies = rows.slice(1).map(row => {
            const name = row[nameCol]?.trim();

            return {
                name,
                acceptedAnswers: [
                    name,
                    ...(answersCol >= 0
                        ? (row[answersCol] || "")
                            .split("|")
                            .map(answer => answer.trim())
                            .filter(Boolean)
                        : [])
                ],
                hints: [
                    row[hint1Col] || "",
                    row[hint2Col] || "",
                    row[hint3Col] || ""
                ]
            };
        }).filter(movie =>
            movie.name && movie.hints.every(hint => hint.trim())
        );

        if (movies.length === 0) {
            throw new Error("No valid movies found in your spreadsheet.");
        }

        moviesLoaded = true;
    })();

    try {
        await moviesLoadPromise;
    } catch (error) {
        moviesLoadPromise = null;
        throw error;
    }
}


// Preload movies as soon as the website opens
loadMovies().catch(error => {
    console.warn("Movie preloading failed:", error);
});
let currentLevel = 0;
let hintsRevealed = 0;
let answered = false;
let gameFinished = false;
let checkingAnswer=false;

// ===== TFI BANISA DATA RESET =====

const RESET_VERSION = "2";

if (localStorage.getItem("tfiDataVersion") !== RESET_VERSION) {

    localStorage.removeItem("tfiProgress");
    localStorage.removeItem("tfiPlayerName");
    localStorage.removeItem("tfiHowToPlaySeen");

    localStorage.setItem("tfiDataVersion", RESET_VERSION);
}

// Load fresh progress
let progress = JSON.parse(
    localStorage.getItem("tfiProgress") || "{}"
);


// PAGE NAVIGATION

function showPage(pageId) {

    document.querySelectorAll(".page").forEach(page => {
        page.classList.remove("active");
    });

    document.getElementById(pageId).classList.add("active");
}

function showHome() {
    showPage("home-page");
}

async function showLevels() {
    try {
        await loadMovies();

        // Keep the current page within the available pages
        const totalPages = Math.ceil(movies.length / levelsPerPage);
        currentPage = Math.min(currentPage, totalPages - 1);

        renderLevels();
        showPage("levels-page");

    } catch (error) {
        console.error("Movie loading error:", error);
        alert("Unable to load movies. Please check your internet connection and Google Sheet.");
    }
}



// LEVEL SELECTION


function renderLevels() {
    const grid = document.getElementById("levels-grid");
    grid.innerHTML = "";

    const start = currentPage * levelsPerPage;
    const end = start + levelsPerPage;

    const pageMovies = movies.slice(start, end);

    pageMovies.forEach((movie, i) => {
        const index = start + i;
        const level = index + 1;
        const data = progress[level];

        const completed = data && data.completed;
        const unlocked = index === 0 || progress[index]?.completed === true;

        const card = document.createElement("div");
        card.className = "level-card";

        if (completed) card.classList.add("completed");
        if (!unlocked) card.classList.add("locked");

        card.innerHTML = `
            <h3>${unlocked ? level : "🔒"}</h3>
            <div class="stars">
                ${completed ? "⭐".repeat(data.stars) : unlocked ? "☆☆☆" : "LOCKED"}
            </div>
            <small>${completed ? "COMPLETED" : unlocked ? "PLAY" : "LOCKED"}</small>
        `;

        if (unlocked) {
            card.onclick = () => openLevel(index);
        }

        grid.appendChild(card);
    });

    const totalPages = Math.ceil(movies.length / levelsPerPage);

const pageNumber = document.getElementById("page-number");
const prevButton = document.getElementById("prev-page");
const nextButton = document.getElementById("next-page");
const levelProgress = document.getElementById("level-progress");

if (pageNumber) {
    pageNumber.textContent =
        `Page ${currentPage + 1} of ${totalPages}`;
}

if (prevButton) {
    prevButton.disabled = currentPage === 0;
}

if (nextButton) {
    nextButton.disabled = currentPage >= totalPages - 1;
}

if (levelProgress) {
    const completedCount = Object.values(progress)
        .filter(item => item.completed).length;

    levelProgress.textContent =
        `${completedCount} / ${movies.length} COMPLETED`;
}
}

function changePage(direction) {
    const totalPages = Math.ceil(movies.length / levelsPerPage);

    currentPage += direction;
    currentPage = Math.max(0, Math.min(currentPage, totalPages - 1));

    renderLevels();
}




// OPEN A LEVEL
function openLevel(index) {

    currentLevel = index;

    showPage("game-page");

    loadLevel();

    // Automatically focus on the first letter
    setTimeout(() => {
        const firstInput = document.querySelector("#letter-boxes input");
        if (firstInput) {
            firstInput.focus();
        }
    }, 100);
}


// LOAD GAME

function loadLevel() {

    const movie = movies[currentLevel];

    hintsRevealed = 1;
    answered = false;
    gameFinished = false;
    checkingAnswer = false;

    document.getElementById("game-level").textContent =
        `LEVEL ${currentLevel + 1}`;

    document.getElementById("letter-count").textContent =
        `${movie.name.replace(/\s/g, "").length} LETTERS`;

    document.getElementById("feedback").textContent = "";

    document.getElementById("result-section")
        .classList.remove("show");

    document.getElementById("next-level-btn")
        .classList.remove("show");

    // CREATE LETTER BOXES

    const container = document.getElementById("letter-boxes");

    container.innerHTML = "";

    const letters = movie.name.replace(/\s/g, "");

    for (let i = 0; i < letters.length; i++) {

        const input = document.createElement("input");

        input.type = "text";
        input.maxLength = 1;
        input.className = "letter-input";
        input.autocomplete = "off";
        input.spellcheck = false;

        // Move to next box automatically
        input.addEventListener("input", () => {

            input.value = input.value
                .replace(/[^a-zA-Z]/g, "")
                .slice(-1)
                .toUpperCase();

            if (input.value && input.nextElementSibling) {
                input.nextElementSibling.focus();
            }

            checkCompletedWord();
        });

        // Backspace navigation
        input.addEventListener("keydown", event => {

            if (
                event.key === "Backspace" &&
                !input.value &&
                input.previousElementSibling
            ) {
                input.previousElementSibling.focus();
            }

            if (event.key === "Enter" && !gameFinished) {
    event.preventDefault();
    checkCompletedWord();
}
        });

        container.appendChild(input);
    }

    // RESET HINTS

// RESET HINTS

hintsRevealed = 1;

for (let i = 1; i <= 3; i++) {

    document.getElementById(`hint-card-${i}`)
        .classList.remove("visible");

    document.getElementById(`hint${i}`).textContent =
        movie.hints[i - 1];
}

// SHOW FIRST HINT AUTOMATICALLY

document.getElementById("hint-card-1")
    .classList.add("visible");


    const hintButton = document.getElementById("hint-btn");

    hintButton.disabled = false;
    hintButton.textContent = "💡 HINT";

    document.getElementById("reveal-btn").disabled = false;

    // Focus first letter
    container.querySelector("input").focus();
}


// REVEAL HINTS ONE BY ONE

function revealNextHint() {

    if (answered || hintsRevealed >= 3) return;

    hintsRevealed++;

    const card = document.getElementById(
        `hint-card-${hintsRevealed}`
    );

    card.classList.remove("visible");

    void card.offsetWidth;

    card.classList.add("visible");

    const button = document.getElementById("hint-btn");

    if (hintsRevealed === 3) {
        button.textContent = "ALL HINTS SHOWN";
        button.disabled = true;
    }
}


// CHECK ANSWER AUTOMATICALLY
console.log("Hints revealed:", hintsRevealed);

async function checkCompletedWord() {

    if (answered || checkingAnswer) return;

    const inputs = document.querySelectorAll(".letter-input");

    const userAnswer = Array.from(inputs)
        .map(input => input.value)
        .join("")
        .toLowerCase();

    if (userAnswer.length !== inputs.length) return;

    checkingAnswer = true;

    try {
        await ensureSupabasePlayer();

        const { data, error } =
            await supabaseClient.functions.invoke(
                "validate-guess",
                {
                    body: {
                        level: currentLevel + 1,
                        guess: userAnswer,
                        hintsUsed: hintsRevealed
                    }
                }
            );

        if (error) {
    console.error("Function HTTP status:", error.context?.status);

    if (error.context) {
        console.error(
            "Function response:",
            await error.context.clone().text()
        );
    }

    throw error;
}

        if (data?.correct) {

            // Server currently awards 1 star per level
            const earnedStars = 4 - hintsRevealed;
completeLevel(earnedStars);

            for (let i = 1; i <= 3; i++) {
                document.getElementById(`hint-card-${i}`)
                    .classList.add("visible");
            }

        } else {

            document.getElementById("feedback").textContent =
                "❌ Incorrect! Try again.";

            document.getElementById("feedback").style.color =
                "#ff6868";

            inputs.forEach(input => {
                input.classList.add("wrong");
            });
        }

    
} catch (error) {
    console.error("Answer validation error:", error);

    let errorMessage = error?.message || String(error);

    if (error?.context) {
        try {
            const responseText = await error.context.clone().text();
            console.error("Server response:", responseText);
            errorMessage += " | " + responseText;
        } catch (e) {
            console.error("Could not read server response:", e);
        }
    }

    document.getElementById("feedback").textContent =
        "DEBUG: " + errorMessage.slice(0, 180);

    document.getElementById("feedback").style.color =
        "#ff6868";
}
 finally {
        checkingAnswer = false;
    }
}



// COMPLETE LEVEL

function completeLevel(stars) {

    if (answered) return;
    celebrate();
    document.querySelectorAll(".letter-input").forEach(input => {
    input.classList.add("correct");
});
    answered = true;
    gameFinished = true;

    const level = currentLevel + 1;

    console.log("Previous saved score:", progress[level]?.stars);
console.log("New earned score:", stars);

    const previousStars = progress[level]?.stars || 0;

// Keep the first score permanently
const savedStars = progress[level]?.completed
    ? previousStars
    : stars;

console.log("Final saved score:", savedStars);

progress[level] = {
    completed: true,
    stars: savedStars
};

    localStorage.setItem(
        "tfiProgress",
        JSON.stringify(progress)
    );

    document.getElementById("feedback").textContent =
        "🎉 CORRECT ANSWER!";

    document.getElementById("feedback").style.color =
        "#21d68b";

    document.getElementById("result-title").textContent =
        "LEVEL COMPLETED!";

    document.getElementById("result-answer").textContent =
        movies[currentLevel].name;

document.getElementById("earned-stars").textContent =
    "⭐".repeat(savedStars);

    document.getElementById("result-section")
        .classList.add("show");

    finishGameActions();
    

}


// REVEAL ANSWER

function revealAnswer() {

    if (answered) return;

    answered = true;
    gameFinished = true;

    document.getElementById("feedback").textContent =
        "ANSWER REVEALED!";

    document.getElementById("feedback").style.color =
        "#ffbd39";

    document.getElementById("result-title").textContent =
        "THE MOVIE WAS";

    document.getElementById("result-answer").textContent =
        movies[currentLevel].name;

    document.getElementById("earned-stars").textContent =
        "No stars this time";

    document.getElementById("result-section")
        .classList.add("show");

    // Allow moving forward without earning stars
    finishGameActions();
}


// FINISH ROUND

function finishGameActions() {

    document.querySelectorAll(".letter-input").forEach(input => {
        input.disabled = true;
    });

    document.getElementById("hint-btn").disabled = true;
    document.getElementById("reveal-btn").disabled = true;

    const nextButton = document.getElementById("next-level-btn");

    nextButton.classList.add("show");

    if (currentLevel === movies.length - 1) {
        nextButton.textContent = "BACK TO LEVELS →";
    } else {
        nextButton.textContent = "NEXT LEVEL →";
    }

}


// NEXT LEVEL

function nextLevel() {

    if (!gameFinished) return;

    if (currentLevel < movies.length - 1) {
        openLevel(currentLevel + 1);
    } else {
        showLevels();
    }
}


// INITIAL PAGE

showHome();

function celebrate() {
    const symbols = ["🎉", "🎊", "⭐", "✨", "🥳"];

    for (let i = 0; i < 45; i++) {
        const piece = document.createElement("span");

        piece.className = "confetti";
        piece.textContent =
            symbols[Math.floor(Math.random() * symbols.length)];

        piece.style.left = Math.random() * 100 + "vw";
        piece.style.animationDelay = Math.random() * 1.5 + "s";

        document.body.appendChild(piece);

        setTimeout(() => piece.remove(), 3500);
    }
}


document.addEventListener("keydown", function(event) {
    if (
        event.key === "Enter" &&
        gameFinished &&
        document.getElementById("game-page").classList.contains("active")
    ) {
        nextLevel();
    }
});

function openHowToPlay() {
    startPlaying();
}


function closeHowToPlay() {
    document.getElementById("how-to-play").style.display = "none";
}


async function startPlaying() {

    const popup = document.getElementById("how-to-play");
    const playButton = document.querySelector(".lets-play-btn");

    playButton.disabled = true;
    playButton.textContent = "LOADING...";

    try {

        await loadMovies();

        // Get or create anonymous Supabase account
        const playerId = await ensureSupabasePlayer();

        // Check whether this player already has a username
        const { data: existingPlayer, error } =
            await supabaseClient
                .from("players")
                .select("id, username")
                .eq("id", playerId)
                .maybeSingle();

        if (error) throw error;

        // First-time player
        if (!existingPlayer) {

            popup.style.display = "none";

            document.getElementById("username-setup-popup")
                .style.display = "flex";

            return;
        }

        // Returning player
        localStorage.setItem(
            "tfiPlayerName",
            existingPlayer.username
        );
        localStorage.setItem("tfiHowToPlaySeen", "true");

        currentPage = 0;
        renderLevels();

        popup.style.display = "none";
        showPage("levels-page");

    } catch (error) {

        console.error("Start playing error:", error);

        alert("Unable to start the game. Please try again.");

    } finally {

        playButton.disabled = false;
        playButton.textContent = "LET'S PLAY 🚀";

    }
}


async function openProfile() {
    try {
        await loadMovies();

        const completedCount = Object.values(progress)
            .filter(item => item.completed).length;

        const totalStars = Object.values(progress)
            .filter(item => item.completed)
            .reduce((sum, item) => sum + (item.stars || 0), 0);

        const totalLevels = movies.length;

        const percentage = totalLevels > 0
            ? Math.round((completedCount / totalLevels) * 100)
            : 0;

        document.getElementById("completed-levels").textContent =
            completedCount;

        document.getElementById("total-stars").textContent =
            totalStars;

        document.getElementById("completion-percent").textContent =
            percentage + "%";

        document.getElementById("profile-progress-bar").style.width =
            percentage + "%";

        // Load saved player name
        const savedName = localStorage.getItem("tfiPlayerName");

        document.getElementById("player-name").textContent =
            savedName || "Movie Fan";

        // Show name or name editor
        document.getElementById("name-display").style.display =
            savedName ? "block" : "none";

        document.getElementById("name-editor").style.display =
            savedName ? "none" : "flex";

        // Open profile page
        showPage("profile-page");

    } catch (error) {
        alert("Could not load profile. Please try again.");
        console.error(error);
    }
}


function showNameEditor() {
    document.getElementById("name-display").style.display = "none";
    document.getElementById("name-editor").style.display = "flex";

    const savedName = localStorage.getItem("tfiPlayerName") || "";
    document.getElementById("player-name-input").value = savedName;
}

async function savePlayerName() {
    const name = document.getElementById("player-name-input").value.trim();

    if (!/^[A-Za-z0-9_]{3,16}$/.test(name)) {
        alert("Username must be 3–16 characters and contain only letters, numbers, or underscores.");
        return;
    }

    try {
        const playerId = await ensureSupabasePlayer();

        const { data: existingPlayer, error: fetchError } =
            await supabaseClient
                .from("players")
                .select("id")
                .eq("id", playerId)
                .maybeSingle();

        if (fetchError) throw fetchError;

        let result;

        if (existingPlayer) {
            result = await supabaseClient
                .from("players")
                .update({ username: name })
                .eq("id", playerId);
        } else {
            result = await supabaseClient
                .from("players")
                .insert({
                    id: playerId,
                    username: name
                });
        }

        if (result.error) throw result.error;

        localStorage.setItem("tfiPlayerName", name);

        document.getElementById("player-name").textContent = name;
        document.getElementById("name-editor").style.display = "none";

        alert("Username saved successfully!");

    } catch (error) {
        console.error("Username save error:", error);

        if (error.code === "23505") {
            alert("This username is already taken. Please choose another.");
        } else {
            alert("Could not save username. Check your internet connection and try again.");
        }
    }
}

async function openLeaderboard() {

    showPage("leaderboard-page");

    const leaderboardList =
        document.getElementById("leaderboard-list");

    const podium =
        document.getElementById("leaderboard-podium");

    leaderboardList.innerHTML = "Loading leaderboard...";
    podium.innerHTML = "";

    // Safely display usernames from Supabase
    function escapeHTML(value) {
        return String(value).replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[char]);
    }

    try {

        const { data, error } = await supabaseClient
            .from("players")
            .select("username, total_stars, levels_completed")
            .order("total_stars", { ascending: false })
            .order("levels_completed", { ascending: false })
            .limit(100);

        if (error) throw error;

        if (!data || data.length === 0) {
            podium.innerHTML = "";
            leaderboardList.innerHTML =
                "No players yet. Be the first!";
            return;
        }

        // First, second and third place
        const medals = ["🥇", "🥈", "🥉"];
        const positions = ["first", "second", "third"];

        // Display order: second, first, third
        const podiumOrder = [1, 0, 2];

        podium.innerHTML = podiumOrder
            .filter(index => data[index])
            .map(index => {

                const player = data[index];
                const rank = index + 1;

                const username = escapeHTML(
                    player.username || "Player"
                );

                const initial = escapeHTML(
                    (player.username || "P").charAt(0).toUpperCase()
                );

                const stars = Number(player.total_stars) || 0;

                return `
                    <div class="podium-player ${positions[index]}">

                        <div class="podium-medal">
                            ${medals[index]}
                        </div>

                        <div class="podium-avatar">
                            ${initial}
                        </div>

                        <div class="podium-username">
                            ${username}
                        </div>

                        <div class="podium-score">
                            ⭐ ${stars} Stars
                        </div>

                        <div class="podium-platform">
                            ${rank}
                        </div>

                    </div>
                `;

            }).join("");

        // Display the remaining players below the podium
        const remainingPlayers = data.slice(3);

        if (remainingPlayers.length === 0) {
            leaderboardList.innerHTML = `
                <p style="color:#C084FC; margin-top:15px;">
                    You're seeing all the players!
                </p>
            `;
            return;
        }

        leaderboardList.innerHTML = remainingPlayers
            .map((player, index) => {

                const username = escapeHTML(
                    player.username || "Player"
                );

                const stars = Number(player.total_stars) || 0;
                const completed = Number(player.levels_completed) || 0;

                return `
                    <div class="leaderboard-row">

                        <span class="rank">
                            #${index + 4}
                        </span>

                        <span class="username">
                            ${username}
                        </span>

                        <span class="stars">
                            ⭐ ${stars}
                        </span>

                        <span class="completed">
                            ${completed} Levels
                        </span>

                    </div>
                `;

            }).join("");

    } catch (error) {

        console.error("Leaderboard error:", error);

        podium.innerHTML = "";

        leaderboardList.innerHTML =
            "Unable to load leaderboard. Please try again.";

    }
}



async function registerFirstPlayer() {

    const input = document.getElementById("setup-player-name");
    const feedback = document.getElementById("setup-name-feedback");
    const button = document.getElementById("setup-name-btn");

    const name = input.value.trim();

    if (!/^[A-Za-z0-9_]{3,16}$/.test(name)) {
        feedback.textContent =
            "Username must be 3–16 characters. Use letters, numbers or underscores.";
        return;
    }

    button.disabled = true;
    button.textContent = "CREATING ACCOUNT...";

    try {

        const playerId = await ensureSupabasePlayer();

        const { error } = await supabaseClient
            .from("players")
            .insert({
                id: playerId,
                username: name
            });

        if (error) throw error;

        localStorage.setItem("tfiPlayerName", name);
        localStorage.setItem("tfiHowToPlaySeen", "true");

        document.getElementById("username-setup-popup").style.display = "none";

        document.getElementById("player-name").textContent = name;

        document.getElementById("name-display").style.display = "block";
        document.getElementById("name-editor").style.display = "none";

        currentPage = 0;
        renderLevels();
        showPage("levels-page");

    } catch (error) {

        console.error("Player registration error:", error);

        if (error.code === "23505") {
            feedback.textContent =
                "Username already taken. Please choose another.";
        } else {
            feedback.textContent =
                "Unable to create your account. Please try again.";
        }

    } finally {

        button.disabled = false;
        button.textContent = "START PLAYING 🚀";

    }
}

function showInstructions() {

    const popup = document.getElementById("how-to-play");

    popup.style.display = "flex";

    // Hide the Play button inside the instructions popup
    document.querySelector(".lets-play-btn").style.display = "none";
}

function closeHowToPlay() {

    document.getElementById("how-to-play").style.display = "none";

    // Restore Play button for first-time visitors
    document.querySelector(".lets-play-btn").style.display = "block";
}
// Submit username when Enter key is pressed
document.getElementById("setup-player-name")
    .addEventListener("keydown", function(event) {

        if (event.key === "Enter") {
            event.preventDefault();
            registerFirstPlayer();
        }

    });