// ============================================================
// Theme toggle (light / dark)
// ============================================================
const themeToggle = document.getElementById("themeToggle");
const root = document.documentElement;

if (themeToggle) {
  themeToggle.addEventListener("click", () => {
    const current = root.getAttribute("data-theme") === "dark" ? "dark" : "light";
    const next = current === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    localStorage.setItem("theme", next);
  });
}

// ============================================================
// Mobile navigation toggle
// ============================================================
const header = document.querySelector(".site-header");
const navToggle = document.getElementById("navToggle");

if (navToggle) {
  navToggle.addEventListener("click", () => {
    const isOpen = header.classList.toggle("is-open");
    navToggle.setAttribute("aria-expanded", String(isOpen));
    navToggle.setAttribute("aria-label", isOpen ? "Menü schließen" : "Menü öffnen");
  });

  document.querySelectorAll(".mobile-nav a").forEach((link) => {
    link.addEventListener("click", () => {
      header.classList.remove("is-open");
      navToggle.setAttribute("aria-expanded", "false");
      navToggle.setAttribute("aria-label", "Menü öffnen");
    });
  });
}

// ============================================================
// Reveal-on-scroll
// ============================================================
const revealTargets = document.querySelectorAll(
  ".about__grid, .domain, .process__item, .studio__grid, .testimonial, .booking__grid"
);

revealTargets.forEach((el) => el.classList.add("reveal"));

const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (!prefersReducedMotion && "IntersectionObserver" in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.15, rootMargin: "0px 0px -60px 0px" }
  );

  revealTargets.forEach((el) => observer.observe(el));
} else {
  revealTargets.forEach((el) => el.classList.add("is-visible"));
}

// ============================================================
// Booking calendar
// ============================================================
const datesEl = document.getElementById("bookingDates");
const timesEl = document.getElementById("bookingTimes");
const summaryEl = document.getElementById("bookingSummary");
const bookingForm = document.getElementById("bookingForm");

if (datesEl && timesEl && bookingForm) {
  const WEEKDAYS = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
  const MONTHS = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];

  let selectedDate = null; // { iso, label }
  let selectedTime = null; // "08:00"

  // Build the next 14 bookable days (studio closed Sundays), starting tomorrow
  const days = [];
  const cursor = new Date();
  cursor.setDate(cursor.getDate() + 1);
  while (days.length < 14) {
    if (cursor.getDay() !== 0) {
      days.push(new Date(cursor));
    }
    cursor.setDate(cursor.getDate() + 1);
  }

  days.forEach((date) => {
    const iso = date.toISOString().slice(0, 10);
    const label = `${String(date.getDate()).padStart(2, "0")}.${String(date.getMonth() + 1).padStart(2, "0")}`;
    const fullLabel = `${WEEKDAYS[date.getDay()]}, ${date.getDate()}. ${MONTHS[date.getMonth()]}`;

    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "date-chip";
    chip.setAttribute("role", "option");
    chip.setAttribute("aria-pressed", "false");
    chip.dataset.iso = iso;
    chip.dataset.label = fullLabel;
    chip.innerHTML = `<span class="date-chip__day">${WEEKDAYS[date.getDay()]}</span><span class="date-chip__date">${label}</span>`;

    chip.addEventListener("click", () => {
      datesEl.querySelectorAll(".date-chip").forEach((el) => el.setAttribute("aria-pressed", "false"));
      chip.setAttribute("aria-pressed", "true");
      selectedDate = { iso, label: fullLabel };
      updateSummary();
    });

    datesEl.appendChild(chip);
  });

  // Time slots: 08:00 - 18:00 in 30-minute steps (1h sessions, last start 18:00)
  for (let minutes = 8 * 60; minutes <= 18 * 60; minutes += 30) {
    const h = String(Math.floor(minutes / 60)).padStart(2, "0");
    const m = String(minutes % 60).padStart(2, "0");
    const time = `${h}:${m}`;

    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "time-chip";
    chip.setAttribute("role", "option");
    chip.setAttribute("aria-pressed", "false");
    chip.dataset.time = time;
    chip.textContent = time;

    chip.addEventListener("click", () => {
      timesEl.querySelectorAll(".time-chip").forEach((el) => el.setAttribute("aria-pressed", "false"));
      chip.setAttribute("aria-pressed", "true");
      selectedTime = time;
      updateSummary();
    });

    timesEl.appendChild(chip);
  }

  function updateSummary() {
    if (selectedDate && selectedTime) {
      summaryEl.innerHTML = `Gewünschter Termin: <strong>${selectedDate.label}, ${selectedTime}–${endTime(selectedTime)} Uhr</strong>`;
    } else if (selectedDate) {
      summaryEl.innerHTML = `Datum gewählt: <strong>${selectedDate.label}</strong> — bitte noch eine Uhrzeit wählen.`;
    } else {
      summaryEl.textContent = "Noch kein Termin ausgewählt.";
    }
  }

  function endTime(time) {
    const [h, m] = time.split(":").map(Number);
    const end = new Date(0, 0, 0, h + 1, m);
    return `${String(end.getHours()).padStart(2, "0")}:${String(end.getMinutes()).padStart(2, "0")}`;
  }

  bookingForm.addEventListener("submit", (event) => {
    event.preventDefault();

    if (!bookingForm.checkValidity()) {
      bookingForm.reportValidity();
      return;
    }

    if (!selectedDate || !selectedTime) {
      summaryEl.textContent = "Bitte wähle Datum und Uhrzeit für dein Training.";
      summaryEl.style.borderColor = "var(--spark)";
      return;
    }

    const data = new FormData(bookingForm);
    const lines = [
      `Name: ${data.get("name")}`,
      `Alter: ${data.get("age")}`,
      `E-Mail: ${data.get("email")}`,
      `Telefon: ${data.get("phone")}`,
      `Ziel: ${data.get("goal")}`,
      `Trainingserfahrung: ${data.get("experience") || "—"}`,
      "",
      `Wunschtermin: ${selectedDate.label}, ${selectedTime}–${endTime(selectedTime)} Uhr`,
    ];

    const subject = encodeURIComponent(`Terminanfrage – ${data.get("name")}`);
    const body = encodeURIComponent(lines.join("\n"));

    window.location.href = `mailto:mmpersonaltraining@gmail.com?subject=${subject}&body=${body}`;
  });
}
