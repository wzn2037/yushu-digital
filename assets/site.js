/* 宇数智行 — 站点脚本：导航状态 / 滚动显现 / 演示表单 */
(function () {
  // 导航滚动描边
  var nav = document.getElementById('nav');
  function onScroll() {
    if (window.scrollY > 8) nav.classList.add('scrolled');
    else nav.classList.remove('scrolled');
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // 滚动显现
  var revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('visible');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('visible'); });
  }

  // 导航 scrollspy：仅当导航全部是本页锚点时启用（首页），
  // 跨页导航（创始人页）保持页面级高亮，避免双下划线
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav-links a[href*="#"]'));
  var firstHref = navLinks.length ? navLinks[0].getAttribute('href') : '';
  var spyEnabled = firstHref.charAt(0) === '#';
  var spyPairs = spyEnabled
    ? navLinks
        .map(function (a) {
          var id = a.getAttribute('href').split('#')[1];
          var t = id ? document.getElementById(id) : null;
          return t ? { link: a, target: t } : null;
        })
        .filter(Boolean)
    : [];
  var spyTick = false;
  function updateSpy() {
    spyTick = false;
    var current = null;
    spyPairs.forEach(function (p) {
      if (p.target.getBoundingClientRect().top <= 140) current = p;
    });
    spyPairs.forEach(function (p) {
      p.link.classList.toggle('active', p === current);
    });
  }
  if (spyPairs.length) {
    window.addEventListener('scroll', function () {
      if (!spyTick) { spyTick = true; requestAnimationFrame(updateSpy); }
    }, { passive: true });
    updateSpy();
  }

  // 演示表单：前端校验 + 演示态成功提示（不发送任何数据）
  var form = document.getElementById('contactForm');
  if (!form) return;
  var errBox = document.getElementById('formError');
  var okBox = document.getElementById('formSuccess');

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var name = document.getElementById('f-name');
    var phone = document.getElementById('f-phone');
    var invalid = [];

    [name, phone].forEach(function (f) { f.classList.remove('invalid'); });
    if (!name.value.trim()) { name.classList.add('invalid'); invalid.push(name); }
    if (!phone.value.trim()) { phone.classList.add('invalid'); invalid.push(phone); }

    if (invalid.length) {
      errBox.style.display = 'block';
      invalid[0].focus();
      return;
    }
    errBox.style.display = 'none';
    okBox.style.display = 'block';
    form.querySelector('button[type="submit"]').disabled = true;
    form.querySelector('button[type="submit"]').textContent = '已提交（演示）';
    okBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });
})();
