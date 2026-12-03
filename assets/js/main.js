
/* ==========================================
   MS ENTERPRISES - MAIN WEBSITE JAVASCRIPT
========================================== */

// ==========================================
// MOBILE NAVIGATION
// ==========================================

const menuButton = document.getElementById("mobileMenu");
const mainNav = document.getElementById("mainNav");

if (menuButton && mainNav) {

  menuButton.addEventListener("click", () => {

    const opened = mainNav.classList.toggle("open");

    menuButton.setAttribute(
      "aria-expanded",
      String(opened)
    );

  });

  mainNav.querySelectorAll("a").forEach(link => {

    link.addEventListener("click", () => {

      mainNav.classList.remove("open");

      menuButton.setAttribute(
        "aria-expanded",
        "false"
      );

    });

  });

}


// ==========================================
// PERSISTENT DARK / LIGHT MODE
// ==========================================

const themeButton = document.getElementById("themeButton");
const THEME_STORAGE_KEY = "ms-enterprises-theme-mode";

function updateThemeButton() {

  if (!themeButton) return;

  const darkMode = document.body.classList.contains("dark");

  themeButton.textContent = darkMode ? "☀" : "☾";

  themeButton.setAttribute(
    "aria-label",
    darkMode ? "Switch to light mode" : "Switch to dark mode"
  );

  themeButton.setAttribute(
    "aria-pressed",
    String(darkMode)
  );

  themeButton.title =
    darkMode ? "Switch to Light Mode" : "Switch to Night Mode";

}


// Restore previously selected theme

try {

  const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);

  if (savedTheme === "dark") {

    document.body.classList.add("dark");

  } else {

    document.body.classList.remove("dark");

  }

} catch (error) {

  console.warn("Theme preference could not be restored.");

}

updateThemeButton();


// Toggle theme and save preference

if (themeButton) {

  themeButton.addEventListener("click", () => {

    const darkMode =
      document.body.classList.toggle("dark");

    try {

      localStorage.setItem(
        THEME_STORAGE_KEY,
        darkMode ? "dark" : "light"
      );

    } catch (error) {

      console.warn("Theme preference could not be saved.");

    }

    updateThemeButton();

  });

}


// ==========================================
// BACK TO TOP
// ==========================================

const backToTop = document.getElementById("backToTop");

if (backToTop) {

  backToTop.addEventListener("click", () => {

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });

  });

}


// ==========================================
// EMAIL ENQUIRY FORM
// ==========================================

const emailForm = document.getElementById("emailForm");

if (emailForm) {

  emailForm.addEventListener("submit", event => {

    event.preventDefault();

    const email = document
      .getElementById("emailInput")
      .value.trim();

    const formNote = document.getElementById("formNote");

    if (!email) return;

    if (formNote) {

      formNote.textContent =
        "Opening your email app to contact MS Enterprises...";

    }

    const subject = encodeURIComponent("Website enquiry");

    const body = encodeURIComponent(
      "Please contact me at: " + email
    );

    window.location.href =
      "mailto:MSEnterprises4010@gmail.com?subject=" +
      subject +
      "&body=" +
      body;

  });

}


/* ==========================================
   MS ENTERPRISES - DYNAMIC TESTIMONIAL SLIDER
   Supabase Admin Managed Reviews
========================================== */

window.addEventListener("load", function initMsTestimonialSlider() {

  const section = document.querySelector(
    ".ms-testimonials-section"
  );

  const card = document.getElementById("msTestimonialCard");
  const reviewText = document.getElementById("msTestimonialText");
  const customerName = document.getElementById("msTestimonialName");

  const previousButton = document.getElementById("msTestimonialPrev");
  const nextButton = document.getElementById("msTestimonialNext");

  if (
    !section ||
    !card ||
    !reviewText ||
    !customerName ||
    !previousButton ||
    !nextButton
  ) return;

  let testimonials = [];
  let currentIndex = 0;
  let isTransitioning = false;
  let autoSlideTimer = null;
  let isPointerPaused = false;
  let isFocusPaused = false;

  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  // Load published testimonials from existing Supabase table
  async function loadPublicTestimonials() {

    try {

      const { data, error } = await storeClient
        .from("testimonials")
        .select(`
          id,
          customer_name,
          review,
          rating,
          sort_order,
          created_at
        `)
        .eq("is_published", true)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false });

      if (error) throw error;

      testimonials = data || [];

      if (testimonials.length === 0) {
        reviewText.textContent =
          "Our customer testimonials will appear here soon.";

        customerName.textContent = "MS Enterprises";

        previousButton.disabled = true;
        nextButton.disabled = true;
        return;
      }

      renderTestimonial(0);

      previousButton.disabled = testimonials.length < 2;
      nextButton.disabled = testimonials.length < 2;

      startAutoSlide();

    } catch (error) {

      console.error("Public Testimonials Error:", error);

      reviewText.textContent =
        "Unable to load testimonials. Please refresh the page.";

      customerName.textContent = "MS Enterprises";
    }
  }

  // Safely display review content
  function renderTestimonial(index) {

    const item = testimonials[index];

    if (!item) return;

    reviewText.textContent = item.review;
    customerName.textContent = item.customer_name;

    card.dataset.slide = String(index + 1);
  }

  function stopAutoSlide() {

    if (autoSlideTimer !== null) {
      window.clearInterval(autoSlideTimer);
      autoSlideTimer = null;
    }
  }

  function startAutoSlide() {

    stopAutoSlide();

    if (
      prefersReducedMotion ||
      isPointerPaused ||
      isFocusPaused ||
      document.hidden ||
      testimonials.length < 2
    ) return;

    autoSlideTimer = window.setInterval(() => {
      changeTestimonial(1);
    }, 5000);
  }

  // Previous / Next with transition lock
  function changeTestimonial(direction) {

    if (isTransitioning || testimonials.length < 2) return;

    isTransitioning = true;
    stopAutoSlide();

    previousButton.disabled = true;
    nextButton.disabled = true;

    currentIndex =
      (currentIndex + direction + testimonials.length) %
      testimonials.length;

    card.classList.add("is-changing");

    window.setTimeout(() => {

      renderTestimonial(currentIndex);

      window.requestAnimationFrame(() => {
        card.classList.remove("is-changing");
      });

      window.setTimeout(() => {

        isTransitioning = false;

        previousButton.disabled = false;
        nextButton.disabled = false;

        startAutoSlide();

      }, 330);

    }, 160);
  }

  previousButton.addEventListener("click", () => {
    changeTestimonial(-1);
  });

  nextButton.addEventListener("click", () => {
    changeTestimonial(1);
  });

  // Pause while pointer is over the testimonial section
  section.addEventListener("mouseenter", () => {
    isPointerPaused = true;
    stopAutoSlide();
  });

  section.addEventListener("mouseleave", () => {
    isPointerPaused = false;
    startAutoSlide();
  });

  // Pause while keyboard focus is inside the section
  section.addEventListener("focusin", () => {
    isFocusPaused = true;
    stopAutoSlide();
  });

  section.addEventListener("focusout", event => {

    if (!section.contains(event.relatedTarget)) {
      isFocusPaused = false;
      startAutoSlide();
    }
  });

  // Pause when browser tab is hidden
  document.addEventListener("visibilitychange", () => {

    if (document.hidden) {
      stopAutoSlide();
    } else {
      startAutoSlide();
    }
  });

  // Entrance animation
  if ("IntersectionObserver" in window) {

    const observer = new IntersectionObserver(entries => {

      entries.forEach(entry => {

        if (entry.isIntersecting) {
          section.classList.add("is-visible");
          observer.unobserve(section);
        }

      });

    }, { threshold: 0.15 });

    observer.observe(section);

  } else {

    section.classList.add("is-visible");

  }

  // Start loading after store.js has initialized storeClient
  loadPublicTestimonials();

});
