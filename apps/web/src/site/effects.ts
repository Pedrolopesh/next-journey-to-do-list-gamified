/**
 * Game effects of the presentation page. They only decorate: without them everything stays readable,
 * and with "reduce motion" nothing moves.
 */
const still = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const between = (from: number, to: number): number => from + Math.random() * (to - from);

/** Restarts a one-shot CSS animation tied to a class. */
export function replay(node: HTMLElement, name: string): void {
  node.classList.remove(name);
  // reading the size makes the browser forget the finished animation
  void node.offsetWidth;
  node.classList.add(name);
}

/** Pixel sparks flying out of the middle of an element. */
export function burst(from: HTMLElement, color: string): void {
  if (still()) return;
  const box = from.getBoundingClientRect();
  for (let index = 0; index < 16; index += 1) {
    const spark = document.createElement('i');
    spark.className = 'spark';
    spark.style.left = `${box.left + box.width / 2}px`;
    spark.style.top = `${box.top + box.height / 2}px`;
    spark.style.background = index % 3 === 0 ? '#f1f5f9' : color;
    document.body.append(spark);
    const angle = (index / 16) * Math.PI * 2;
    const reach = between(36, 90);
    const end = `translate(${Math.cos(angle) * reach}px, ${Math.sin(angle) * reach}px) scale(0.3)`;
    spark.animate(
      [
        { transform: 'translate(0, 0) scale(1)', opacity: 1 },
        { transform: end, opacity: 0 },
      ],
      { duration: between(420, 680), easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)' },
    ).onfinish = () => {
      spark.remove();
    };
  }
}

/** Twinkling pixels behind the page. */
export function startSky(sky: HTMLElement): void {
  sky.append(
    ...Array.from({ length: 36 }, () => {
      const star = document.createElement('i');
      const size = Math.random() < 0.2 ? 4 : 2;
      star.style.cssText = `left:${between(0, 100)}%;top:${between(0, 100)}%;width:${size}px;height:${size}px;animation-delay:-${between(0, 6)}s;animation-duration:${between(3, 7)}s`;
      return star;
    }),
  );
}

/** The bar on top fills as the page is read, and the menu marks the section on screen. */
export function startHud(fill: HTMLElement): void {
  const sections = [...document.querySelectorAll<HTMLElement>('main > section')];
  const links = [...document.querySelectorAll<HTMLAnchorElement>('.top nav a[href^="#"]')];
  let queued = false;

  const draw = (): void => {
    queued = false;
    const room = document.documentElement.scrollHeight - window.innerHeight;
    fill.style.transform = `scaleX(${room > 0 ? Math.min(1, window.scrollY / room) : 0})`;
    const line = window.innerHeight * 0.4;
    const current = sections
      .filter((section) => section.getBoundingClientRect().top <= line)
      .at(-1);
    for (const link of links) {
      if (link.hash === `#${current?.dataset.nav ?? ''}`) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
  };
  const queue = (): void => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(draw);
  };
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);
  draw();
}

/** Titles, cards and badges come in as they reach the screen, one after the other. */
export function startReveals(): void {
  if (still()) return;
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('shown');
      observer.unobserve(entry.target);
    }
  });
  const targets = document.querySelectorAll<HTMLElement | SVGElement>(
    'main > section:not(.hero) > :is(h2, .sub, .stage, .button), .card, .badges svg, footer .inner > *',
  );
  for (const target of targets) {
    const order = [...(target.parentElement?.children ?? [])].indexOf(target);
    target.style.setProperty('--delay', `${(order % 8) * 70}ms`);
    target.classList.add('reveal');
    observer.observe(target);
  }
}
