const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

$('#year').textContent = new Date().getFullYear();

/* ===== Toast ===== */
let toastTimer;
function toast(message) {
  const box = $('.toast');
  box.textContent = message;
  box.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => box.classList.remove('show'), 4200);
}

/* ===== Photo fallback: show the monogram until the file exists ===== */
const photo = $('[data-photo]');
const dropPhoto = () => photo.remove();
photo.addEventListener('error', dropPhoto);
if (photo.complete && !photo.naturalWidth) dropPhoto();

/* ===== Mobile menu ===== */
const header = $('.header'), nav = $('#nav'), menuBtn = $('.menu-btn');
function setMenu(open) {
  nav.classList.toggle('open', open);
  header.classList.toggle('menu-open', open);
  menuBtn.setAttribute('aria-expanded', open);
  menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  document.body.style.overflow = open ? 'hidden' : '';
}
menuBtn.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
nav.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
matchMedia('(min-width: 1051px)').addEventListener('change', () => setMenu(false));

/* ===== Scroll: header, progress, active link, timeline, parallax ===== */
const progress = $('.progress'), timeline = $('.timeline');
const sections = $$('main section[id]');
const parallax = $$('[data-parallax]');
let ticking = false;
function onScroll() {
  const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
  header.classList.toggle('stuck', y > 20);
  progress.style.transform = `scaleX(${max ? y / max : 0})`;

  let current = '';
  sections.forEach(s => { if (s.getBoundingClientRect().top < innerHeight * .4) current = s.id; });
  $$('a', nav).forEach(a => a.classList.toggle('active', a.hash === '#' + current));

  const t = timeline.getBoundingClientRect();
  timeline.style.setProperty('--draw', Math.min(1, Math.max(0, (innerHeight * .7 - t.top) / t.height)));

  if (!calm && y < innerHeight * 1.4) parallax.forEach(el => el.style.translate = `0 ${y * el.dataset.parallax}px`);
  ticking = false;
}
addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
onScroll();

/* ===== Headings rise word by word ===== */
$$('main h2').forEach(heading => {
  let i = 0;
  (function split(node) {
    [...node.childNodes].forEach(child => {
      if (child.nodeType !== 3) return split(child);
      const out = document.createDocumentFragment();
      child.textContent.split(/(\s+)/).forEach(part => {
        if (!part.trim()) return out.append(part);
        const word = document.createElement('span'), inner = document.createElement('span');
        word.className = 'w'; inner.textContent = part; inner.style.setProperty('--i', i++);
        word.append(inner); out.append(word);
      });
      child.replaceWith(out);
    });
  })(heading);
});

/* ===== Card spotlight ===== */
$$('[data-spot]').forEach(el => el.addEventListener('pointermove', e => {
  const r = el.getBoundingClientRect();
  el.style.setProperty('--mx', `${e.clientX - r.left}px`);
  el.style.setProperty('--my', `${e.clientY - r.top}px`);
}));

/* ===== Drifting particles behind every section ===== */
const canvas = $('.backdrop canvas'), ctx = canvas.getContext('2d');
let dots = [], W = 0, H = 0, mouse = { x: -999, y: -999 };
function size() {
  const ratio = Math.min(devicePixelRatio, 2);
  W = innerWidth; H = innerHeight;
  canvas.width = W * ratio; canvas.height = H * ratio;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  dots = Array.from({ length: Math.min(70, Math.round(W / 20)) }, () => ({
    x: Math.random() * W, y: Math.random() * H,
    vx: (Math.random() - .5) * .35, vy: (Math.random() - .5) * .35,
    r: Math.random() * 2 + 1
  }));
}
function draw() {
  ctx.clearRect(0, 0, W, H);
  dots.forEach((d, i) => {
    d.x = (d.x + d.vx + W) % W; d.y = (d.y + d.vy + H) % H;
    ctx.fillStyle = 'rgba(168,95,62,.4)';
    ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill();
    const link = (o, max, colour) => {
      const dist = Math.hypot(d.x - o.x, d.y - o.y);
      if (dist > max) return;
      ctx.strokeStyle = `rgba(${colour},${(1 - dist / max) * .22})`;
      ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(o.x, o.y); ctx.stroke();
    };
    for (let k = i + 1; k < dots.length; k++) link(dots[k], 130, '23,53,42');
    link(mouse, 180, '168,95,62');
  });
  if (!calm) requestAnimationFrame(draw);
}
addEventListener('resize', () => { size(); if (calm) draw(); });
addEventListener('pointermove', e => { mouse = { x: e.clientX, y: e.clientY }; });
size(); draw();

/* ===== Reveal on scroll + counters ===== */
function count(el) {
  const target = +el.dataset.count, decimals = +(el.dataset.decimals || 0), start = performance.now();
  (function step(now) {
    const p = Math.min(1, Math.max(0, (now - start) / 1300));
    el.textContent = (target * (1 - Math.pow(1 - p, 3))).toFixed(decimals);
    if (p < 1) requestAnimationFrame(step);
  })(start);
}
const observer = new IntersectionObserver(entries => entries.forEach(({ isIntersecting, target }) => {
  if (!isIntersecting) return;
  observer.unobserve(target);
  const delay = [...target.parentElement.children].indexOf(target) % 4 * 90;
  setTimeout(() => {
    target.classList.add('in');
    if (!calm) $$('[data-count]', target).forEach(count);
    setTimeout(() => target.classList.add('done'), target.closest('.hero') ? 2400 : 950);
  }, delay);
}), { threshold: .12 });
$$('[data-reveal]').forEach(el => observer.observe(el));

/* ===== 3D tilt, magnetic buttons, cursor ===== */
if (finePointer && !calm) {
  $$('[data-tilt]').forEach(el => {
    const strength = +el.dataset.tilt;
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - .5) * strength}deg`);
      el.style.setProperty('--rx', `${((e.clientY - r.top) / r.height - .5) * -strength}deg`);
    });
    el.addEventListener('pointerleave', () => { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); });
  });

  $$('.magnetic').forEach(el => {
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      el.style.translate = `${(e.clientX - r.left - r.width / 2) * .15}px ${(e.clientY - r.top - r.height / 2) * .25}px`;
    });
    el.addEventListener('pointerleave', () => el.style.translate = '');
  });

  const cursor = $('.cursor');
  let x = 0, y = 0, cx = 0, cy = 0, running = false;
  function follow() {
    cx += (x - cx) * .2; cy += (y - cy) * .2;
    cursor.style.transform = `translate(${cx}px, ${cy}px)`;
    if (Math.abs(x - cx) + Math.abs(y - cy) > .3) requestAnimationFrame(follow); else running = false;
  }
  addEventListener('pointermove', e => {
    x = e.clientX; y = e.clientY;
    cursor.classList.add('on');
    cursor.classList.toggle('big', !!e.target.closest('a, button'));
    if (!running) { running = true; requestAnimationFrame(follow); }
  });
  document.documentElement.addEventListener('pointerleave', () => cursor.classList.remove('on'));
}

/* ===== Lightbox ===== */
const lightbox = $('.lightbox'), big = $('img', lightbox);
let set = [], index = 0;
function view(i) {
  index = (i + set.length) % set.length;
  big.src = set[index].src; big.alt = set[index].alt;
}
function openBox(items, start) {
  set = items;
  $('.lb-prev').hidden = $('.lb-next').hidden = set.length < 2;
  view(start);
  lightbox.showModal();
}
$('.lb-close').addEventListener('click', () => lightbox.close());
$('.lb-prev').addEventListener('click', () => view(index - 1));
$('.lb-next').addEventListener('click', () => view(index + 1));
lightbox.addEventListener('click', e => { if (e.target === lightbox) lightbox.close(); });
lightbox.addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft') view(index - 1);
  if (e.key === 'ArrowRight') view(index + 1);
});

/* ===== Project screenshots ===== */
$$('.viewer').forEach(viewer => {
  const button = $('.shot', viewer), img = $('img', button), thumbs = $$('.thumbs button', viewer);
  let current = 0;
  thumbs.forEach((thumb, i) => thumb.addEventListener('click', () => {
    current = i;
    thumbs.forEach(t => t.setAttribute('aria-pressed', t === thumb));
    img.classList.add('fade');
    setTimeout(() => { img.src = thumb.dataset.src; img.alt = thumb.dataset.alt; img.classList.remove('fade'); }, 200);
  }));
  button.addEventListener('click', () => openBox(
    thumbs.length ? thumbs.map(t => ({ src: t.dataset.src, alt: t.dataset.alt })) : [{ src: img.src, alt: img.alt }],
    current));
});

/* ===== Certificates: a card becomes clickable once its image file exists ===== */
$$('[data-cert]').forEach(button => {
  const extensions = ['jpg', 'png', 'jpeg', 'webp'];
  (function attempt(n) {
    if (n === extensions.length) return;
    const img = new Image();
    img.onload = () => {
      img.alt = button.dataset.alt;
      $('.cert-img', button).replaceChildren(img);
      $('.cert-go', button).textContent = 'View certificate ↗';
      button.disabled = false;
    };
    img.onerror = () => attempt(n + 1);
    img.src = `${button.dataset.cert}.${extensions[n]}`;
  })(0);
  button.addEventListener('click', () => {
    const ready = $$('[data-cert]:enabled').filter(b => !b.closest('li').hidden);
    openBox(ready.map(b => ({ src: $('img', b).src, alt: b.dataset.alt })), ready.indexOf(button));
  });
});

/* ===== Certification filter ===== */
const filters = $$('.filters button');
filters.forEach(button => button.addEventListener('click', () => {
  filters.forEach(b => b.setAttribute('aria-pressed', b === button));
  $$('.certs li').forEach(li => {
    li.hidden = button.dataset.filter !== 'all' && li.dataset.year !== button.dataset.filter;
    li.classList.add('in', 'done');
  });
}));

/* ===== Contact ===== */
const EMAIL = 'v.nivetha0117@gmail.com';
$('.copy').addEventListener('click', () => {
  const fail = () => toast('Copy not available. The address is ' + EMAIL);
  if (!navigator.clipboard) return fail();
  navigator.clipboard.writeText(EMAIL).then(() => toast('Email address copied'), fail);
});
$('.form').addEventListener('submit', e => {
  e.preventDefault();
  const data = new FormData(e.target);
  const subject = `Portfolio enquiry from ${data.get('name')}`;
  const body = `${data.get('message')}\n\n${data.get('name')}\n${data.get('email')}`;
  location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  toast('Opening your email app…');
});
