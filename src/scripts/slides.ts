// 建案圖左右滑：第一次互動才載入其他張；箭頭、圓點跟著目前那張更新
export function initSlides(root: ParentNode = document) {
  root.querySelectorAll<HTMLElement>('[data-slides]:not([data-ready])').forEach((el) => {
    el.dataset.ready = '1';
    const track = el.querySelector<HTMLElement>('.slides-track')!;
    const prev = el.querySelector<HTMLButtonElement>('.prev')!;
    const next = el.querySelector<HTMLButtonElement>('.next')!;
    const dots = [...el.querySelectorAll('.slides-dots i')];
    const n = dots.length;
    const load = () => track.querySelectorAll<HTMLImageElement>('img[data-src]').forEach((img) => { img.src = img.dataset.src!; img.removeAttribute('data-src'); });
    ['pointerenter', 'touchstart', 'focusin'].forEach((t) => el.addEventListener(t, load, { once: true, passive: true }));
    const index = () => Math.round(track.scrollLeft / track.clientWidth);
    const update = () => {
      const i = index();
      dots.forEach((d, k) => d.classList.toggle('on', k === i));
      prev.hidden = i <= 0;
      next.hidden = i >= n - 1;
    };
    track.addEventListener('scroll', () => { load(); requestAnimationFrame(update); }, { passive: true });
    const go = (d: number) => (e: Event) => {
      e.preventDefault(); e.stopPropagation(); load();
      track.scrollTo({ left: (index() + d) * track.clientWidth, behavior: 'smooth' });
    };
    prev.addEventListener('click', go(-1));
    next.addEventListener('click', go(1));
  });
}
