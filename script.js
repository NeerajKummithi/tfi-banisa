let currentPage = 0;
const levelsPerPage = 12;
const movies = [
    {
    name: "Darling",
    hints: [
        "A young man attends a reunion party where he unexpectedly comes face to face with a girl from his childhood. Seeing her again brings back memories and feelings he has carried for years.",

        "When the girl's father asks him to tell a story about how he met her, he begins narrating an imaginary romantic adventure set during a trip to Switzerland. The story includes funny moments, friendship and unexpected situations.",

        "As the story continues, he describes how he tries to win the heart of a girl who is already close to him. The movie features Prabhas as Prabha and Kajal Aggarwal as Nandini."
    ]
},
   {
    name: "Eega",
    hints: [
        "A young man falls in love with a girl and dreams of spending his life with her. But a wealthy and powerful businessman becomes jealous of their relationship and creates a terrible situation.",
        "After an unexpected twist, the young man returns in a completely different form. Although everyone underestimates him, he finds clever ways to trouble the person responsible for his situation.",
        "The hero takes revenge as a housefly and uses creative tricks to protect his love. Nani plays the lead role, alongside Samantha and Sudeep."
    ]
},
    {
    name: "Okkadu",
    hints: [
        "A young man visits another city to participate in a sporting event. During his stay, he comes across a girl who is desperately trying to escape from a powerful man.",
        "He decides to protect her and secretly takes her to his home. He hides her from the people searching for her, leading to several tense and funny situations.",
        "The hero is a kabaddi player named Ajay, and the story features a famous chase involving a villain played by Prakash Raj."
    ]
},
    {
    name: "Race Gurram",
    hints: [
        "Two brothers have completely different personalities. One is serious and responsible, while the other enjoys life, jokes around and gets into trouble.",
        "The fun-loving brother accidentally gets involved in a dangerous situation involving a powerful criminal. His brother, who works as a police officer, becomes part of the same conflict.",
        "The hero is Lucky, who constantly irritates his serious brother Ram. Allu Arjun plays the lead role."
    ]
},
 {
    name: "Janatha Garage",
    hints: [
        "A young man who loves nature and environmental protection gets involved in an unexpected situation after meeting a group of people who help those facing injustice.",
        "He enters a garage that is more than just a place where vehicles are repaired. The people there have a strong connection with helping ordinary people in trouble.",
        "The story features a powerful garage owner played by Mohanlal and Jr NTR as Anand."
    ]
},
  {
    name: "Rangasthalam",
    hints: [
        "In a village, a powerful president controls almost everything, and the villagers are afraid to question him. A young man who has difficulty hearing in one ear lives a carefree life with his brother.",
        "When his brother decides to challenge the village president, the young man gets pulled into the village's political conflicts. Their family faces unexpected consequences.",
        "The hero Chitti Babu works as a tractor mechanic and is played by Ram Charan. Samantha plays Rama Lakshmi."
    ]
},
  {
    name: "Gabbar Singh",
    hints: [
        "A police officer is transferred to a place where a local troublemaker has created fear among the people. Instead of being intimidated, the officer decides to deal with him in his own entertaining style.",
        "The officer frequently makes fun of criminals and uses unusual methods to handle situations. His attitude and funny conversations become a major part of the story.",
        "The hero adopts the name Gabbar Singh and challenges a powerful local politician played by Abhimanyu Singh."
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

function openHowToPlay() {
    document.getElementById("how-to-play").style.display = "flex";
}

function closeHowToPlay() {
    document.getElementById("how-to-play").style.display = "none";
}

function startPlaying() {
    document.getElementById("how-to-play").style.display = "none";
    showLevels();
}
