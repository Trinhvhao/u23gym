// U23: trạng thái mở cửa hôm nay và thanh gọi nhanh trên điện thoại.
(() => {
  // [giờ mở, giờ đóng] tính bằng giờ (23.5 là 23:30), Chủ Nhật là 0.
  const week = [5, 23.5], sunday = [5.5, 21.5];
  const hours = (day) => (day === 0 ? sunday : week);
  const text = (h) => `${Math.floor(h)}:${h % 1 ? '30' : '00'}`;

  // Luôn tính theo giờ Việt Nam, kể cả khi người xem ở múi giờ khác.
  const now = new Date(Date.now() + 7 * 3600e3);
  const day = now.getUTCDay();
  const hour = now.getUTCHours() + now.getUTCMinutes() / 60;
  const [open, close] = hours(day);

  const status = document.querySelector('[data-u23-status]');
  if (status) {
    if (hour >= open && hour < close) status.textContent = `Hôm nay mở đến ${text(close)}`;
    else if (hour < open) status.textContent = `Mở cửa lúc ${text(open)} sáng nay`;
    else status.textContent = `Mở cửa lúc ${text(hours((day + 1) % 7)[0])} sáng mai`;
  }

  const today = document.querySelectorAll('.fitness-schedule-wrapper .col')[(day + 6) % 7];
  if (today) {
    today.classList.add('is-today');
    today.querySelector('.schedule-day').insertAdjacentHTML('beforeend', '<span> (hôm nay)</span>');
  }

  // Video chỉ tải và chạy khi hiện trên màn hình.
  // Đợi người xem dừng lại một chút mới chạy, để lúc cuộn nhanh qua không phải giải mã video.
  const waiting = new Map();
  const videos = new IntersectionObserver((list) => list.forEach(({ target, isIntersecting }) => {
    clearTimeout(waiting.get(target));
    if (isIntersecting) waiting.set(target, setTimeout(() => target.play().catch(() => {}), 400));
    else target.pause();
  }), { threshold: 0.25 });
  document.querySelectorAll('[data-u23-video]').forEach((v) => videos.observe(v));

  // Bấm một mục trong menu điện thoại thì đóng menu lại.
  document.addEventListener('click', (e) => {
    if (e.target.closest('.slicknav_nav a[href*="#"]') && document.body.classList.contains('mobile-menu-open')) document.querySelector('.slicknav_btn')?.click();
  });

  // Hiện thanh sau khi qua màn đầu, ẩn khi form đăng ký đã ở trên màn hình.
  const bar = document.querySelector('.u23-callbar');
  const form = document.querySelector('form');
  const top = document.querySelector('.herohome-video-section');
  if (!bar || !form || !top) return;
  let formSeen = false;
  // Theo dõi màn đầu bằng IntersectionObserver, không đọc vị trí cuộn liên tục.
  let past = false;
  const update = () => bar.classList.toggle('is-on', past && !formSeen);
  new IntersectionObserver(([e]) => { past = !e.isIntersecting && e.boundingClientRect.top < 0; update(); }, { rootMargin: '-35% 0px 0px' }).observe(top);
  new IntersectionObserver(([e]) => { formSeen = e.isIntersecting || e.boundingClientRect.top < 0; update(); }).observe(form);
  update();
})();

// Chuyển động trang chủ: mỗi section một kiểu vào, một kiểu ra. Cần GSAP + ScrollTrigger có sẵn của trang.
// Chỉ đổi transform và opacity (card đồ hoạ lo), hạn chế clip-path/blur/đổi chữ vì phải vẽ lại từng khung hình.
// Chạy sau sự kiện load, lúc màn chờ còn che, để vị trí đo đúng và không thấy trang nháy.
(() => {
  const hero = document.querySelector('.herohome-video-section');
  if (!hero || !window.gsap || !window.ScrollTrigger) return;
  const all = (q, root = document) => [...root.querySelectorAll(q)];
  const one = (q) => document.querySelector(q);

  const start = () => {
    // Hiệu ứng tiêu đề cũ (giống nhau ở mọi section) đưa về trạng thái cuối.
    const titles = all('.sis-text-anime-style-3');
    ScrollTrigger.getAll().forEach((t) => {
      if (!titles.includes(t.trigger)) return;
      t.animation?.progress(1);
      t.kill();
    });

    document.documentElement.classList.add('u23-motion');
    const wide = innerWidth >= 768;

    // Bỏ kiểu "trượt lên mờ dần" chung của AOS; phần nào chưa có kiểu riêng thì rơi vào rest().
    const loose = new Set(all('[data-aos]'));
    loose.forEach((el) => { el.removeAttribute('data-aos'); el.removeAttribute('data-aos-delay'); });
    const take = (els) => { els.forEach((el) => loose.delete(el)); return els; };

    /** Vào khi cuộn tới, lùi lại khi cuộn ngược lên. */
    const enter = (els, from, { trigger, at = 'top 82%', ...to } = {}) => {
      const list = take([].concat(els).filter(Boolean));
      if (!list.length) return null;
      return gsap.fromTo(list, { opacity: 0, ...from }, {
        opacity: 1, x: 0, y: 0, xPercent: 0, yPercent: 0, scale: 1, rotation: 0, rotationX: 0, rotationY: 0,
        duration: 0.9, ease: 'power3.out', stagger: 0.09, ...to,
        scrollTrigger: { trigger: trigger || list[0].parentElement, start: at, toggleActions: 'play none none reverse' },
      });
    };
    /** Đi theo tay cuộn. */
    const scrub = (el, from, to, trigger, startAt = 'top bottom', endAt = 'bottom top') => el && gsap.fromTo(el, from,
      { ease: 'none', ...to, scrollTrigger: { trigger: trigger || el, start: startAt, end: endAt, scrub: 0.6 } });
    /** Ra khỏi màn hình ở mép trên. */
    const leave = (section, to) => {
      // Điện thoại chỉ cho hàng tiêu đề trôi ra; kéo cả khối thì máy yếu bị giật.
      const box = section?.querySelector(wide ? '.container' : '.container .row');
      if (box) gsap.to(box, { ...to, ease: 'none', scrollTrigger: { trigger: section, ...(wide ? { start: 'bottom 38%', end: 'bottom top' } : { trigger: box, start: 'top 18%', end: 'bottom top' }), scrub: 0.4 } });
    };
    const rest = (section, from) => {
      if (!section) return;
      [...loose].filter((el) => section.contains(el)).forEach((el) => enter(el, from, { trigger: el, at: 'top 92%' }));
    };

    // Tiêu đề: mỗi section một cách ra chữ.
    const styles = {
      rise: [{ yPercent: 110, rotation: 5 }, { stagger: 0.06, ease: 'power4.out' }],
      flip: [{ rotationX: -95, y: 20, transformPerspective: 600, transformOrigin: '50% 0%' }, { stagger: 0.08, ease: 'back.out(1.6)' }],
      slam: [{ scale: 2.2 }, { stagger: 0.09, duration: 0.5, ease: 'power4.in' }],
      sides: [{ x: (i) => (i % 2 ? 120 : -120) }, { stagger: 0.05 }],
      lean: [{ x: -70, skewX: 28 }, { skewX: 0, stagger: 0.06, ease: 'back.out(2)' }],
      focus: [{ scale: 0.4, y: 30 }, { stagger: 0.07, ease: 'back.out(1.7)' }],
      type: [{ y: 0 }, { duration: 0.01, stagger: 0.035, ease: 'none' }],
    };
    const words = (el) => all('div', el).filter((d) => d.querySelector('div'));
    const title = (section, name) => {
      const el = section?.querySelector('.sis-text-anime-style-3');
      if (!el) return;
      let bits = words(el);
      if (name === 'type') bits = bits.flatMap((w) => [...w.children]);
      const [from, to] = styles[name];
      enter(bits, from, { trigger: el, at: 'top 86%', ...to });
    };
    const divider = (section) => {
      const line = section?.querySelector('.sis-section-divider');
      const row = line?.closest('.sectionborder-wrapper');
      if (!row) return;
      take([row]);
      enter(row.querySelector('.sis-subtitle'), { x: -50, scale: 0.8 }, { trigger: row, ease: 'back.out(1.8)' });
      gsap.fromTo(line, { clipPath: 'inset(-10px 100% -10px -10px)' }, { clipPath: 'inset(-10px -10px -10px -10px)', duration: 1.4, ease: 'power2.inOut', scrollTrigger: { trigger: row, start: 'top 86%', toggleActions: 'play none none reverse' } });
    };

    const about = one('.sis-aboutus-section'), classes = one('.sis-ourclasses-section'), features = one('.sis-ourfeatures-section');
    const why = one('.sis-why-chooseus-section'), service = one('.sis-service-section'), hours = one('.sis-class-schedule-section');
    const plans = one('.sis-pricing-plans-section'), reviews = one('.sis-testimonials-section'), faq = one('.sis-faq-section');
    [about, classes, features, why, hours, plans, reviews, faq].forEach(divider);

    // Chuyển động lặp vô hạn và video màn đầu nghỉ khi khuất khỏi màn hình.
    const idle = new IntersectionObserver((list) => list.forEach(({ target, isIntersecting }) => {
      target.classList.toggle('u23-idle', !isIntersecting);
      if (target === hero) { const v = hero.querySelector('video'); if (isIntersecting) v?.play().catch(() => {}); else v?.pause(); }
    }), { rootMargin: '80px' });
    [hero, ...all('.section, .sis-scroll-content-section, .main-footer')].forEach((el) => idle.observe(el));

    /* 1. Màn đầu: khung hình mở chéo, chữ trồi lên, số đếm. Ra: hình phóng nhẹ, chữ trôi đi. */
    {
      const video = hero.querySelector('.sis-hero-bg-video');
      const cards = all('.videocard', hero), spin = hero.querySelector('.sis-video-spin');
      const text = [hero.querySelector('.sis-subtitle'), ...all('.sis-text, .sisf-m-button', hero)].filter(Boolean);
      const low = all('.sis-lightdivider40, .sis-icon-boxwrapper', hero);
      take([...cards, spin, ...text, ...low]);
      const tl = gsap.timeline({ delay: 0.75 });
      tl.fromTo(video, { clipPath: 'polygon(42% 0%, 62% 0%, 58% 100%, 38% 100%)' }, { clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)', duration: 1.3, ease: 'power4.inOut', clearProps: 'clipPath' })
        // Ghi rõ điểm cuối: lúc này AOS có thể còn đang mờ dở, đọc giá trị hiện tại sẽ kẹt ở nửa chừng.
        .fromTo(words(hero.querySelector('h1')), { yPercent: 110, rotation: 6, opacity: 0 }, { yPercent: 0, rotation: 0, opacity: 1, duration: 0.9, stagger: 0.07, ease: 'power4.out' }, 0.7)
        .fromTo(text, { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, stagger: 0.09 }, 1.1)
        .fromTo(spin, { scale: 0, rotation: -240, opacity: 1 }, { scale: 1, rotation: 0, duration: 1.1, ease: 'back.out(1.5)' }, 1.2)
        .fromTo(cards, { y: 90, rotation: (i) => (i ? 7 : -7), opacity: 0 }, { y: 0, rotation: 0, scale: 1, opacity: 1, duration: 0.9, stagger: 0.12, ease: 'back.out(1.6)' }, 1.3)
        .fromTo(low, { opacity: 0, y: 0 }, { opacity: 1, duration: 0.6 }, 1.7);
      cards.forEach((card) => {
        const h = card.querySelector('h2'), final = h.textContent, [, num, tail] = final.match(/^([\d,]+)(.*)$/) || [];
        if (!num) return;
        const n = { v: 0 }, dec = num.includes(',') ? 1 : 0;
        tl.to(n, { v: parseFloat(num.replace(',', '.')), duration: 1.4, ease: 'power2.out',
          onUpdate: () => { h.textContent = n.v.toFixed(dec).replace('.', ',') + tail; }, onComplete: () => { h.textContent = final; } }, 1.4);
      });
      const out = { trigger: hero, start: 'top top', end: 'bottom top', scrub: 0.5 };
      if (wide) gsap.to(video.querySelector('video'), { scale: 1.18, ease: 'none', scrollTrigger: out });
      gsap.to(hero.querySelector('.hero-videocontent'), { y: wide ? 140 : 60, ease: 'none', scrollTrigger: { ...out } });
      // Ở điện thoại huy hiệu định vị theo khung ngoài, nên cột chứa nó không được có transform.
      if (wide) gsap.to(spin.parentElement, { y: 220, ease: 'none', scrollTrigger: { ...out } });
    }

    /* 2. Giới thiệu: ảnh trái mở chéo, người bên phải bước vào, đoạn văn sáng dần theo tay cuộn. */
    if (about) {
      title(about, 'rise');
      const left = about.querySelector('.sis-aboutleft'), right = about.querySelector('.sis-aboutright');
      take([left]);
      const frame = left.querySelector('figure');
      frame.insertAdjacentHTML('beforeend', '<span class="u23-wipe" aria-hidden="true"></span>');
      gsap.fromTo(frame.lastChild, { xPercent: 0 }, { xPercent: 135, duration: 1.3, ease: 'power3.inOut', scrollTrigger: { trigger: left.parentElement, start: 'top 75%', toggleActions: 'play none none reverse' } });
      enter(right.querySelector('figure'), { x: 160 }, { trigger: right, at: 'top 80%', duration: 1.2 });
      enter(right.querySelector('.sis-about-spin'), { scale: 0, rotation: 200 }, { trigger: right, at: 'top 65%', ease: 'back.out(1.6)' });
      take(all('p.sis-textcolor', about)).forEach((p) => {
        // Một dải nền chạy dọc theo dòng chữ thay cho hàng chục phần tử riêng.
        p.innerHTML = `<span class="u23-read">${p.innerHTML}</span>`;
        gsap.fromTo(p.firstChild, { backgroundSize: '0% 100%' }, { backgroundSize: '100% 100%', duration: 1.6, ease: 'none', scrollTrigger: { trigger: p, start: 'top 80%', toggleActions: 'play none none reverse' } });
      });
      const list = about.querySelector('.sis-aboutlist');
      take([list]);
      enter(all('li', list), { x: -30 }, { trigger: list, at: 'top 88%', stagger: 0.16 });
      enter(all('li svg', list), { scale: 0, rotation: -180 }, { trigger: list, at: 'top 88%', stagger: 0.16, ease: 'back.out(3)' });
      rest(about, { y: 30 });
      leave(about, { y: -70, opacity: 0.2 });
    }

    /* 3. Bộ môn: các thẻ lần lượt trượt ngang vào, chỉ một lần. Không nhún, không nảy, không đổi độ cao. */
    if (classes) {
      title(classes, 'flip');
      const box = classes.querySelector('.swiper');
      const cards = all('.sis-classes-grid-item__wrapper', box);
      // Giải mã ảnh từ trước để thẻ không khựng khi vừa hiện.
      cards.forEach((c) => c.querySelector('img')?.decode().catch(() => {}));
      gsap.set(cards, { opacity: 0, x: 60 });
      ScrollTrigger.create({ trigger: box, start: 'top 85%', onEnter: (self) => {
        const view = box.getBoundingClientRect();
        const left = (c) => c.getBoundingClientRect().left;
        const seen = cards.filter((c) => left(c) - 60 < view.right && c.getBoundingClientRect().right - 60 > view.left).sort((a, b) => left(a) - left(b));
        gsap.set(cards.filter((c) => !seen.includes(c)), { clearProps: 'opacity,transform' });
        gsap.to(seen, { opacity: 1, x: 0, duration: 0.8, stagger: 0.12, ease: 'power2.out', clearProps: 'opacity,transform' });
        self.kill();
      } });
      rest(classes, { x: 60 });
      leave(classes, { scale: 0.92, opacity: 0.2 });
    }

    /* 4. Phòng tập: mỗi ô lật vào từ một phía; ô xông hơi có hơi nước. */
    if (features) {
      title(features, 'slam');
      const boxes = all('[class*="sis-featuresbox-0"]', features);
      const from = [{ rotationY: -70, x: -60 }, { rotationX: 70, y: 60 }, { y: 140, scale: 0.9 }, { rotationY: 70, x: 60 }, { rotationX: -70, y: -40 }];
      boxes.forEach((b, i) => enter(b, { transformPerspective: 1000, ...from[i % from.length] }, { trigger: b.parentElement, at: 'top 80%', duration: 1.1, delay: wide ? i * 0.1 : 0 }));
      const sauna = boxes.find((b) => /xông hơi/i.test(b.textContent));
      if (sauna) {
        sauna.classList.add('u23-sauna');
        sauna.insertAdjacentHTML('beforeend', '<span class="u23-steam" aria-hidden="true"><i></i><i></i><i></i><i></i></span>');
      }
      rest(features, { y: 40, scale: 0.94 });
      leave(features, { y: -40, rotationX: 10, transformPerspective: 1200, transformOrigin: '50% 100%', opacity: 0.2 });
    }

    /* 5. Đánh giá: hai ảnh trôi ngược chiều nhau. */
    if (why) {
      title(why, 'lean');
      if (wide) {
        scrub(why.querySelector('.sis-whychoose-mainimage'), { y: 50 }, { y: -50 }, why);
        scrub(why.querySelector('.sis-whychoose-rightimage'), { y: -60 }, { y: 60 }, why);
      }
      rest(why, { x: 80 });
      leave(why, { x: -80, opacity: 0.2 });
    }

    /* 6. Hai dải chữ chạy: lao vào từ hai bên theo tay cuộn. */
    const bands = all('.sis-scroll-ticker-section .sis-scroll-container');
    bands.forEach((band, i) => scrub(band, { x: i % 2 ? innerWidth : -innerWidth }, { x: 0 }, one('.sis-scroll-ticker-section'), 'top bottom', 'top 45%'));
    /* 7. Địa chỉ và số gọi: hai cánh cửa mở ra. */
    if (service) {
      const doors = all('.sis-servicebox-01, .sis-servicebox-02', service);
      doors.forEach((d, i) => enter(d, { rotationY: i ? -80 : 80, transformPerspective: 1100, transformOrigin: i ? '100% 50%' : '0% 50%' }, { trigger: d.parentElement, at: 'top 80%', duration: 1.2 }));
      const pin = service.querySelector('.sis-servicebox-01 h2 .sis-text-accent');
      if (pin) { pin.style.display = 'inline-block'; enter(pin, { y: -90, rotation: -18 }, { trigger: doors[0].parentElement, at: 'top 72%', delay: 0.5, ease: 'bounce.out' }); }
      rest(service, { y: 24 });
      leave(service, { scale: 0.95, y: -30, opacity: 0.2 });
    }

    /* 8. Giờ mở cửa: bảng lật số như ở sân bay. */
    if (hours) {
      title(hours, 'type');
      const board = hours.querySelector('.fitness-schedule-section');
      take([board]);
      const cols = all('.col', board);
      cols.forEach((c, i) => enter([...c.children], { rotationX: -90, transformPerspective: 700, transformOrigin: '50% 0%' }, { trigger: board, at: 'top 80%', delay: i * 0.08, stagger: 0.12, duration: 0.7, ease: 'back.out(1.4)' }));
      const cells = all('.schedule-card h3', board).map((el) => ({ el, text: el.textContent }));
      ScrollTrigger.create({ trigger: board, start: 'top 80%', onEnter: () => cells.forEach(({ el, text }, i) => {
        const t = { p: 0 }; let last = 0;
        gsap.to(t, { p: 1, duration: 1 + i * 0.06, ease: 'none', overwrite: true,
          onUpdate: () => { const now = performance.now(); if (now - last < 90) return; last = now; el.textContent = text.replace(/\d/g, (d, k) => (t.p > 0.55 + k * 0.09 ? d : Math.floor(Math.random() * 10))); },
          onComplete: () => { el.textContent = text; } });
      }) });
      rest(hours, { x: 60 });
      leave(hours, { y: -60, scale: 0.97, opacity: 0.2 });
    }

    /* 9. Gói tập: hai thẻ lao vào, chạm nhau rồi bật lại. */
    if (plans) {
      title(plans, 'sides');
      const cards = take(all('.sis-pricing-table', plans)), row = cards[0]?.closest('.row');
      if (wide && cards.length === 2) {
        const tl = gsap.timeline({ scrollTrigger: { trigger: row, start: 'top 72%', toggleActions: 'play none none reverse' } });
        const side = (i) => (i ? 1 : -1);
        tl.fromTo(cards, { x: (i) => side(i) * innerWidth * 0.5, rotation: (i) => side(i) * 10, opacity: 0 }, { x: (i) => -side(i) * 12, rotation: 0, opacity: 1, duration: 0.65, ease: 'power3.in' })
          .to(cards, { x: (i) => side(i) * 22, rotation: (i) => side(i) * 1.6, duration: 0.16, ease: 'power2.out' })
          .to(cards, { x: 0, rotation: 0, duration: 0.9, ease: 'elastic.out(1, 0.45)' });
      } else cards.forEach((c, i) => enter(c, { x: i ? 120 : -120, rotation: i ? 5 : -5 }, { trigger: c.parentElement, at: 'top 85%', ease: 'back.out(1.3)' }));
      cards.forEach((c) => enter(all('.sis-pricing-list li', c), { x: 24 }, { trigger: c.querySelector('.sis-pricing-list'), at: 'top 88%', delay: 0.15, stagger: 0.08, duration: 0.6 }));
      rest(plans, { y: 30 });
      leave(plans, { y: -60, rotation: -1.2, opacity: 0.2 });
    }

    /* 10. Khách nhắc tới: hai tấm vàng che khung video rồi kéo ra, mỗi khung một hướng. */
    if (reviews) {
      title(reviews, 'focus');
      take(all('.sis-testimonial-bg-video', reviews)).forEach((v, i) => {
        v.insertAdjacentHTML('beforeend', '<span class="u23-shut" aria-hidden="true"></span><span class="u23-shut u23-shut-2" aria-hidden="true"></span>');
        const way = [{ xPercent: (k) => (k ? 101 : -101) }, { yPercent: (k) => (k ? 101 : -101) }, { xPercent: (k) => (k ? 101 : -101), yPercent: (k) => (k ? -101 : 101) }][i % 3];
        if (i % 3 === 1) v.classList.add('u23-rows');
        gsap.fromTo(all('.u23-shut', v), { xPercent: 0, yPercent: 0 }, { ...way, duration: 1.1, delay: wide ? i * 0.18 : 0, ease: 'power3.inOut', scrollTrigger: { trigger: v.parentElement, start: 'top 72%', toggleActions: 'play none none reverse' } });
        enter(v.querySelector('.sis-testimonial-content'), { y: 50 }, { trigger: v.parentElement, at: 'top 50%' });
      });
      rest(reviews, { x: -50 });
      leave(reviews, { scale: 1.05, opacity: 0.15 });
    }

    /* 11. Hỏi đáp: các câu xếp xuống như gấp giấy. */
    if (faq) {
      title(faq, 'rise');
      const items = all('.accordion-item', faq);
      enter(items, { rotationX: -60, y: -30, transformPerspective: 900, transformOrigin: '50% 0%' }, { trigger: items[0].parentElement, stagger: 0.13 });
      rest(faq, { x: -60 });
      leave(faq, { y: -50, opacity: 0.2 });
      const relayout = () => ScrollTrigger.refresh();
      faq.addEventListener('shown.bs.collapse', relayout);
      faq.addEventListener('hidden.bs.collapse', relayout);
    }

    /* 12. Cuối trang: các ô nhập kẻ ra từ trái. */
    const foot = one('.main-footer'), form = foot?.querySelector('form');
    if (foot) {
      title(foot, 'lean');
      if (form) enter(all('.form-group', form), { clipPath: 'inset(0% 100% 0% 0%)', x: -30 }, { clipPath: 'inset(0% 0% 0% 0%)', trigger: form, at: 'top 92%', stagger: 0.14, clearProps: 'clipPath' });
    }

    // Phần còn sót lại: hiện đơn giản.
    [...loose].filter((el) => !hero.contains(el)).forEach((el) => { if (!gsap.getTweensOf(el).length) enter(el, { y: 24 }, { trigger: el, at: 'top 96%' }); });
    ScrollTrigger.sort?.();
    ScrollTrigger.refresh();
  };
  if (document.readyState === 'complete') start(); else addEventListener('load', start, { once: true });
})();
