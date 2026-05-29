const POKEMON = [
  {
    id: "pikachu",
    answers: ["pikachu", "pickachu", "pickachoo", "pika"],
    hint: "Yellow electric mouse",
    revealMessage: "✓ IT'S PIKACHU! REGISTRATION UNLOCKED.",
  },
];

const UNLOCK_KEY = "hackemon_unlocked";
const POKEMON_KEY = "hackemon_chosen_pokemon";

function normalize(s) {
  return String(s || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function pickPokemon() {
  // Persist the choice so a refresh shows the same silhouette
  let chosen = null;
  try {
    const id = sessionStorage.getItem(POKEMON_KEY);
    if (id) chosen = POKEMON.find((p) => p.id === id) || null;
  } catch (e) {}

  if (!chosen) {
    chosen = POKEMON[Math.floor(Math.random() * POKEMON.length)];
    try {
      sessionStorage.setItem(POKEMON_KEY, chosen.id);
    } catch (e) {}
  }
  return chosen;
}

function setUnlockedUI() {
  document.body.classList.remove("guess-locked");
  document.body.classList.add("unlocked");

  const status = document.getElementById("gp-status");
  if (status) {
    status.textContent = "UNLOCKED";
    status.classList.add("unlocked");
  }
  const btn = document.getElementById("register-btn");
  if (btn) btn.classList.remove("locked");
  const text = document.getElementById("submit-text");
  if (text) text.innerHTML = "&gt;&gt;&nbsp;CATCH 'EM ALL&nbsp;&lt;&lt;";
}

function setLockedUI() {
  document.body.classList.add("guess-locked");

  const status = document.getElementById("gp-status");
  if (status) {
    status.textContent = "LOCKED";
    status.classList.remove("unlocked");
  }
  const btn = document.getElementById("register-btn");
  if (btn) btn.classList.add("locked");
  const text = document.getElementById("submit-text");
  if (text) text.textContent = "SOLVE THE PUZZLE FIRST";
}

function initPuzzle() {
  const chosen = pickPokemon();

  // Reveal the matching silhouette
  document.querySelectorAll(".monster[data-pokemon]").forEach((el) => {
    if (el.dataset.pokemon === chosen.id) el.classList.add("visible");
  });

  const silhouette = document.querySelector(
    `.monster[data-pokemon="${chosen.id}"]`,
  );

  // Already unlocked this session? Skip the puzzle.
  let alreadyUnlocked = false;
  try {
    alreadyUnlocked = sessionStorage.getItem(UNLOCK_KEY) === "1";
  } catch (e) {}

  if (alreadyUnlocked) {
    silhouette?.classList.add("revealed");
    setUnlockedUI();
    // Lock the input so people don't re-guess
    const guessInput = document.getElementById("guess-input");
    const guessBtn = document.querySelector(".guess-btn");
    const hintBtn = document.getElementById("guess-hint-btn");
    if (guessInput) {
      guessInput.disabled = true;
      guessInput.value = chosen.id;
    }
    if (guessBtn) {
      guessBtn.disabled = true;
      guessBtn.textContent = "✓ CAUGHT";
    }
    if (hintBtn) {
      hintBtn.disabled = true;
    }
    const feedback = document.getElementById("guess-feedback");
    if (feedback) {
      feedback.textContent = "> Already authorized this session.";
      feedback.className = "guess-feedback hit";
    }
    return;
  }

  setLockedUI();

  const form = document.getElementById("guess-form");
  const input = document.getElementById("guess-input");
  const feedback = document.getElementById("guess-feedback");
  const triesEl = document.getElementById("guess-tries-count");
  const hintEl = document.getElementById("guess-hint");
  const hintBtn = document.getElementById("guess-hint-btn");

  let tries = 0;

  hintBtn?.addEventListener("click", () => {
    if (!hintEl.hidden) return;
    hintEl.textContent = chosen.hint;
    hintEl.hidden = false;
    hintBtn.textContent = "Hint shown";
    hintBtn.disabled = true;
  });

  form?.addEventListener("submit", (e) => {
    e.preventDefault();
    const guess = normalize(input.value);
    if (!guess) return;

    tries += 1;
    triesEl.textContent = tries;

    const correct = chosen.answers.some((a) => normalize(a) === guess);

    if (correct) {
      // Success
      silhouette?.classList.add("revealed");
      feedback.textContent = chosen.revealMessage;
      feedback.className = "guess-feedback hit";
      input.disabled = true;
      input.blur();
      const gBtn = document.querySelector(".guess-btn");
      if (gBtn) {
        gBtn.disabled = true;
        gBtn.textContent = "✓ CAUGHT";
      }
      if (hintBtn) hintBtn.disabled = true;

      try {
        sessionStorage.setItem(UNLOCK_KEY, "1");
      } catch (e) {}
      setUnlockedUI();
      confetti();

      // gentle scroll-down hint toward registration after a beat
      setTimeout(() => {
        document
          .getElementById("register")
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 1600);
    } else {
      // Miss
      silhouette?.classList.remove("shake");
      void silhouette?.offsetWidth;
      silhouette?.classList.add("shake");

      const insults = [
        "> negative match. try again.",
        "> the pokedex says no.",
        "> that's not it. squint harder.",
        "> wrong. but you almost convinced the system.",
        "> incorrect. the silhouette laughs at you.",
      ];
      feedback.textContent = insults[Math.min(tries - 1, insults.length - 1)];
      feedback.className = "guess-feedback miss";

      if (tries >= 3 && hintEl.hidden) {
        hintEl.textContent = chosen.hint;
        hintEl.hidden = false;
        feedback.textContent = "> Hint unlocked. read carefully.";
        feedback.className = "guess-feedback warn";
        if (hintBtn) {
          hintBtn.textContent = "Hint shown";
          hintBtn.disabled = true;
        }
      }

      input.select();
    }
  });
}

// Boot the puzzle on script load
initPuzzle();

/* ============ FORM SUBMISSION ============ */
const form = document.getElementById("register-form");
const statusEl = document.getElementById("form-status");
const submitBtn = form?.querySelector(".submit-btn");

form?.addEventListener("submit", async (e) => {
  e.preventDefault();

  // Hide success bar on new submission attempt
  const successBar = document.getElementById("success-bar");
  if (successBar) {
    successBar.hidden = true;
  }

  // Gate: require the silhouette puzzle to be solved first
  if (document.body.classList.contains("guess-locked")) {
    setStatus(
      "🔒 Solve the silhouette puzzle above before registering.",
      "err",
    );
    submitBtn?.classList.remove("shaking");
    void submitBtn?.offsetWidth;
    submitBtn?.classList.add("shaking");
    // bring the puzzle into view
    document
      .getElementById("guess-input")
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
    setTimeout(() => document.getElementById("guess-input")?.focus(), 700);
    return;
  }

  // gather + basic validation
  const fd = new FormData(form);
  const data = Object.fromEntries(fd.entries());

  if (
    !data.studentId ||
    !data.email ||
    !data.phone ||
    !data.branch ||
    !data.experience
  ) {
    setStatus("✗ Fill all required slots, Trainer.", "err");
    return;
  }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(data.email)) {
    setStatus("✗ That email looks like a glitched sprite.", "err");
    return;
  }
  // Validate each teammate (any teammate row added must have all 3 fields)
  const teammateCards = document.querySelectorAll(
    "#teammates-list .teammate-card",
  );
  for (let i = 0; i < teammateCards.length; i++) {
    const slot = i + 1;
    const tName = data["teammate" + slot + "Name"];
    const tId = data["teammate" + slot + "StudentId"];
    const tMail = data["teammate" + slot + "Email"];
    const tPhone = data["teammate" + slot + "Phone"];
    const tBranch = data["teammate" + slot + "Branch"];
    if (!tName || !tId || !tMail || !tPhone || !tBranch) {
      setStatus(
        "✗ Teammate " + slot + " is missing details (or remove the slot).",
        "err",
      );
      return;
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(tMail)) {
      setStatus("✗ Teammate " + slot + "'s email is glitched.", "err");
      return;
    }
  }
  data.teamSize = String(1 + teammateCards.length);

  // if (SCRIPT_URL.startsWith("PASTE")) {
  // setStatus("⚠ Endpoint not configured. See SETUP.md.", "err");
  // return;
  // }

  setStatus(">>> Throwing pokeball...", "pending");
  submitBtn?.classList.add("throwing");
  submitBtn?.setAttribute("disabled", "true");

  // metadata
  data.userAgent = navigator.userAgent;
  data.submittedAt = new Date().toISOString();

  try {
    // text/plain avoids CORS preflight against Apps Script
    const res = await fetch("/api/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    // Apps Script returns JSON
    let json;
    try {
      json = await res.json();
    } catch {
      json = { ok: res.ok };
    }

    if (json.ok) {
      setStatus("✓ GOTCHA! Trainer added to the squad.", "ok");
      const successBar = document.getElementById("success-bar");
      if (successBar) {
        successBar.hidden = false;
      }
      form.reset();
      // also clear teammate cards on success
      document.getElementById("teammates-list")?.replaceChildren();
      const addBtn = document.getElementById("add-teammate-btn");
      if (addBtn) {
        addBtn.classList.remove("maxed");
        addBtn.disabled = false;
        addBtn.innerHTML =
          '<span class="pb-mini" aria-hidden="true"></span>+ ADD TEAMMATE';
      }
      confetti();
    } else {
      throw new Error(json.error || "unknown error");
    }
  } catch (err) {
    setStatus("✗ Server fled. " + err.message, "err");
  } finally {
    submitBtn?.classList.remove("throwing");
    submitBtn?.removeAttribute("disabled");
  }
});

function setStatus(text, kind) {
  if (!statusEl) return;
  statusEl.textContent = text;
  statusEl.className = "form-status " + (kind || "");
}

/* ============ TEAMMATES ============ */
const MAX_TEAMMATES = 2; // Main registrant + up to 2 more = team of 3

function initTeammates() {
  const addBtn = document.getElementById("add-teammate-btn");
  const list = document.getElementById("teammates-list");
  if (!addBtn || !list) return;

  function renumber() {
    list.querySelectorAll(".teammate-card").forEach((card, i) => {
      const num = card.querySelector(".teammate-num");
      if (num) num.lastChild.nodeValue = " Teammate " + (i + 1);
      card.dataset.index = i + 1;
      // Names use slot indices so the Apps Script can map them
      const slot = i + 1;
      card.querySelectorAll("input, select").forEach((inp) => {
        if (inp.dataset.role === "name") inp.name = "teammate" + slot + "Name";
        if (inp.dataset.role === "studentId")
          inp.name = "teammate" + slot + "StudentId";
        if (inp.dataset.role === "email")
          inp.name = "teammate" + slot + "Email";
        if (inp.dataset.role === "phone")
          inp.name = "teammate" + slot + "Phone";
        if (inp.dataset.role === "branch")
          inp.name = "teammate" + slot + "Branch";
      });
    });
    if (list.children.length >= MAX_TEAMMATES) {
      addBtn.classList.add("maxed");
      addBtn.disabled = true;
      addBtn.firstElementChild?.remove?.(); // remove pb-mini
      addBtn.textContent = "TEAM IS FULL";
    } else {
      addBtn.classList.remove("maxed");
      addBtn.disabled = false;
      if (!addBtn.querySelector(".pb-mini")) {
        addBtn.innerHTML =
          '<span class="pb-mini" aria-hidden="true"></span>+ ADD TEAMMATE';
      } else {
        // restore default text
        const pb = addBtn.querySelector(".pb-mini").outerHTML;
        addBtn.innerHTML = pb + "+ ADD TEAMMATE";
      }
    }
  }

  function addTeammate() {
    if (list.children.length >= MAX_TEAMMATES) return;
    const card = document.createElement("div");
    card.className = "teammate-card";
    card.innerHTML = `
      <div class="teammate-header">
        <span class="teammate-num">Teammate</span>
        <button type="button" class="remove-teammate-btn" aria-label="remove teammate">remove</button>
      </div>
      <div class="form-grid">
        <label class="field">
          <span class="field-label">TRAINER NAME</span>
          <input
            type="text"
            data-role="name"
            required
            maxlength="60"
            autocomplete="name"
            placeholder="Ash Ketchum"
          />
        </label>

        <label class="field">
          <span class="field-label">USN</span>
          <input
            type="text"
            data-role="studentId"
            required
            maxlength="30"
            placeholder="1RV25CS456"
          />
        </label>

        <label class="field field-wide">
          <span class="field-label">EMAIL</span>
          <input
            type="email"
            data-role="email"
            required
            autocomplete="email"
            placeholder="ashketchum.cs25@rvce.edu.in"
          />
        </label>

        <label class="field">
          <span class="field-label">PHONE</span>
          <input
            type="tel"
            data-role="phone"
            required
            pattern="[0-9+\- ]{7,15}"
            placeholder="+91 9xxxxxxxxx"
          />
        </label>

        <label class="field">
          <span class="field-label">BRANCH</span>
          <select data-role="branch" required>
            <option value="">-- Choose your starter --</option>
            <option>CS</option>
            <option>CI</option>
            <option>CD</option>
            <option>CY</option>
            <option>AS</option>
            <option>BT</option>
            <option>CH</option>
            <option>CV</option>
            <option>EC</option>
            <option>EE</option>
            <option>IM</option>
            <option>ME</option>
            <option>ET</option>
          </select>
        </label>
      </div>
    `;
    list.appendChild(card);
    card.querySelector(".remove-teammate-btn").addEventListener("click", () => {
      card.style.animation = "teammateIn 0.2s reverse";
      setTimeout(() => {
        card.remove();
        renumber();
      }, 180);
    });
    renumber();
    // focus first input of new card
    card.querySelector("input")?.focus();
  }

  addBtn.addEventListener("click", addTeammate);
}

initTeammates();

/* ============ MINI CONFETTI (success burst) ============ */
function confetti() {
  const colors = ["#f8c730", "#4a6fa5", "#d63838", "#5a8a3e", "#2c3540"];
  const root = document.body;
  for (let i = 0; i < 28; i++) {
    const p = document.createElement("span");
    p.style.cssText = `
      position: fixed;
      left: 50%;
      top: 70%;
      width: 8px;
      height: 8px;
      background: ${colors[i % colors.length]};
      pointer-events: none;
      z-index: 9999;
      transform: translate(-50%, -50%);
    `;
    root.appendChild(p);
    const angle = Math.PI * 2 * (i / 28) + (Math.random() - 0.5) * 0.4;
    const dist = 120 + Math.random() * 220;
    const dx = Math.cos(angle) * dist;
    const dy = Math.sin(angle) * dist - 60;
    const rot = (Math.random() - 0.5) * 720;

    p.animate(
      [
        { transform: "translate(-50%, -50%) rotate(0deg)", opacity: 1 },
        {
          transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) rotate(${rot}deg)`,
          opacity: 0,
        },
      ],
      {
        duration: 1200 + Math.random() * 400,
        easing: "cubic-bezier(.2,.7,.3,1)",
      },
    ).onfinish = () => p.remove();
  }
}

/* ============ KONAMI EASTER EGG ============ */
const konami = [
  "ArrowUp",
  "ArrowUp",
  "ArrowDown",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "ArrowLeft",
  "ArrowRight",
  "b",
  "a",
];
let buf = [];
window.addEventListener("keydown", (e) => {
  buf.push(e.key);
  buf = buf.slice(-konami.length);
  if (buf.join(",").toLowerCase() === konami.join(",").toLowerCase()) {
    confetti();
    confetti();
    setStatus("★ secret found — coding club salutes you ★", "ok");
  }
});
