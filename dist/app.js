const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (!reducedMotion && 'IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting) { entry.target.classList.add('visible'); observer.unobserve(entry.target); }
  }), {threshold: .08});
  document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
  document.body.classList.add('motion-ready');
}
let scheduled = false;
function updateProgress() {
  const range = document.documentElement.scrollHeight - innerHeight;
  document.querySelector('.progress').style.transform = `scaleX(${range > 0 ? Math.max(0,Math.min(1, scrollY / range)) : 0})`;
  scheduled = false;
}
addEventListener('scroll', () => { if (!scheduled) { scheduled = true; requestAnimationFrame(updateProgress); } }, {passive:true});
addEventListener('resize', updateProgress); updateProgress();
function updateTime() {
  document.getElementById('time').textContent = new Intl.DateTimeFormat('en-GB', {timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date()) + ' IST / INDIA';
}
updateTime(); setInterval(updateTime, 60000);

const spotlightMedia = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
for (const card of document.querySelectorAll('.featured-projects .card')) {
  card.addEventListener('pointermove', event => {
    if (!spotlightMedia.matches || event.pointerType === 'touch') return;
    const bounds = card.getBoundingClientRect();
    card.style.setProperty('--light-x', (event.clientX - bounds.left) + 'px');
    card.style.setProperty('--light-y', (event.clientY - bounds.top) + 'px');
    card.toggleAttribute('data-lit', true);
  });
  card.addEventListener('pointerleave', () => card.removeAttribute('data-lit'));
}
