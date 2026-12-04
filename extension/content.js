(() => {
  if (window.__applyosInjected) return;
  window.__applyosInjected = true;

  let lastFocusedField = null;
  document.addEventListener(
    "focusin",
    (e) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        lastFocusedField = e.target;
      }
    },
    true
  );

  function setNativeValue(element, value) {
    if (value === undefined || value === null || value === "") return false;
    const tag = element.tagName.toLowerCase();

    if (tag === "select") {
      const targetLower = String(value).toLowerCase();
      const option = Array.from(element.options).find(
        (opt) =>
          opt.value.toLowerCase() === targetLower ||
          opt.text.toLowerCase() === targetLower ||
          opt.text.toLowerCase().includes(targetLower)
      );
      if (!option) return false;
      element.value = option.value;
    } else {
      const prototype =
        tag === "textarea"
          ? window.HTMLTextAreaElement.prototype
          : window.HTMLInputElement.prototype;
      const descriptor = Object.getOwnPropertyDescriptor(prototype, "value");
      if (descriptor && descriptor.set) {
        descriptor.set.call(element, String(value));
      } else {
        element.value = String(value);
      }
    }

    element.dispatchEvent(new Event("input", { bubbles: true }));
    element.dispatchEvent(new Event("change", { bubbles: true }));
    element.dispatchEvent(new Event("blur", { bubbles: true }));

    // Subtle blue visual confirmation highlight
    const prevOutline = element.style.outline;
    element.style.outline = "2px solid #2563eb";
    setTimeout(() => {
      element.style.outline = prevOutline;
    }, 1800);
    return true;
  }

  function getFieldDescriptor(el) {
    const parts = [
      el.name,
      el.id,
      el.placeholder,
      el.getAttribute("aria-label"),
      el.getAttribute("autocomplete"),
    ];

    if (el.id) {
      const label = document.querySelector(`label[for="${CSS.escape(el.id)}"]`);
      if (label) parts.push(label.textContent);
    }

    const parentLabel = el.closest("label");
    if (parentLabel) parts.push(parentLabel.textContent);

    const container = el.closest("div, li, fieldset, td");
    if (container) {
      const lbl = container.querySelector("label, .label, [class*='label']");
      if (lbl) parts.push(lbl.textContent);
    }

    return parts.filter(Boolean).join(" ").toLowerCase();
  }

  function resolveValueForField(descriptor, payload) {
    const f = payload.fields || {};
    const qaList = payload.custom_qa || [];

    // 1. Direct field rules
    const rules = [
      [/first[\s_-]*name|given[\s_-]*name|fname/, f.first_name],
      [/last[\s_-]*name|family[\s_-]*name|surname|lname/, f.last_name],
      [/full[\s_-]*name|your[\s_-]*name|^name$/, f.full_name],
      [/e-?mail/, f.email],
      [/phone|mobile|tel/, f.phone],
      [/linkedin/, f.linkedin_url],
      [/github/, f.github_url],
      [/portfolio|website|personal[\s_-]*url|blog/, f.portfolio_url],
      [/city/, f.city || f.location],
      [/state|province|region/, f.state],
      [/country/, f.country],
      [/zip|postal/, f.postal_code],
      [/location|address/, f.location],
      [/current[\s_-]*company|employer|organization/, f.current_company],
      [/current[\s_-]*title|job[\s_-]*title|headline/, f.current_title],
      [/school|university|college|institution/, f.school],
      [/degree/, f.degree],
      [/salary|compensation|expected[\s_-]*pay/, f.desired_salary],
      [/notice|start[\s_-]*date|availability/, f.notice_period],
      [/years?[\s_-]*(of)?[\s_-]*experience/, f.years_of_experience],
      [/sponsor|visa/, f.requires_sponsorship],
      [/relocat/, f.willing_to_relocate],
      [/authoriz|eligible|legally/, f.work_authorization],
      [/summary|about[\s_-]*yourself|bio/, f.summary],
    ];

    for (const [pattern, val] of rules) {
      if (pattern.test(descriptor) && val) {
        return val;
      }
    }

    // 2. Match saved Custom Q&A keywords
    for (const qa of qaList) {
      const keywords = (qa.keywords || []).map((k) => String(k).toLowerCase());
      if (keywords.some((kw) => kw && descriptor.includes(kw))) {
        return qa.answer;
      }
    }

    return null;
  }

  function autoFillPage(payload) {
    const elements = document.querySelectorAll(
      'input:not([type="hidden"]):not([type="submit"]):not([type="button"]):not([type="file"]):not([type="checkbox"]):not([type="radio"]), textarea, select'
    );

    let filledCount = 0;
    const filledFields = [];

    elements.forEach((el) => {
      const style = window.getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden" || el.disabled || el.readOnly) {
        return;
      }

      const descriptor = getFieldDescriptor(el);
      if (!descriptor) return;

      const value = resolveValueForField(descriptor, payload);
      if (value && setNativeValue(el, value)) {
        filledCount += 1;
        filledFields.push(el.name || el.id || el.placeholder || "field");
      }
    });

    return { filledCount, filledFields };
  }

  function extractPageJobInfo() {
    const title = document.title || "";
    const url = window.location.href;
    const h1 = document.querySelector("h1")?.textContent?.trim() || "";
    const selection = window.getSelection()?.toString()?.trim() || "";
    const bodyText =
      selection ||
      document.querySelector("main, article, [class*='description'], [id*='description']")
        ?.innerText ||
      document.body.innerText ||
      "";

    return {
      title,
      h1,
      url,
      snippet: bodyText.slice(0, 3500),
      focusedQuestion: lastFocusedField ? getFieldDescriptor(lastFocusedField) : "",
    };
  }

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message.type === "APPLYOS_AUTOFILL") {
      const result = autoFillPage(message.payload || {});
      sendResponse(result);
      return true;
    }

    if (message.type === "APPLYOS_GET_PAGE_INFO") {
      sendResponse(extractPageJobInfo());
      return true;
    }

    if (message.type === "APPLYOS_FILL_FOCUSED") {
      if (lastFocusedField && setNativeValue(lastFocusedField, message.value)) {
        sendResponse({ ok: true });
      } else {
        sendResponse({ ok: false });
      }
      return true;
    }

    return false;
  });
})();
