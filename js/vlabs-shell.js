/**
 * Virtual Labs Phase 3 Shell Controller
 * Handles navigation, Markdown rendering, JSON quiz rendering,
 * simulation embedding, and feedback/rating modals.
 */
(function () {
  const contentEl = document.getElementById("vl-content");
  const navButtons = document.querySelectorAll(".vl-nav-link");
  const sidebarEl = document.getElementById("vl-sidebar");
  const menuToggleBtn = document.getElementById("menu-toggle");

  const modalBackdrop = document.getElementById("vl-modal-backdrop");
  const modalTitle = document.getElementById("vl-modal-title");
  const modalBody = document.getElementById("vl-modal-body");
  const modalClose = document.getElementById("vl-modal-close");

  const SECTION_MAP = {
    aim: { type: "md", path: "experiment/aim.md", heading: "Aim of Experiment" },
    theory: { type: "md", path: "experiment/theory.md", heading: "Theory" },
    pretest: { type: "quiz", path: "experiment/pretest.json", heading: "Pretest" },
    procedure: { type: "md", path: "experiment/procedure.md", heading: "Procedure" },
    simulation: { type: "sim", path: "experiment/simulation/index.html", heading: "Simulation" },
    posttest: { type: "quiz", path: "experiment/posttest.json", heading: "Posttest" },
    references: { type: "md", path: "experiment/references.md", heading: "References" },
    contributors: { type: "md", path: "experiment/contributors.md", heading: "Contributors" },
    feedback: { type: "feedback", heading: "Feedback" }
  };

  function escapeHtml(str) {
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function formatInline(text) {
    let out = escapeHtml(text);
    // Inline code
    out = out.replace(/`([^`]+)`/g, "<code>$1</code>");
    // Bold
    out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    // Italic
    out = out.replace(/\*([^*]+)\*/g, "<em>$1</em>");
    // Images (must run before links)
    out = out.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1" class="vl-theory-img" />');
    // Links
    out = out.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
    return out;
  }

  function renderMarkdown(mdText) {
    const lines = mdText.replace(/\r\n/g, "\n").split("\n");
    let html = "";
    let inCode = false;
    let codeLang = "";
    let inUl = false;
    let inOl = false;
    let inTable = false;
    let tableRows = [];

    function closeLists() {
      if (inUl) { html += "</ul>"; inUl = false; }
      if (inOl) { html += "</ol>"; inOl = false; }
    }

    function flushTable() {
      if (!inTable || tableRows.length === 0) return;
      html += "<table><thead><tr>";
      const headers = tableRows[0];
      headers.forEach((h) => { html += `<th>${formatInline(h)}</th>`; });
      html += "</tr></thead><tbody>";
      for (let i = 2; i < tableRows.length; i++) {
        html += "<tr>";
        tableRows[i].forEach((cell) => { html += `<td>${formatInline(cell)}</td>`; });
        html += "</tr>";
      }
      html += "</tbody></table>";
      inTable = false;
      tableRows = [];
    }

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];

      if (line.trim().startsWith("```")) {
        closeLists();
        flushTable();
        if (!inCode) {
          inCode = true;
          codeLang = line.trim().slice(3).trim();
          html += `<pre><code class="language-${escapeHtml(codeLang)}">`;
        } else {
          inCode = false;
          html += "</code></pre>";
        }
        continue;
      }

      if (inCode) {
        html += escapeHtml(line) + "\n";
        continue;
      }

      // Skip HTML comments
      if (line.trim().startsWith("<!--") && line.trim().endsWith("-->")) {
        continue;
      }

      // Table row
      if (line.trim().startsWith("|") && line.trim().endsWith("|")) {
        closeLists();
        inTable = true;
        const cells = line.trim().slice(1, -1).split("|").map((c) => c.trim());
        tableRows.push(cells);
        continue;
      } else {
        flushTable();
      }

      if (line.trim() === "---") {
        closeLists();
        html += "<hr />";
        continue;
      }

      if (line.trim() === "") {
        closeLists();
        continue;
      }

      // Headings
      const hMatch = line.match(/^(#{1,4})\s+(.*)$/);
      if (hMatch) {
        closeLists();
        const level = hMatch[1].length;
        const text = hMatch[2];
        if (level === 3 && text.toLowerCase().includes("aim of experiment")) {
          html += `<h3 class="section-underline">${formatInline(text)}</h3>`;
        } else {
          html += `<h${level}>${formatInline(text)}</h${level}>`;
        }
        continue;
      }

      // Ordered list
      const olMatch = line.match(/^\s*\d+[.)]\s+(.*)$/);
      if (olMatch) {
        if (inUl) { html += "</ul>"; inUl = false; }
        if (!inOl) { html += "<ol>"; inOl = true; }
        html += `<li>${formatInline(olMatch[1])}</li>`;
        continue;
      }

      // Unordered list
      const ulMatch = line.match(/^\s*[-*]\s+(.*)$/);
      if (ulMatch) {
        if (inOl) { html += "</ol>"; inOl = false; }
        if (!inUl) { html += "<ul>"; inUl = true; }
        html += `<li>${formatInline(ulMatch[1])}</li>`;
        continue;
      }

      // Standalone image line
      const imgMatch = line.trim().match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
      if (imgMatch) {
        closeLists();
        html += `<figure class="vl-figure"><img src="${escapeHtml(imgMatch[2])}" alt="${escapeHtml(imgMatch[1])}" class="vl-theory-img" /><figcaption>${escapeHtml(imgMatch[1])}</figcaption></figure>`;
        continue;
      }

      closeLists();
      html += `<p>${formatInline(line)}</p>`;
    }

    closeLists();
    flushTable();
    return html;
  }

  function renderQuiz(data) {
    const questions = data.questions || [];
    const DIFF_ORDER = ["beginner", "intermediate", "advanced"];
    const difficulties = DIFF_ORDER.filter((d) =>
      questions.some((q) => (q.difficulty || "beginner").toLowerCase() === d)
    );

    let html = `<div class="quiz-difficulty-bar">`;
    html += `<span>Choose difficulty:</span>`;
    difficulties.forEach((d) => {
      const label = d.charAt(0).toUpperCase() + d.slice(1);
      html += `
        <label class="quiz-difficulty-label">
          <input type="checkbox" class="quiz-diff-cb" value="${escapeHtml(d)}" checked />
          <span>${escapeHtml(label)}</span>
        </label>`;
    });
    html += `</div>`;

    html += `<form id="vl-quiz-form">`;

    questions.forEach((q, idx) => {
      const diff = (q.difficulty || "beginner").toLowerCase();
      html += `<div class="quiz-card" data-qindex="${idx}" data-difficulty="${escapeHtml(diff)}">`;
      html += `<div class="quiz-question">${idx + 1}. ${escapeHtml(q.question)}</div>`;
      html += `<div class="quiz-options">`;
      Object.keys(q.answers).forEach((key) => {
        html += `
          <label class="quiz-option">
            <input type="radio" name="q_${idx}" value="${escapeHtml(key)}" />
            <span><strong>${escapeHtml(key)}.</strong> ${escapeHtml(String(q.answers[key]))}</span>
          </label>`;
      });
      html += `</div>`;
      html += `<div class="quiz-feedback" id="quiz-fb-${idx}" hidden></div>`;
      html += `</div>`;
    });

    html += `<button type="submit" class="vl-btn-blue">Submit Quiz</button> `;
    html += `<button type="button" id="vl-quiz-reset" class="vl-btn-blue" style="background:#555;">Reset Quiz</button>`;
    html += `</form>`;
    html += `<div id="vl-quiz-score" class="quiz-score-banner" hidden></div>`;

    contentEl.innerHTML = html;

    const form = document.getElementById("vl-quiz-form");
    const resetBtn = document.getElementById("vl-quiz-reset");
    const scoreBanner = document.getElementById("vl-quiz-score");
    const diffCheckboxes = contentEl.querySelectorAll(".quiz-diff-cb");

    function filterQuestions() {
      const activeDiffs = Array.from(diffCheckboxes)
        .filter((cb) => cb.checked)
        .map((cb) => cb.value);

      contentEl.querySelectorAll(".quiz-card").forEach((card) => {
        const cardDiff = card.dataset.difficulty;
        const show = activeDiffs.includes(cardDiff);
        card.hidden = !show;
        card.style.display = show ? "" : "none";
      });
    }

    diffCheckboxes.forEach((cb) => {
      cb.addEventListener("change", filterQuestions);
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      let score = 0;
      let visibleCount = 0;
      questions.forEach((q, idx) => {
        const card = contentEl.querySelector(`.quiz-card[data-qindex="${idx}"]`);
        if (card && card.hidden) return;
        visibleCount++;
        const selected = form.querySelector(`input[name="q_${idx}"]:checked`);
        const fbEl = document.getElementById(`quiz-fb-${idx}`);
        fbEl.hidden = false;
        if (!selected) {
          fbEl.className = "quiz-feedback incorrect";
          fbEl.textContent = `Not answered. Correct answer: ${q.correctAnswer}. ${q.explanations[q.correctAnswer] || ""}`;
          return;
        }
        const ans = selected.value;
        if (ans === q.correctAnswer) {
          score++;
          fbEl.className = "quiz-feedback correct";
          fbEl.textContent = q.explanations[ans] || "Correct!";
        } else {
          fbEl.className = "quiz-feedback incorrect";
          fbEl.textContent = `${q.explanations[ans] || "Incorrect."} (Correct: ${q.correctAnswer})`;
        }
      });
      scoreBanner.hidden = false;
      const pct = visibleCount > 0 ? Math.round((score / visibleCount) * 100) : 0;
      scoreBanner.textContent = `Your Score: ${score} / ${visibleCount} (${pct}%)`;
    });

    resetBtn.addEventListener("click", function () {
      form.reset();
      scoreBanner.hidden = true;
      questions.forEach((_, idx) => {
        const fbEl = document.getElementById(`quiz-fb-${idx}`);
        fbEl.hidden = true;
      });
    });
  }

  function renderSimulation() {
    contentEl.innerHTML = `
      <div class="sim-frame-wrap">
        <div class="sim-frame-bar">
          <span><strong>Interactive Simulator:</strong> Single-Bus CPU Datapath &amp; Register Organization</span>
          <a href="experiment/simulation/index.html" target="_blank" rel="noopener noreferrer" class="vl-btn-blue">Open Fullscreen</a>
        </div>
        <iframe class="sim-iframe" src="experiment/simulation/index.html" title="CPU Datapath Simulator"></iframe>
      </div>
    `;
  }

  function renderFeedback() {
    contentEl.innerHTML = `
      <h3 class="section-underline">Feedback</h3>
      <p>Share your feedback on the <strong>CPU Datapath and Register Organization</strong> Virtual Lab experiment.</p>
      <form id="vl-feedback-form" class="feedback-form">
        <div>
          <label for="fb-name">Name</label>
          <input id="fb-name" type="text" required placeholder="Enter your name" />
        </div>
        <div>
          <label for="fb-email">Email</label>
          <input id="fb-email" type="email" required placeholder="Enter your email" />
        </div>
        <div>
          <label for="fb-rating">Overall Experience</label>
          <select id="fb-rating">
            <option value="5">5 - Excellent</option>
            <option value="4">4 - Very Good</option>
            <option value="3">3 - Good</option>
            <option value="2">2 - Fair</option>
            <option value="1">1 - Needs Improvement</option>
          </select>
        </div>
        <div>
          <label for="fb-comments">Comments / Suggestions</label>
          <textarea id="fb-comments" rows="4" required placeholder="Write your feedback..."></textarea>
        </div>
        <div>
          <button type="submit" class="vl-btn-blue">Submit Feedback</button>
        </div>
      </form>
      <div id="vl-feedback-status" class="quiz-score-banner" hidden></div>
    `;

    document.getElementById("vl-feedback-form").addEventListener("submit", function (e) {
      e.preventDefault();
      const name = document.getElementById("fb-name").value.trim();
      const statusEl = document.getElementById("vl-feedback-status");
      statusEl.hidden = false;
      statusEl.textContent = `Thank you, ${name}! Your feedback has been recorded for this session.`;
      this.reset();
    });
  }

  async function loadSection(sectionKey) {
    const cfg = SECTION_MAP[sectionKey] || SECTION_MAP.aim;

    navButtons.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.section === sectionKey);
    });

    if (cfg.type === "sim") {
      renderSimulation();
      return;
    }

    if (cfg.type === "feedback") {
      renderFeedback();
      return;
    }

    contentEl.innerHTML = "<p>Loading...</p>";
    try {
      const resp = await fetch(cfg.path);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      if (cfg.type === "md") {
        const text = await resp.text();
        contentEl.innerHTML = renderMarkdown(text);
      } else if (cfg.type === "quiz") {
        const data = await resp.json();
        renderQuiz(data);
      }
    } catch (err) {
      contentEl.innerHTML = `<p style="color:#c5221f;">Unable to load <code>${escapeHtml(cfg.path)}</code> (${escapeHtml(err.message)}). If opening locally, please serve the folder over HTTP (e.g., <code>python -m http.server</code>).</p>`;
    }
  }

  window.navigateTo = function (sectionKey) {
    window.location.hash = sectionKey;
  };

  navButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      navigateTo(btn.dataset.section);
    });
  });

  menuToggleBtn.addEventListener("click", () => {
    sidebarEl.classList.toggle("collapsed");
  });

  // Modals
  function openModal(title, bodyHtml) {
    modalTitle.textContent = title;
    modalBody.innerHTML = bodyHtml;
    modalBackdrop.classList.add("open");
  }

  modalClose.addEventListener("click", () => {
    modalBackdrop.classList.remove("open");
  });

  // Interactive Star Rating & Rate Me Modal Sync
  let currentRating = 4;
  try {
    const saved = parseInt(localStorage.getItem("vl_exp_rating"), 10);
    if (saved >= 1 && saved <= 5) currentRating = saved;
  } catch (_) {}

  function paintStarGroup(group, value) {
    if (!group) return;
    group.querySelectorAll(".vl-star-btn").forEach((btn) => {
      const r = Number(btn.dataset.rate);
      const on = r <= value;
      btn.textContent = on ? "\u2605" : "\u2606";
      btn.classList.toggle("filled", on);
    });
  }

  function applyRating(value) {
    currentRating = value;
    try { localStorage.setItem("vl_exp_rating", String(value)); } catch (_) {}
    const headerStars = document.getElementById("vl-header-stars");
    if (headerStars) {
      paintStarGroup(headerStars, currentRating);
      headerStars.setAttribute("title", `${currentRating} out of 5 stars (click to rate)`);
    }
    const modalStars = document.getElementById("modal-stars");
    if (modalStars) paintStarGroup(modalStars, currentRating);
    const modalSel = document.getElementById("modal-rate-select");
    if (modalSel) modalSel.value = String(currentRating);
  }

  function bindStarGroup(group) {
    if (!group) return;
    paintStarGroup(group, currentRating);
    group.querySelectorAll(".vl-star-btn").forEach((btn) => {
      const val = Number(btn.dataset.rate);
      btn.addEventListener("mouseenter", () => paintStarGroup(group, val));
      btn.addEventListener("click", () => applyRating(val));
    });
    group.addEventListener("mouseleave", () => paintStarGroup(group, currentRating));
  }

  bindStarGroup(document.getElementById("vl-header-stars"));

  document.getElementById("rate-me-btn").addEventListener("click", () => {
    openModal("Rate This Experiment", `
      <p>How would you rate <strong>CPU Datapath and Register Organization</strong>?</p>
      <div id="modal-stars" class="vl-stars" style="margin-bottom:10px;" role="radiogroup" aria-label="Select rating">
        <button type="button" class="vl-star-btn" data-rate="1" aria-label="Rate 1 out of 5">&#9733;</button>
        <button type="button" class="vl-star-btn" data-rate="2" aria-label="Rate 2 out of 5">&#9733;</button>
        <button type="button" class="vl-star-btn" data-rate="3" aria-label="Rate 3 out of 5">&#9733;</button>
        <button type="button" class="vl-star-btn" data-rate="4" aria-label="Rate 4 out of 5">&#9733;</button>
        <button type="button" class="vl-star-btn" data-rate="5" aria-label="Rate 5 out of 5">&#9733;</button>
      </div>
      <select id="modal-rate-select" style="width:100%;padding:8px;margin-bottom:10px;">
        <option value="5">5 Stars - Excellent</option>
        <option value="4">4 Stars - Very Good</option>
        <option value="3">3 Stars - Good</option>
        <option value="2">2 Stars - Fair</option>
        <option value="1">1 Star - Poor</option>
      </select>
      <button id="modal-rate-submit" class="vl-btn-blue" type="button">Submit Rating</button>
    `);
    const modalStars = document.getElementById("modal-stars");
    const modalSel = document.getElementById("modal-rate-select");
    modalSel.value = String(currentRating);
    bindStarGroup(modalStars);
    modalSel.addEventListener("change", () => applyRating(Number(modalSel.value)));
    document.getElementById("modal-rate-submit").addEventListener("click", () => {
      applyRating(Number(modalSel.value));
      modalBody.innerHTML = `<p>Thank you for your ${currentRating}-star rating!</p>`;
    });
  });

  document.getElementById("report-bug-btn").addEventListener("click", () => {
    openModal("Report a Bug", `
      <p>Describe the issue you encountered:</p>
      <textarea rows="4" style="width:100%;padding:8px;margin-bottom:10px;" placeholder="Describe the bug..."></textarea>
      <button class="vl-btn-blue" onclick="document.getElementById('vl-modal-body').innerHTML='<p>Bug report recorded. Thank you!</p>';">Submit Report</button>
    `);
  });

  window.addEventListener("hashchange", () => {
    const key = window.location.hash.replace("#", "") || "aim";
    loadSection(key);
  });

  const initialKey = window.location.hash.replace("#", "") || "aim";
  loadSection(initialKey);
})();
