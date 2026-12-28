window.dataLayer = window.dataLayer || [];

const form = document.querySelector("#lead-form");
const submitButton = document.querySelector("#submit-btn");
const statusBox = document.querySelector("#form-status");
let formStarted = false;
let leadSuccessTracked = false;

const fields = [
  {
    input: document.querySelector("#imie"),
    error: document.querySelector("#imie-error"),
    requiredMessage: "Wpisz imię dziecka lub rodzica.",
  },
  {
    input: document.querySelector("#kontakt-pole"),
    error: document.querySelector("#kontakt-error"),
    requiredMessage: "Wpisz numer telefonu lub adres e-mail.",
    invalidMessage: "Wpisz poprawny adres e-mail lub numer telefonu.",
    isValid: isValidContact,
  },
  {
    input: document.querySelector("#klasa-cel"),
    error: document.querySelector("#klasa-cel-error"),
    requiredMessage: "Wpisz klasę lub cel nauki.",
  },
];

if (!form || !submitButton || !statusBox || fields.some(({ input, error }) => !input || !error)) {
  throw new Error("Formularz demonstracyjny ma niekompletne elementy.");
}

document.addEventListener("click", (event) => {
  if (!event.isTrusted || !(event.target instanceof Element)) {
    return;
  }

  const cta = event.target.closest("[data-cta-location]");
  const location = cta?.getAttribute("data-cta-location");

  if (location) {
    window.dataLayer.push({
      event: "cta_click",
      cta_location: location,
    });
  }
});

function trackFormStart() {
  if (formStarted) {
    return;
  }

  formStarted = true;
  window.dataLayer.push({
    event: "form_start",
    form_id: form.id,
  });
}

function isValidContact(value) {
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const phonePattern = /^\+?[\d\s().-]+$/;
  const digitCount = value.replace(/\D/g, "").length;

  return emailPattern.test(value) || (phonePattern.test(value) && digitCount >= 7 && digitCount <= 15);
}

function validateField(field) {
  const value = field.input.value.trim();
  let message = "";

  if (!value) {
    message = field.requiredMessage;
  } else if (field.isValid && !field.isValid(value)) {
    message = field.invalidMessage;
  }

  field.input.setAttribute("aria-invalid", String(Boolean(message)));
  field.error.textContent = message;

  return !message;
}

function runDemonstration() {
  if (submitButton.disabled) {
    return;
  }

  statusBox.className = "status-box";
  statusBox.textContent = "";

  const isValid = fields.map(validateField).every(Boolean);

  if (!isValid) {
    statusBox.textContent = "Popraw zaznaczone pola i spróbuj ponownie.";
    statusBox.classList.add("error");
    return;
  }

  statusBox.textContent = "Demonstracja zakończona — dane nie zostały wysłane";
  statusBox.classList.add("success");
  submitButton.disabled = true;

  if (!leadSuccessTracked) {
    leadSuccessTracked = true;
    window.dataLayer.push({
      event: "lead_success",
      form_id: form.id,
    });
  }
}

submitButton.addEventListener("click", runDemonstration);

form.addEventListener("submit", (event) => {
  event.preventDefault();
  runDemonstration();
});

form.addEventListener("input", (event) => {
  const field = fields.find(({ input }) => input === event.target);

  if (field && event.isTrusted) {
    trackFormStart();
    validateField(field);
  }
});

form.addEventListener("change", (event) => {
  const field = fields.find(({ input }) => input === event.target);

  if (field && event.isTrusted) {
    trackFormStart();
    validateField(field);
  }
});