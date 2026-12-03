/* ==========================================
   MS ENTERPRISES - ADVANCED SCROLL ENGINE
   Lightweight, one-time viewport reveals
========================================== */

(() => {
  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  if (reducedMotion || !("IntersectionObserver" in window)) {
    return;
  }

  const revealSelector = [
    ".trusted-clients-strip",
    ".section-heading",
    ".product-card",
    ".mission-center .eyebrow",
    ".mission-center h2",
    ".mission-center p",
    ".team-section-heading",
    ".team-member-card",
    ".ms-testimonials-heading",
    ".ms-testimonials-intro",
    ".ms-testimonial-card-wrap",
    ".cta-copy",
    ".wire-art",
    ".footer-columns > div",
    ".digital-product-card"
  ].join(",");

  const observer = new IntersectionObserver(
    entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;

        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    },
    {
      threshold: 0.12,
      rootMargin: "0px 0px -45px 0px"
    }
  );

  function setRevealDelay(element) {
    if (
      element.matches(
        ".mission-center h2, .mission-center p"
      )
    ) {
      const delay = element.matches(".mission-center h2")
        ? 120
        : 240;

      element.style.setProperty(
        "--ms-reveal-delay",
        delay + "ms"
      );
      return;
    }

    if (
      element.matches(
        ".product-card, .team-member-card, .digital-product-card"
      )
    ) {
      const siblings = Array.from(
        element.parentElement.children
      ).filter(item =>
        item.matches(
          ".product-card, .team-member-card, .digital-product-card"
        )
      );

      const index = Math.max(0, siblings.indexOf(element));

      element.style.setProperty(
        "--ms-reveal-delay",
        Math.min(index, 5) * 100 + "ms"
      );
    }
  }

  function prepareElement(element) {
    if (
      element.classList.contains("ms-reveal") ||
      element.classList.contains("is-visible")
    ) {
      return;
    }

    setRevealDelay(element);
    element.classList.add("ms-reveal");
    observer.observe(element);
  }

  function scanElements(root) {
    if (!root || root.nodeType !== 1) return;

    if (root.matches(revealSelector)) {
      prepareElement(root);
    }

    root.querySelectorAll(revealSelector).forEach(
      prepareElement
    );
  }

  // Prepare existing elements before enabling reveal styling.
  scanElements(document.documentElement);

  document.documentElement.classList.add(
    "ms-motion-ready"
  );

  // Watch for Team and Digital Store cards inserted from Supabase.
  const dynamicObserver = new MutationObserver(records => {
    records.forEach(record => {
      record.addedNodes.forEach(node => {
        if (node.nodeType === 1) {
          scanElements(node);
        }
      });
    });
  });

  if (document.body) {
    dynamicObserver.observe(document.body, {
      childList: true,
      subtree: true
    });
  }
})();
