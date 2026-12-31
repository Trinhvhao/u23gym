const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];

/* Menu điện thoại */
const burger = $('.burger');
const nav = $('#nav');
function setMenu(open) {
  nav.classList.toggle('is-open', open);
  burger.setAttribute('aria-expanded', open);
  burger.setAttribute('aria-label', open ? 'Đóng menu' : 'Mở menu');
}
burger.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
nav.addEventListener('click', (e) => e.target.closest('a') && setMenu(false));
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && nav.classList.contains('is-open')) {
    setMenu(false);
    burger.focus();
  }
});

/* Tab bộ môn: bấm hoặc dùng phím mũi tên */
const tabs = $$('[role="tab"]');
function selectTab(tab) {
  tabs.forEach((t) => {
    const on = t === tab;
    t.setAttribute('aria-selected', on);
    t.tabIndex = on ? 0 : -1;
    $('#' + t.getAttribute('aria-controls')).hidden = !on;
  });
}
tabs.forEach((tab, i) => {
  tab.addEventListener('click', () => selectTab(tab));
  tab.addEventListener('keydown', (e) => {
    const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    const target = tabs[(next + tabs.length) % tabs.length];
    selectTab(target);
    target.focus();
  });
});

/* Slider ảnh: nút, chấm và kéo tay đều dùng chung một dải cuộn */
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
$$('.slider').forEach((slider) => {
  const track = $('.slider__track', slider);
  const slides = [...track.children];
  const dots = $$('.dots button', slider);
  let now = 0;
  const go = (i) => {
    const n = (i + slides.length) % slides.length;
    track.scrollTo({ left: n * track.clientWidth, behavior: calm ? 'auto' : 'smooth' });
  };
  dots.forEach((dot, i) => dot.addEventListener('click', () => go(i)));
  $('.arrow--prev', slider).addEventListener('click', () => go(now - 1));
  $('.arrow--next', slider).addEventListener('click', () => go(now + 1));
  const watch = new IntersectionObserver((entries) => {
    entries.filter((e) => e.isIntersecting).forEach((e) => {
      now = slides.indexOf(e.target);
      dots.forEach((d, i) => (i === now ? d.setAttribute('aria-current', 'true') : d.removeAttribute('aria-current')));
    });
  }, { root: track, threshold: 0.6 });
  slides.forEach((img) => watch.observe(img));
});

/* Menu con */
const drops = $$('.drop');
const closeDrops = (except) => drops.filter((d) => d !== except).forEach((d) => {
  d.classList.remove('is-open');
  $('button', d).setAttribute('aria-expanded', 'false');
});
drops.forEach((drop) => {
  $('button', drop).addEventListener('click', () => {
    closeDrops(drop);
    $('button', drop).setAttribute('aria-expanded', drop.classList.toggle('is-open'));
  });
  drop.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && drop.classList.contains('is-open')) {
      e.stopPropagation();
      closeDrops();
      $('button', drop).focus();
    }
  });
  drop.addEventListener('focusout', (e) => !drop.contains(e.relatedTarget) && innerWidth > 1180 && closeDrops());
});
document.addEventListener('click', (e) => !e.target.closest('.drop') && closeDrops());
$$('.drop__box a').forEach((a) => a.addEventListener('click', () => {
  if (a.dataset.tab) selectTab($('#tab-' + a.dataset.tab));
  closeDrops();
}));

/* Chọn sẵn cơ sở trong form tập thử */
$$('[data-club]').forEach((a) => a.addEventListener('click', () => { $('#t-club').value = a.dataset.club; }));

/* BMI (ngưỡng châu Á) và calo theo công thức Mifflin-St Jeor */
const bmi = $('#bmi');
const vn = (n, d = 0) => n.toLocaleString('vi-VN', { minimumFractionDigits: d, maximumFractionDigits: d });
function drawBmi() {
  const [age, h, w] = ['age', 'h', 'w'].map((k) => +$('#b-' + k).value);
  [['age', age + ' tuổi'], ['h', h + ' cm'], ['w', w + ' kg']].forEach(([k, text]) => { $(`output[for="b-${k}"]`).textContent = text; });
  const value = Math.round((w / (h / 100) ** 2) * 10) / 10;
  const keep = (10 * w + 6.25 * h - 5 * age + (bmi.sex.value === 'm' ? 5 : -161)) * +$('#b-act').value;
  const kcal = (n) => 'khoảng ' + vn(Math.round(n / 50) * 50) + ' kcal';
  $('#r-bmi').textContent = vn(value, 1);
  $('#r-text').textContent = value < 18.5 ? 'Thiếu cân' : value < 23 ? 'Cân nặng bình thường' : value < 25 ? 'Thừa cân' : 'Béo phì';
  $('#r-pin').style.left = Math.min(98, Math.max(2, (value - 15) * 5)) + '%';
  $('#r-keep').textContent = kcal(keep);
  $('#r-cut').textContent = value < 18.5 ? 'không nên giảm' : kcal(Math.max(keep - 400, bmi.sex.value === 'm' ? 1500 : 1200));
  $('#r-gain').textContent = kcal(keep + 300);
}
bmi.addEventListener('input', drawBmi);
bmi.addEventListener('submit', (e) => e.preventDefault());
drawBmi();

/* Dấu tích trong bảng quyền lợi */
$$('.compare td').forEach((td) => {
  if (td.textContent === 'Có') td.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-check"/></svg><span class="sr">Có</span>';
  if (td.textContent === 'Không') { td.className = 'no'; td.innerHTML = '<span aria-hidden="true">–</span><span class="sr">Không</span>'; }
});

/* Tiêu đề lộ dần và nút nổi */
document.documentElement.classList.add('js');
const reveal = new IntersectionObserver((entries) => entries.forEach((e) => {
  if (e.isIntersecting) { e.target.classList.add('is-in'); reveal.unobserve(e.target); }
}), { rootMargin: '0px 0px -8% 0px' });
$$('.reveal').forEach((el) => reveal.observe(el));
// Các nhóm thẻ hiện lần lượt khi cuộn tới; kiểu chuyển động nằm ở cuối styles.css
$$('.facts ul, .split:not([role="tabpanel"]), .ticket, .coach__list, .clubs, .trial__grid, .perks, .plans, .news__list, .tool__grid, .tiles').forEach((group) => {
  group.classList.add('show');
  [...group.children].forEach((child, i) => child.style.setProperty('--i', i));
  reveal.observe(group);
});
// Nút nổi ẩn ở đầu trang và ở chân trang để không che nút khác
const covered = new Set();
const edges = new IntersectionObserver((entries) => {
  entries.forEach((e) => covered[e.isIntersecting ? 'add' : 'delete'](e.target));
  $('.float').classList.toggle('is-on', !covered.size);
});
[$('.hero'), $('footer')].forEach((el) => edges.observe(el));

/* Kiểm tra biểu mẫu. Khi có máy chủ, gửi dữ liệu ở chỗ ghi TODO. */
const rules = {
  name: (v) => (v.trim().length < 2 ? 'Nhập họ và tên của bạn.' : ''),
  phone: (v) => (/^(0|\+84)\d{9}$/.test(v.replace(/[\s.-]/g, '')) ? '' : 'Nhập số di động 10 chữ số, ví dụ 0901 234 567.'),
  club: (v) => (v ? '' : 'Chọn cơ sở bạn muốn đến.'),
};
function check(input) {
  const message = rules[input.name](input.value);
  $('#' + input.id + '-e').textContent = message;
  message ? input.setAttribute('aria-invalid', 'true') : input.removeAttribute('aria-invalid');
  return !message;
}
$$('.js-form').forEach((form) => {
  const inputs = $$('input, select', form);
  inputs.forEach((input) => input.addEventListener('input', () => {
    if (input.hasAttribute('aria-invalid')) check(input);
    $('.done', form).textContent = '';
  }));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const bad = inputs.filter((input) => !check(input));
    $('.done', form).textContent = '';
    if (bad.length) return bad[0].focus();
    // TODO: gửi new FormData(form) tới máy chủ, chỉ báo thành công khi máy chủ trả lời.
    $('.done', form).textContent = form.dataset.done;
  });
});

/* Hộp thoại */
$$('dialog').forEach((dialog) => {
  $('.close', dialog).addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => e.target === dialog && dialog.close());
});

$$('.plan').forEach((plan) => plan.addEventListener('submit', (e) => {
  e.preventDefault();
  $('#buy-title').textContent = 'Mua gói ' + plan.dataset.plan;
  $('#buy-sum').textContent = $('input:checked', plan).value + '. Nhân viên sẽ gọi lại để xác nhận trước khi thanh toán.';
  $('#buy .done').textContent = '';
  $('#buy').showModal();
  $('#b-name').focus();
}));

/* So sánh quyền lợi trên điện thoại */
$$('.pick button').forEach((button) => button.addEventListener('click', () => {
  $('.compare table').dataset.col = button.dataset.col;
  $$('.pick button').forEach((b) => b.setAttribute('aria-pressed', b === button));
}));

/* Bài viết */
const articles = {
  pilates: [
    'Bắt đầu với ba động tác trên thảm: thở sâu khi nằm ngửa, nâng hông và duỗi từng chân.',
    'Làm mỗi động tác 8 đến 10 lần, chậm và đều. Giữ bụng hơi siết, lưng dưới không võng lên.',
    'Tập hai hoặc ba buổi mỗi tuần. Nếu thấy đau lưng hoặc cổ, dừng lại và hỏi giáo viên.',
  ],
  weight: [
    'Chọn mức tạ bạn nâng được 10 lần mà hai lần cuối bắt đầu thấy khó, nhưng tư thế vẫn đúng.',
    'Nếu phải giật người để nâng, tạ đang quá nặng. Nếu làm được 15 lần dễ dàng, hãy tăng nhẹ.',
    'Buổi đầu nên nhờ HLV xem động tác. Ghi lại mức tạ để buổi sau biết bắt đầu từ đâu.',
  ],
  boxing: [
    'Mặc đồ thoáng, mang giày đế bằng, nước uống và khăn. Hỏi trước xem phòng tập có găng cho mượn không.',
    'Luôn quấn tay trước khi đeo găng để giữ cổ tay chắc hơn. HLV sẽ chỉ bạn cách quấn.',
    'Buổi đầu tập đứng, di chuyển và đấm thẳng. Chưa cần đấm mạnh, đúng hướng quan trọng hơn.',
  ],
  muscle: [
    'Các nhóm cơ lớn gồm chân, mông, lưng, ngực và vai. Tập chúng trước, khi bạn còn khỏe.',
    'Lịch ba buổi dễ theo: thứ Hai chân và mông, thứ Tư lưng và vai, thứ Sáu ngực và bụng.',
    'Để mỗi nhóm cơ nghỉ khoảng hai ngày trước khi tập nặng lại.',
  ],
};
$$('[data-article]').forEach((button) => button.addEventListener('click', () => {
  $('#read-title').textContent = button.textContent;
  $('#read-body').replaceChildren(...articles[button.dataset.article].map((text) => {
    const p = document.createElement('p');
    p.textContent = text;
    return p;
  }));
  $('#read').showModal();
}));

/* Thẻ hội viên nghiêng theo con trỏ */
if (matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches) {
  $$('.mcard').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 14 + 'deg');
      card.style.setProperty('--rx', (.5 - (e.clientY - r.top) / r.height) * 12 + 'deg');
    });
    card.addEventListener('pointerleave', () => { card.style.removeProperty('--rx'); card.style.removeProperty('--ry'); });
  });
}
