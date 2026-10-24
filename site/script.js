const menuBtn = document.querySelector('.menu-btn');
const nav = document.querySelector('.nav');
if (menuBtn && nav) {
  menuBtn.addEventListener('click', () => {
    const isOpen = nav.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', String(isOpen));
  });
  nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
    nav.classList.remove('open');
    menuBtn.setAttribute('aria-expanded', 'false');
  }));
}





/* Resend contact form integration */
const quoteForm = document.querySelector('.quote-form');
if (quoteForm) {
  const statusEl = quoteForm.querySelector('.form-status');
  const submitBtn = quoteForm.querySelector('button[type="submit"]');

  quoteForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!submitBtn) return;

    const originalHtml = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.classList.add('is-busy');
    submitBtn.textContent = 'Sending…';
    if (statusEl) {
      statusEl.textContent = '';
      statusEl.className = 'form-status full';
    }

    try {
      const payload = Object.fromEntries(new FormData(quoteForm).entries());
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'Unable to send your request.');

      quoteForm.reset();
      if (typeof window.gtag === 'function') {
        window.gtag('event', 'conversion', {
          send_to: 'AW-18509726978/XYK4CLyb7Z0dEIKKkPpE',
        });
      }
      if (statusEl) {
        statusEl.textContent = result.message || 'Thanks — Dennis will follow up about your project.';
        statusEl.className = 'form-status form-status-success full';
      }
    } catch (error) {
      if (statusEl) {
        statusEl.textContent = error.message || 'Unable to send. Please call (506) 260-0068.';
        statusEl.className = 'form-status form-status-error full';
      }
    } finally {
      submitBtn.disabled = false;
      submitBtn.classList.remove('is-busy');
      submitBtn.innerHTML = originalHtml;
    }
  });
}
/* End Resend contact form integration */
