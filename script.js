window.dataLayer = window.dataLayer || [];

const form = document.querySelector("#lead-form");
const submitButton = document.querySelector("#submit-btn");
const statusBox = document.querySelector("#form-status");
const privacySettingsButton = document.querySelector("#privacy-settings");
let formStarted = false;
let leadSuccessTracked = false;

const cookieConsentCategories = ["statistics", "marketing", "preferences"];
const consentStorageKey = "clm-cookiebot-consent";
const consentReloadStorageKey = "clm-cookiebot-revocation-reload";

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

if (!privacySettingsButton) {
  throw new Error("Nie znaleziono przycisku ustawień prywatności.");
}

privacySettingsButton.addEventListener("click", () => {
  if (typeof window.Cookiebot?.renew === "function") {
    window.Cookiebot.renew();
    return;
  }

  console.error("Cookiebot CMP nie jest dostępny. Sprawdź konfigurację tagu Cookiebot w GTM.");
});

function readStoredConsent(storage) {
  const storedValue = storage.getItem(consentStorageKey);

  if (!storedValue) {
    return null;
  }

  let storedConsent;

  try {
    storedConsent = JSON.parse(storedValue);
  } catch (error) {
    console.error("Zapisany stan zgody Cookiebot jest nieprawidłowym JSON-em.", error);
    storage.removeItem(consentStorageKey);
    return null;
  }

  if (!storedConsent || cookieConsentCategories.some((category) => typeof storedConsent[category] !== "boolean")) {
    console.error("Zapisany stan zgody Cookiebot ma nieprawidłowy format.");
    storage.removeItem(consentStorageKey);
    return null;
  }

  return storedConsent;
}

function handleCookiebotConsentReady() {
  const consent = window.Cookiebot?.consent;

  if (!consent || cookieConsentCategories.some((category) => typeof consent[category] !== "boolean")) {
    console.error("CookiebotOnConsentReady wystąpił bez kompletnego stanu zgody.");
    return;
  }

  const currentConsent = cookieConsentCategories.reduce((state, category) => {
    state[category] = consent[category];
    return state;
  }, {});
  let shouldReload = false;

  try {
    const storage = window.sessionStorage;
    const previousConsent = readStoredConsent(storage);

    if (!previousConsent) {
      storage.setItem(consentStorageKey, JSON.stringify(currentConsent));
    } else {
      const hasChanged = cookieConsentCategories.some(
        (category) => previousConsent[category] !== currentConsent[category],
      );
      const hasRevokedConsent = cookieConsentCategories.some(
        (category) => previousConsent[category] && !currentConsent[category],
      );
      const reloadAlreadyTriggered = storage.getItem(consentReloadStorageKey) === "true";

      storage.setItem(consentStorageKey, JSON.stringify(currentConsent));

      if (hasRevokedConsent && !reloadAlreadyTriggered) {
        storage.setItem(consentReloadStorageKey, "true");
        shouldReload = true;
      } else if (hasChanged && !hasRevokedConsent) {
        storage.removeItem(consentReloadStorageKey);
      }
    }
  } catch (error) {
    console.error("Nie udało się zapisać stanu zgody w sessionStorage; przeładowanie pominięto.", error);
  }

  window.dataLayer.push({
    event: "cookie_consent_update",
  });

  if (shouldReload) {
    window.location.reload();
  }
}

window.addEventListener("CookiebotOnConsentReady", handleCookiebotConsentReady);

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
