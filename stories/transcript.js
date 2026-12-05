/* "Read the narration": a fold-out transcript under a film's controls, for visitors who are deaf,
   hard of hearing, or watching with the sound off. Each film calls
   addTranscript(["scene 1 narration", "scene 2 narration", ...]) after its controls exist. */
(function () {
  "use strict";
  window.addTranscript = function (lines) {
    lines = (lines || []).map(function (t) { return String(t || "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim(); })
      .filter(Boolean);
    if (!lines.length || document.querySelector(".transcript")) return;
    if (!document.getElementById("transcript-css")) {
      var st = document.createElement("style");
      st.id = "transcript-css";
      st.textContent =
        ".transcript{margin:12px 0 0;border:1px solid rgba(201,162,39,.35);border-radius:3px;background:rgba(0,0,0,.18);color:#e8e3d3;font:15px/1.6 'IBM Plex Sans',-apple-system,sans-serif}" +
        ".transcript summary{cursor:pointer;padding:10px 14px;font-weight:600;color:#e0bc4a;min-height:24px}" +
        ".transcript summary:focus-visible{outline:2px solid #f4ecd6;outline-offset:2px}" +
        ".transcript ol{margin:0;padding:0 18px 14px 40px}" +
        ".transcript li{margin:0 0 8px;max-width:70ch}" +
        "html.rec .transcript{display:none}";
      document.head.appendChild(st);
    }
    var d = document.createElement("details");
    d.className = "transcript";
    var s = document.createElement("summary");
    s.textContent = "Read the narration";
    d.appendChild(s);
    var ol = document.createElement("ol");
    lines.forEach(function (t) { var li = document.createElement("li"); li.textContent = t; ol.appendChild(li); });
    d.appendChild(ol);
    var after = document.getElementById("audnote") || document.querySelector(".ctrl");
    if (after) after.after(d); else document.body.appendChild(d);
  };
})();
