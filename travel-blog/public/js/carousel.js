// Controla cualquier carrusel horizontal con flechas y puntos indicadores.
// Se aplica tanto al carrusel de paises del inicio como al de fotos por ciudad.
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('[data-carousel]').forEach((carousel) => {
    const track = carousel.querySelector('[data-track]');
    const prevBtn = carousel.querySelector('[data-prev]');
    const nextBtn = carousel.querySelector('[data-next]');
    const dots = carousel.querySelectorAll('[data-dot]');
    const items = track ? track.children : [];
    if (!track || items.length === 0) return;

    let current = 0;

    function itemWidth() {
      const item = items[0];
      const style = window.getComputedStyle(track);
      const gap = parseFloat(style.gap || style.columnGap || 0);
      return item.getBoundingClientRect().width + gap;
    }

    function updateDots() {
      dots.forEach((dot, i) => dot.classList.toggle('active', i === current));
    }

    function goTo(index) {
      current = Math.max(0, Math.min(items.length - 1, index));
      track.scrollTo({ left: current * itemWidth(), behavior: 'smooth' });
      updateDots();
    }

    if (prevBtn) prevBtn.addEventListener('click', () => goTo(current - 1));
    if (nextBtn) nextBtn.addEventListener('click', () => goTo(current + 1));

    // Si el usuario desliza manualmente, sincroniza los puntos
    let scrollTimeout;
    track.addEventListener('scroll', () => {
      clearTimeout(scrollTimeout);
      scrollTimeout = setTimeout(() => {
        current = Math.round(track.scrollLeft / itemWidth());
        updateDots();
      }, 100);
    });

    updateDots();
  });
});
