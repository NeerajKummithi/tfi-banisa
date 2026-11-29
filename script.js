let currentPage = 0;
const levelsPerPage = 12;
const movies = [
    {
        name: "Baahubali",
        hints: [
            "A young man grows up near a massive waterfall and dreams of exploring the world beyond it.",
            "He falls in love with a warrior woman named Avanthika.",
            "He discovers his connection to Mahishmati and its imprisoned queen."
        ]
    },
    {
        name: "Magadheera",
        hints: [
            "A young man experiences strange memories connected to a past life.",
            "A princess and a warrior fall in love hundreds of years ago.",
            "The story moves between the present and a battle from 400 years earlier."
        ]
    },
    {
        name: "Pokiri",
        hints: [
            "A fearless young man gets involved in the dangerous world of gangsters.",
            "He works with a powerful gang leader but has a hidden identity.",
            "The character Pandu is involved in a major revelation about his real mission."
        ]
    },
    {
        name: "Athadu",
        hints: [
            "A professional killer gets caught in an unexpected situation after a political assassination attempt.",
            "He takes another person's identity and enters an unfamiliar family.",
            "A young woman named Poori becomes connected to his new life."
        ]
    },
    {
        name: "Eega",
        hints: [
            "A man falls in love with a woman who is also loved by a wealthy businessman.",
            "His life takes an unexpected turn because of a murder.",
            "He returns in an unusual form and seeks revenge."
        ]
    },
    {
        name: "Jersey",
        hints: [
            "A former cricketer struggles to restart his career.",
            "His young son wishes to receive a cricket jersey from him.",
            "He returns to the cricket field despite being considered too old."
        ]
    },
    {
        name: "Rangasthalam",
        hints: [
            "The story takes place in a village during the 1980s.",
            "The protagonist has a hearing impairment.",
            "He and his brother challenge a powerful village president."
        ]
    },
    {
        name: "Maharshi",
        hints: [
            "A successful businessman returns to India after achieving success abroad.",
            "His college friendship plays an important role in changing his priorities.",
            "He stands with farmers and fights for their rights."
        ]
    },
    {
        name: "Srimanthudu",
        hints: [
            "A wealthy young man feels that his life lacks a meaningful purpose.",
            "He decides to adopt a village and improve the lives of its people.",
            "He faces a powerful local opponent who exploits the villagers."
        ]
    }
    ,
{
    name: "RRR",
    hints: [
        "Two strangers become close friends.",
        "One is searching for a kidnapped girl.",
        "Ram and Bheem are the central characters."
    ]
},
{
    name: "Salaar",
    hints: [
        "Two childhood friends make a powerful promise.",
        "The story takes place in the fictional kingdom of Khansaar.",
        "Deva and Varadha are the main characters."
    ]
},
{
    name: "Pushpa",
    hints: [
        "A man rises through the world of red sandalwood smuggling.",
        "His journey begins as a labourer.",
        "Pushpa Raj becomes a powerful name."
    ]
},
{
    name: "Gabbar Singh",
    hints: [
        "A fearless police officer arrives in a village where a powerful criminal controls everything.",
        "He uses his unique attitude and methods to challenge the criminal's gang.",
        "Venkataratnam Naidu becomes known as Gabbar Singh."
    ]
},
{
    name: "Mirchi",
    hints: [
        "A young man believes in solving problems through love and peace rather than violence.",
        "He visits a village where two families have been fighting for generations.",
        "His connection to the village and its past reveals a surprising truth."
    ]
},
    {
    name: "Dookudu",
    hints: [
        "A police officer goes undercover to get close to a powerful politician.",
        "His father has a special connection to the politician.",
        "Ajay is the police officer's name."
    ]
},
    {
    name: "Ala Vaikunthapurramuloo",
    hints: [
        "A young man discovers that his life may have been shaped by a secret from the day he was born.",
        "Two babies were switched at birth, leading to two very different families.",
        "The story features Bantu, Valmiki and a wealthy family."
    ]
},
{
    name: "Dookudu",
    hints: [
        "A determined police officer takes on a dangerous mission while trying to protect someone close to him.",
        "He uses a clever plan involving a fake situation to fulfil his father's wish.",
        "Mahesh Babu plays a police officer named Ajay."
    ]
}

];

let currentLevel = 0;
let hintsRevealed = 0;
let answered = false;
let gameFinished = false;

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

function showLevels() {
    renderLevels();
    showPage("levels-page");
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

    loadLevel();

    showPage("game-page");
}


// LOAD GAME

function loadLevel() {

    const movie = movies[currentLevel];

    hintsRevealed = 1;
    answered = false;
    gameFinished = false;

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

function checkCompletedWord() {

    if (answered) return;

    const inputs = document.querySelectorAll(".letter-input");

    const userAnswer = Array.from(inputs)
        .map(input => input.value)
        .join("")
        .toLowerCase();

    if (userAnswer.length !== inputs.length) return;

    const correctAnswer = movies[currentLevel].name
        .replace(/\s/g, "")
        .toLowerCase();

    if (userAnswer === correctAnswer) {

        // Star calculation
        let stars = 3 - Math.max(0, hintsRevealed - 1);

        completeLevel(stars);

    } else {

        document.getElementById("feedback").textContent =
            "❌ Incorrect! Try again.";

        document.getElementById("feedback").style.color =
            "#ff6868";

        inputs.forEach(input => {
            input.classList.add("wrong");
        });

        // Remove wrong styling after correction
        inputs.forEach(input => {
            input.addEventListener("input", () => {
                input.classList.remove("wrong");
            });
        });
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

    const previousStars = progress[level]?.stars || 0;

    // Keep the best star score
    const bestStars = Math.max(previousStars, stars);

    progress[level] = {
        completed: true,
        stars: bestStars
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
        "⭐".repeat(stars);

    document.getElementById("result-section")
        .classList.add("show");

    finishGameActions();
    

}


// REVEAL ANSWER

function revealAnswer() {

    if (answered) return;

    answered = true;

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
