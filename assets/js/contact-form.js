/* Contact forms: local previews are editable; public submissions require explicit enablement. */
(function () {
  "use strict";

  var tabs = Array.prototype.slice.call(document.querySelectorAll(".contact-tabs [role=tab]"));
  function selectTab(tab, focus, updateHash) {
    tabs.forEach(function (item) {
      var selected = item === tab;
      item.setAttribute("aria-selected", String(selected));
      item.tabIndex = selected ? 0 : -1;
      document.getElementById(item.getAttribute("aria-controls")).hidden = !selected;
    });
    if (updateHash) history.replaceState(null, "", tab.id === "tab-callback" ? "#callback" : "#enquiry");
    if (focus) tab.focus();
  }
  tabs.forEach(function (tab, index) {
    tab.addEventListener("click", function () { selectTab(tab, false, true); });
    tab.addEventListener("keydown", function (event) {
      var next;
      if (event.key === "ArrowRight") next = (index + 1) % tabs.length;
      else if (event.key === "ArrowLeft") next = (index + tabs.length - 1) % tabs.length;
      else if (event.key === "Home") next = 0;
      else if (event.key === "End") next = tabs.length - 1;
      else return;
      event.preventDefault();
      selectTab(tabs[next], true, true);
    });
  });
  function followHash() {
    if (location.hash === "#callback") {
      selectTab(document.getElementById("tab-callback"), false);
      document.getElementById("enquiry").scrollIntoView();
    } else if (location.hash === "#enquiry") {
      selectTab(document.getElementById("tab-project"), false);
    }
  }
  window.addEventListener("hashchange", followHash);
  followHash();

  var localPreview = location.protocol === "file:" || location.hostname === "localhost" || location.hostname === "127.0.0.1" || location.hostname === "[::1]";
  var rules = {
    fullName: { test: function (v) { return (v.match(/\p{L}/gu) || []).length >= 2; }, msg: "Please enter your full name." },
    company: { msg: "Please enter your company name." },
    organisationOther: { msg: "Please specify your organisation type." },
    email: { test: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v); }, msg: "Please enter a valid email address." },
    phone: { test: function (v) { return /^[+()\d\s-]{10,20}$/.test(v) && v.replace(/\D/g, "").length >= 10; }, msg: "Please enter a valid telephone number, including the area code." },
    projectLocation: { msg: "Please enter the project location." },
    capacity: { test: function (v) { return /^\d+(?:\.\d+)?$/.test(v) && Number.isFinite(Number(v)) && Number(v) > 0; }, msg: "Please enter a positive capacity in MW/MWp." },
    description: { test: function (v) { return v.length >= 20; }, msg: "Please describe your enquiry in at least 20 characters." },
    startDate: { test: function (v, form) {
      var today = new Date();
      var localDate = [today.getFullYear(), String(today.getMonth() + 1).padStart(2, "0"), String(today.getDate()).padStart(2, "0")].join("-");
      return !isNaN(Date.parse(v)) && (v >= localDate || form.elements.projectStage.value === "Construction underway");
    }, msg: "Enter a valid future start date, unless construction is underway." },
    bestTime: { msg: "Please choose a preferred callback time." }
  };

  document.querySelectorAll("form[data-enquiry-form]").forEach(function (form) {
    var category = form.elements.enquiryCategory;
    function updateEnquiryCategory() {
      if (!category) return;
      var isProject = category.value === "project";
      form.elements.projectLocation.required = isProject;
      form.querySelectorAll("[data-location-required], [data-services-required]").forEach(function (label) {
        label.textContent = isProject ? "*" : "(optional)";
        label.classList.toggle("req", isProject);
      });
    }
    function updateContactMethod() {
      if (!form.elements.contactMethod) return;
      var required = form.elements.contactMethod.value === "Telephone";
      form.elements.phone.required = required;
      var label = form.querySelector("[data-phone-required]");
      label.textContent = required ? "*" : "(optional)";
      label.classList.toggle("req", required);
    }
    if (category) {
      var params = new URLSearchParams(location.search);
      var requestedCategory = params.get("category");
      if (Array.prototype.some.call(category.options, function (option) { return option.value === requestedCategory; })) category.value = requestedCategory;
      var requestedService = params.get("service");
      form.querySelectorAll('input[name="services"][data-service]').forEach(function (input) {
        if (input.dataset.service === requestedService) input.checked = true;
      });
      updateEnquiryCategory();
      updateContactMethod();
    }
    var endpoint = form.getAttribute("data-endpoint").trim();
    var validEndpoint = false;
    try {
      var url = new URL(endpoint);
      validEndpoint = url.protocol === "https:" && !url.username && !url.password;
    } catch (error) {
      if (endpoint) console.error("Invalid enquiry endpoint:", error);
    }
    if (endpoint && !validEndpoint) console.error("The enquiry endpoint must be an HTTPS URL without embedded credentials.");
    var live = validEndpoint && form.getAttribute("data-enabled") === "true";
    if (!live && !localPreview) return;
    form.querySelector(".contact-form-fields").disabled = false;
    document.querySelector("[data-availability]").hidden = true;

    var result = form.querySelector(".form-result");
    var submit = form.querySelector("[type=submit]");
    var services = form.querySelector("[data-services-field]");
    var privacy = form.querySelector('input[name="privacy"]');
    var names = Object.keys(rules).filter(function (name) { return form.elements[name]; });
    var steps = Array.prototype.slice.call(form.querySelectorAll("[data-step]"));
    var progress = form.querySelectorAll(".contact-progress li");
    var currentStep = 0;
    var sending = false;

    function setError(el, wrap, message) {
      wrap.classList.toggle("has-error", !!message);
      var text = wrap.querySelector(".error-text");
      if (text) text.textContent = message || "";
      if (el) {
        if (message) el.setAttribute("aria-invalid", "true");
        else el.removeAttribute("aria-invalid");
      }
    }
    function validateField(name) {
      var el = form.elements[name];
      if (el.disabled) return true;
      var value = el.value.trim();
      var rule = rules[name];
      var ok = !el.validity.badInput && (!el.required || value.length > 0) && (!value || !rule.test || rule.test(value, form));
      setError(el, el.closest(".field"), ok ? "" : rule.msg);
      return ok;
    }
    function validateServices() {
      if (!services) return true;
      var ok = category.value !== "project" || !!services.querySelector("input:checked");
      setError(null, services, ok ? "" : "Please select at least one service.");
      var fieldset = services.querySelector("fieldset");
      if (ok) fieldset.removeAttribute("aria-invalid");
      else fieldset.setAttribute("aria-invalid", "true");
      return ok;
    }
    function validatePrivacy() {
      setError(privacy, privacy.closest(".field"), privacy.checked ? "" : "Please confirm you have read the Privacy Policy.");
      return privacy.checked;
    }
    function validatePart(part) {
      var valid = names.filter(function (name) { return part.contains(form.elements[name]); }).map(validateField).every(Boolean);
      if (services && part.contains(services)) valid = validateServices() && valid;
      if (part.contains(privacy)) valid = validatePrivacy() && valid;
      return valid;
    }
    function focusFirstError(part) {
      var first = part.querySelector('[aria-invalid="true"]:not(fieldset), .has-error input');
      if (first) {
        var details = first.closest("details");
        if (details) details.open = true;
        first.focus();
      }
    }
    function showResult(type, message) {
      result.className = "form-result form-result--" + type + " is-visible";
      result.querySelector(".form-result-text").textContent = message;
      result.setAttribute("tabindex", "-1");
      result.focus();
    }
    function updateOther() {
      var select = form.elements.organisationType;
      if (!select) return;
      var other = form.elements.organisationOther;
      var visible = select.value === "Other";
      document.getElementById("organisation-other-field").hidden = !visible;
      other.disabled = !visible;
      other.required = visible;
      if (!visible) setError(other, other.closest(".field"), "");
    }
    function fillReview(target, entries) {
      target.replaceChildren();
      entries.forEach(function (entry) {
        var value = entry[1];
        if (!value) return;
        var dt = document.createElement("dt");
        var dd = document.createElement("dd");
        dt.textContent = entry[0];
        dd.textContent = value;
        target.append(dt, dd);
      });
    }
    function updateReview() {
      var e = form.elements;
      fillReview(form.querySelector("[data-review-details]"), [
        ["Enquiry category", e.enquiryCategory.options[e.enquiryCategory.selectedIndex].textContent],
        ["Full name", e.fullName.value], ["Company", e.company.value], ["Email", e.email.value], ["Telephone", e.phone.value],
        ["Job title", e.jobTitle.value], ["Organisation type", e.organisationType.value === "Other" ? e.organisationOther.value : e.organisationType.value],
        ["Preferred contact", e.contactMethod.value]
      ]);
      var selected = Array.prototype.map.call(form.querySelectorAll('input[name="services"]:checked'), function (item) { return item.value; }).join(", ");
      fillReview(form.querySelector("[data-review-project]"), [
        ["Location", e.projectLocation.value], ["Capacity (MW/MWp)", e.capacity.value], ["Services", selected],
        ["Project name", e.projectName.value], ["Reference", e.projectReference.value], ["Start date", e.startDate.value], ["Stage", e.projectStage.value]
      ]);
    }
    function showStep(index, focus) {
      currentStep = index;
      steps.forEach(function (step, i) {
        step.hidden = i !== index;
        if (i === index) progress[i].setAttribute("aria-current", "step");
        else progress[i].removeAttribute("aria-current");
      });
      if (index === 2) updateReview();
      if (focus) steps[index].querySelector("h3").focus();
    }
    names.forEach(function (name) {
      var el = form.elements[name];
      el.addEventListener("blur", function () { if (el.value.trim() || el.closest(".field").classList.contains("has-error")) validateField(name); });
      el.addEventListener("input", function () { if (el.closest(".field").classList.contains("has-error")) validateField(name); });
      el.addEventListener("change", function () { if (el.closest(".field").classList.contains("has-error")) validateField(name); });
    });
    if (form.elements.organisationType) {
      form.elements.organisationType.addEventListener("change", updateOther);
      updateOther();
    }
    if (category) category.addEventListener("change", function () {
      updateEnquiryCategory();
      if (form.elements.projectLocation.closest(".field").classList.contains("has-error")) validateField("projectLocation");
      if (services.classList.contains("has-error")) validateServices();
    });
    if (form.elements.contactMethod) form.elements.contactMethod.addEventListener("change", function () {
      updateContactMethod();
      if (form.elements.phone.closest(".field").classList.contains("has-error")) validateField("phone");
    });
    if (services) services.addEventListener("change", function () { if (services.classList.contains("has-error")) validateServices(); });
    privacy.addEventListener("change", function () { if (privacy.closest(".field").classList.contains("has-error")) validatePrivacy(); });
    form.querySelectorAll("[data-next]").forEach(function (button) {
      button.addEventListener("click", function () {
        if (validatePart(steps[currentStep])) showStep(currentStep + 1, true);
        else focusFirstError(steps[currentStep]);
      });
    });
    form.querySelectorAll("[data-back]").forEach(function (button) {
      button.addEventListener("click", function () { showStep(currentStep - 1, true); });
    });
    form.querySelectorAll("[data-edit]").forEach(function (button) {
      button.addEventListener("click", function () { showStep(Number(button.getAttribute("data-edit")), true); });
    });
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (sending) return;
      var parts = steps.length ? steps : [form];
      var invalid = parts.findIndex(function (part) { return !validatePart(part); });
      if (invalid !== -1) {
        if (steps.length) showStep(invalid, false);
        focusFirstError(parts[invalid]);
        return;
      }
      if (!live) {
        showResult("error", "This is a local preview. The enquiry has not been sent because submission is not enabled.");
        return;
      }
      if (form.elements.website.value) {
        showResult("error", "Your request could not be sent. Please call " + form.getAttribute("data-phone") + ".");
        return;
      }
      sending = true;
      submit.disabled = true;
      submit.setAttribute("aria-busy", "true");
      fetch(endpoint, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } })
        .then(function (response) {
          if (!response.ok) throw new Error("HTTP " + response.status);
          return response.json();
        })
        .then(function (data) {
          if (!data || (data.success !== true && data.ok !== true)) throw new Error("Submission was not confirmed by the endpoint.");
          form.reset();
          updateOther();
          updateEnquiryCategory();
          updateContactMethod();
          if (steps.length) showStep(0, false);
          showResult("success", form.getAttribute("data-success"));
        })
        .catch(function (error) {
          console.error("Enquiry submission failed:", error);
          showResult("error", "Your request could not be sent. Please try again or call " + form.getAttribute("data-phone") + ". Your details remain in the form.");
        })
        .finally(function () {
          sending = false;
          submit.disabled = false;
          submit.removeAttribute("aria-busy");
        });
    });
  });
})();
