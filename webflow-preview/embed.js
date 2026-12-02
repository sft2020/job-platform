(function () {
  "use strict";

  // Stable loader - this file itself should basically never change again.
  // The actual page logic lives in embed-core.js and is fetched here
  // straight from raw.githubusercontent.com (short, reliable CDN cache)
  // instead of being loaded as a <script src>, so that pushing a change to
  // embed-core.js takes effect on the next page load with no dependency on
  // a branch-reference CDN cache catching up (see README for why).
  const CORE_URL =
    "https://raw.githubusercontent.com/sft2020/job-platform/main/webflow-preview/embed-core.js";

  fetch(CORE_URL + "?t=" + Date.now(), { cache: "no-store" })
    .then((res) => res.text())
    .then((code) => {
      (0, eval)(code);
    })
    .catch((err) => {
      console.error("sft-jobs: failed to load embed-core.js", err);
      const root = document.getElementById("sft-jobs-root");
      if (root) root.innerHTML = '<div style="padding:2rem;text-align:center;color:#666;">Stellen konnten gerade nicht geladen werden.</div>';
    });
})();
