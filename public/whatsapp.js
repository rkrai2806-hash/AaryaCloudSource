(function () {
  var containers = "[data-whatsapp-container]";
  var url;
  var floating;
  var scheduled = false;

  function makeLink(className) {
    var link = document.createElement("a");
    var icon = document.createElement("img");
    link.className = className;
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    icon.src = "/whatsapp.svg";
    icon.alt = "";
    icon.width = 24;
    icon.height = 24;
    link.appendChild(icon);
    link.appendChild(document.createTextNode("Chat on WhatsApp"));
    return link;
  }

  function updatePosition() {
    scheduled = false;
    if (!floating) return;
    floating.style.setProperty("--whatsapp-offset", "0px");
    var rect = floating.getBoundingClientRect();
    var controls = document.querySelectorAll("a, button, input, select, textarea, summary");
    var areas = Array.prototype.reduce.call(controls, function (result, control) {
      if (control === floating || floating.contains(control) || !control.getClientRects().length) return result;
      var style = window.getComputedStyle(control);
      if (style.visibility === "hidden") return result;
      var other = control.getBoundingClientRect();
      if (rect.left < other.right && rect.right > other.left) result.push(other);
      return result;
    }, []);
    var top = rect.top;
    var previous;
    do {
      previous = top;
      areas.forEach(function (other) {
        if (top < other.bottom && top + rect.height > other.top) {
          top = Math.min(top, other.top - rect.height - 8);
        }
      });
    } while (top < previous);
    var assistantOpen = document.querySelector(".panel.open, [data-whatsapp-assistant-open]");
    var obscured = top < 16 || Boolean(assistantOpen);
    floating.style.setProperty("--whatsapp-offset", Math.max(0, rect.top - top) + "px");
    floating.classList.toggle("whatsapp-obscured", obscured);
    if (obscured) floating.setAttribute("tabindex", "-1");
    else floating.removeAttribute("tabindex");
  }

  function schedulePosition() {
    if (!scheduled) {
      scheduled = true;
      requestAnimationFrame(updatePosition);
    }
  }

  function populate() {
    document.querySelectorAll(containers).forEach(function (container) {
      if (!container.querySelector(".whatsapp-link")) {
        container.appendChild(makeLink("whatsapp-link"));
      }
    });
    schedulePosition();
  }

  fetch("/whatsapp-config", { cache: "no-store" })
    .then(function (response) {
      if (!response.ok) throw new Error("WhatsApp configuration request failed");
      return response.json();
    })
    .then(function (config) {
      if (config.url === null) return;
      if (typeof config.url !== "string" || !/^https:\/\/wa\.me\/[1-9]\d{7,14}\?text=/.test(config.url)) {
        throw new Error("Invalid WhatsApp configuration");
      }
      url = config.url;
      floating = makeLink("whatsapp-float");
      floating.classList.add("whatsapp-obscured");
      floating.setAttribute("tabindex", "-1");
      floating.setAttribute("aria-label", "Chat on WhatsApp (opens in a new tab)");
      document.body.appendChild(floating);
      populate();
      new MutationObserver(populate).observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["class", "hidden", "aria-expanded"]
      });
      window.addEventListener("scroll", schedulePosition, { passive: true });
      window.addEventListener("resize", schedulePosition);
    })
    .catch(function (error) {
      console.error("WhatsApp contact is unavailable.", error);
    });
})();
