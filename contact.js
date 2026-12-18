/* =========================================================
   CONTACT FORM  (classic script — not a module, so it runs
   even when index.html is opened straight from disk)

   Send strategy (fast, with automatic recovery):
   1. Validate.
   2. Try FormSubmit's AJAX endpoint (8s limit) — gives a precise result.
   3. If that is blocked / fails for ANY reason (file://, CORS, ad-blocker,
      offline blip, server hiccup), automatically retry as a normal form
      POST into a hidden iframe. A plain form POST has no CORS rules, so it
      works from file://, localhost and any host, and the page never navigates.
   4. Only if both fail does the visitor see a pre-filled Gmail draft link.
========================================================= */
(function () {
  "use strict";

  var TO = "abhinnshri345@gmail.com";

  /* OPTIONAL but recommended: free Web3Forms access key (https://web3forms.com ->
     type your email -> the key is emailed instantly, no activation click needed).
     Paste it between the quotes. When set, it is tried FIRST; FormSubmit stays as backup. */
  var WEB3FORMS_KEY = "";
  var ENDPOINT = "https://formsubmit.co/ajax/" + TO;
  var AJAX_TIMEOUT = 8000;
  var FRAME_TIMEOUT = 12000;

  function init() {
    var form = document.getElementById("contactForm");
    if (!form) return;

    var btn = document.getElementById("contactSubmit");
    var label = btn.querySelector(".contact-form__submit-text");
    var status = document.getElementById("contactStatus");
    var fallback = document.getElementById("contactFallback");
    var sending = false;
    var why = [];                       // reasons each attempt failed (shown + logged)

    function val(id) {
      var el = form.querySelector("#" + id);
      return el ? String(el.value || "").trim() : "";
    }

    function gmailUrl() {
      var lines = [];
      if (val("cf-name")) lines.push("Name: " + val("cf-name"));
      if (val("cf-email")) lines.push("Email: " + val("cf-email"));
      if (val("cf-phone")) lines.push("Phone: " + val("cf-phone"));
      if (val("cf-message")) lines.push("", val("cf-message"));
      return (
        "https://mail.google.com/mail/?view=cm&fs=1&to=" + TO +
        "&su=" + encodeURIComponent(val("cf-subject") || "Portfolio Inquiry") +
        "&body=" + encodeURIComponent(lines.join("\n"))
      );
    }

    if (fallback) {
      fallback.addEventListener("click", function () { fallback.href = gmailUrl(); });
    }

    function setStatus(html, type) {
      status.innerHTML = html;
      status.classList.remove("is-success", "is-error", "is-info");
      if (type) status.classList.add(type);
    }

    function busy(on) {
      sending = on;
      btn.disabled = on;
      label.textContent = on ? "Sending…" : "Send Message";
    }

    function done(ok, htmlOrNothing) {
      busy(false);
      if (ok) {
        form.reset();
        setStatus("Thanks — your message is in. I'll get back to you soon.", "is-success");
      } else {
        setStatus(htmlOrNothing, "is-error");
      }
    }

    function failed() {
      if (window.console) console.error("[contact form] all send routes failed:", why);
      done(false,
        "Sorry, that didn't go through. Your message is still here — " +
        '<a href="' + gmailUrl() + '" target="_blank" rel="noopener">click to send it by email instead</a>.' +
        '<br><small style="opacity:.7">Details: ' + why.join(" · ").replace(/</g, "&lt;") +
        (location.protocol === "file:" ? " · page opened as a local file" : "") + "</small>");
    }

    /* ---- attempt 0 (optional): Web3Forms ---- */
    function sendViaWeb3() {
      return fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          access_key: WEB3FORMS_KEY,
          subject: (val("cf-subject") || "Portfolio Inquiry") + " — message from " + val("cf-name"),
          from_name: "Portfolio contact form",
          name: val("cf-name"),
          email: val("cf-email"),
          phone: val("cf-phone"),
          message: val("cf-message")
        })
      })
        .then(function (res) { return res.json().then(function (b) { return { ok: res.ok, b: b || {} }; }); })
        .then(function (r) {
          if (r.ok && r.b.success) return true;
          why.push("web3forms: " + (r.b.message || "rejected"));
          return false;
        })
        .catch(function (e) { why.push("web3forms: " + (e && e.message || "blocked")); return false; });
    }

    /* ---- attempt 2: plain form POST into a hidden iframe ---- */
    function sendViaFrame() {
      var name = "cfFrame" + Date.now();
      var frame = document.createElement("iframe");
      frame.name = name;
      frame.title = "form-target";
      frame.setAttribute("aria-hidden", "true");
      frame.tabIndex = -1;
      frame.style.cssText = "position:absolute;width:0;height:0;border:0;visibility:hidden";
      document.body.appendChild(frame);

      var settled = false;
      var prevTarget = form.getAttribute("target");
      var timer;

      function cleanup() {
        clearTimeout(timer);
        if (prevTarget === null) form.removeAttribute("target"); else form.setAttribute("target", prevTarget);
        setTimeout(function () { if (frame.parentNode) frame.parentNode.removeChild(frame); }, 500);
      }

      frame.addEventListener("load", function () {
        if (settled) return;
        settled = true;
        cleanup();
        done(true);              // server answered the POST
      });

      timer = setTimeout(function () {
        if (settled) return;
        settled = true;
        why.push("formsubmit-frame: no response in " + FRAME_TIMEOUT / 1000 + "s");
        cleanup();
        failed();
      }, FRAME_TIMEOUT);

      try {
        form.setAttribute("target", name);
        HTMLFormElement.prototype.submit.call(form);
      } catch (err) {
        if (!settled) { settled = true; why.push("formsubmit-frame: " + (err && err.message)); cleanup(); failed(); }
      }
    }

    /* ---- attempt 1: AJAX ---- */
    function sendViaAjax() {
      var ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
      var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, AJAX_TIMEOUT);

      fetch(ENDPOINT, {
        method: "POST",
        body: new FormData(form),
        headers: { Accept: "application/json" },
        signal: ctrl ? ctrl.signal : undefined
      })
        .then(function (res) {
          return res.json().catch(function () { return {}; }).then(function (body) {
            return { ok: res.ok, body: body || {} };
          });
        })
        .then(function (r) {
          clearTimeout(timer);
          var msg = typeof r.body.message === "string" ? r.body.message : "";
          var okFlag = r.body.success === true || r.body.success === "true";

          if (/activat/i.test(msg)) {
            busy(false);
            setStatus(
              "Almost there — FormSubmit needs a one-time activation. Open the email it sent to <strong>" +
              TO + "</strong> (check spam too), click <em>Activate Form</em>, then press Send again. " +
              'Or <a href="' + gmailUrl() + '" target="_blank" rel="noopener">send it by email now</a>.',
              "is-info"
            );
          } else if (r.ok && okFlag) {
            done(true);
          } else {
            why.push("formsubmit-ajax: HTTP " + (r.ok ? "ok" : "error") + (msg ? " (" + msg.slice(0, 60) + ")" : ""));
            sendViaFrame();      // server said no -> retry the other way
          }
        })
        .catch(function (e) {
          clearTimeout(timer);
          why.push("formsubmit-ajax: " + (e && e.name === "AbortError" ? "timed out" : (e && e.message) || "blocked"));
          sendViaFrame();        // blocked / offline / timeout -> retry the other way
        });
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (sending) return;

      var trap = form.querySelector('input[name="_honey"]');
      if (trap && trap.value) return;           // bot

      if (!form.checkValidity()) { form.reportValidity(); return; }

      busy(true);
      setStatus("", null);
      why = [];
      if (WEB3FORMS_KEY) {
        sendViaWeb3().then(function (ok) { if (ok) done(true); else sendViaAjax(); });
      } else {
        sendViaAjax();
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
