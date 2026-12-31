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
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const videos = new IntersectionObserver((list) => list.forEach(({ target, isIntersecting }) => {
    if (isIntersecting && !calm) target.play().catch(() => {});
    else target.pause();
  }), { rootMargin: '100px' });
  document.querySelectorAll('[data-u23-video]').forEach((v) => videos.observe(v));

  // Bấm một mục trong menu điện thoại thì đóng menu lại.
  document.addEventListener('click', (e) => {
    if (e.target.closest('.slicknav_nav a[href*="#"]') && document.body.classList.contains('mobile-menu-open')) document.querySelector('.slicknav_btn')?.click();
  });

  // Hiện thanh sau khi qua màn đầu, ẩn khi form đăng ký đã ở trên màn hình.
  const bar = document.querySelector('.u23-callbar');
  const form = document.querySelector('form');
  if (!bar || !form) return;
  let formSeen = false;
  const update = () => bar.classList.toggle('is-on', scrollY > innerHeight * 0.7 && !formSeen);
  new IntersectionObserver(([e]) => { formSeen = e.isIntersecting || e.boundingClientRect.top < 0; update(); }).observe(form);
  addEventListener('scroll', update, { passive: true });
  update();
})();
