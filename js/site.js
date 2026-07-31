// Discovery Daily 365 — page behavior (no dependencies)

// Sticky nav restyle after leaving the hero
const nav = document.getElementById('nav');
addEventListener('scroll', () => {
  nav.classList.toggle('scrolled', scrollY > innerHeight * 0.72);
}, { passive: true });

// Reveal-on-scroll for cards and section headers
const targets = document.querySelectorAll('.feat, .faq-list details, .ccard, .wrap > h2, .shop-copy, .shop-art');
targets.forEach(el => el.classList.add('reveal'));
const io = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  });
}, { threshold: 0.12 });
targets.forEach(el => io.observe(el));

// Buy button: use the Stripe Payment Link when it's been pasted in,
// otherwise explain the shop is almost open.
const buy = document.getElementById('buy-btn');
buy.addEventListener('click', (e) => {
  const link = buy.dataset.stripe;
  if (!link || link.startsWith('PASTE_')) {
    e.preventDefault();
    buy.textContent = 'Opening soon — bundle is in final QA ✦';
    setTimeout(() => { buy.textContent = 'Buy now — $4.99'; }, 2600);
  } else {
    buy.href = link;             // guest checkout, no account needed
  }
});
