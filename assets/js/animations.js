
/* ==========================================
   MS ENTERPRISES - SCROLL ANIMATION ENGINE
========================================== */

(() => {

  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  if (reducedMotion) return;

  const revealSelector = [
    ".trust-strip",
    ".section-heading",
    ".product-card",
    ".mission-center",
    ".commitment-copy",
    ".quote-card",
    ".cta-copy",
    ".wire-art",
    ".footer-columns > div",
    ".digital-store-section .section-heading",
    ".digital-product-card"
  ].join(",");

  if (!("IntersectionObserver" in window)) {
    return;
  }

  const observer = new IntersectionObserver(
    entries => {

      entries.forEach(entry => {

        if (entry.isIntersecting) {

          entry.target.classList.add("is-visible");

          observer.unobserve(entry.target);

        }

      });

    },
    {
      threshold: 0.12,
      rootMargin: "0px 0px -40px 0px"
    }
  );


  function prepareElement(element) {

    if (element.classList.contains("ms-reveal")) {
      return;
    }

    element.classList.add("ms-reveal");

    observer.observe(element);

  }


  function scanElements(root) {

    if (root.nodeType !== 1) return;

    if (root.matches(revealSelector)) {
      prepareElement(root);
    }

    root.querySelectorAll(revealSelector).forEach(
      prepareElement
    );

  }


  // Prepare existing page sections
  scanElements(document.documentElement);

  // Enable reveal effects only after elements are prepared
  document.documentElement.classList.add(
    "ms-motion-ready"
  );


  // Also detect Digital Store cards loaded later from Supabase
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
