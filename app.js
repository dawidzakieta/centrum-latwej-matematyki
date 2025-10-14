// Pobieramy elementy
const hamburger = document.querySelector('.hamburger');
const navList = document.querySelector('#header .nav-list ul');
const navLinks = document.querySelectorAll('#header .nav-list ul li a');

// Po kliknięciu hamburgera – otwórz / zamknij menu
hamburger.addEventListener('click', () => {
  hamburger.classList.toggle('active');
  navList.classList.toggle('active');
});

// Po kliknięciu dowolnego linku – zamknij menu
navLinks.forEach(link => {
  link.addEventListener('click', () => {
    hamburger.classList.remove('active');
    navList.classList.remove('active');
  });
});

const form = document.querySelector('#contact form');

form.addEventListener('submit', () => {
  setTimeout(() => {
  form.reset();
  const toast = document.getElementById('toast');
  toast.classList.add('show');
  setTimeout(()=> toast.classList.remove('show'), 3000);
}, 800);;
});
// Po odświeżeniu strony wróć na górę (sekcję hero)
window.addEventListener('load', () => {
  history.replaceState(null, '', window.location.pathname + window.location.search);
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

