/* Vanilla JS thay cho jQuery / Flatsome. Không dùng thư viện ngoài. */
(() => {
  'use strict';

  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  /* ---------- Slider: cuộn ngang bằng scroll-snap ---------- */
  function readOptions(slider) {
    try {
      return JSON.parse(slider.dataset.flickityOptions || '{}');
    } catch (error) {
      console.warn('Tuỳ chọn slider không hợp lệ', error);
      return {};
    }
  }

  function initSlider(slider) {
    const options = readOptions(slider);
    const slides = [...slider.children];
    if (slides.length < 2) return;

    const wrap = document.createElement('div');
    wrap.className = 'slider-shell';
    slider.before(wrap);
    wrap.append(slider);

    const maxScroll = () => slider.scrollWidth - slider.clientWidth;
    const offsetOf = (slide) => slide.offsetLeft - slides[0].offsetLeft;
    const current = () => {
      const distances = slides.map((s) => Math.abs(offsetOf(s) - slider.scrollLeft));
      return distances.indexOf(Math.min(...distances));
    };
    const goTo = (index) => {
      const i = (index + slides.length) % slides.length;
      slider.scrollTo({ left: offsetOf(slides[i]), behavior: 'smooth' });
    };
    const step = (direction) => {
      const atEnd = slider.scrollLeft >= maxScroll() - 2;
      const atStart = slider.scrollLeft <= 2;
      if (direction > 0 && atEnd) return goTo(0);
      if (direction < 0 && atStart) return slider.scrollTo({ left: maxScroll(), behavior: 'smooth' });
      if (options.groupCells) {
        return slider.scrollBy({ left: direction * slider.clientWidth, behavior: 'smooth' });
      }
      return goTo(current() + direction);
    };

    if (options.prevNextButtons !== false) {
      const arrow = 'M10,50 L60,100 L70,90 L30,50 L70,10 L60,0 Z';
      [[-1, 'prev', 'Trước', ''], [1, 'next', 'Sau', ' transform="rotate(180 50 50)"']]
        .forEach(([direction, name, label, rotate]) => {
          const button = document.createElement('button');
          button.type = 'button';
          button.className = `slider-btn slider-btn--${name}`;
          button.setAttribute('aria-label', label);
          button.innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="${arrow}"${rotate}/></svg>`;
          button.addEventListener('click', () => step(direction));
          wrap.append(button);
        });
      // Ẩn mũi tên khi mọi mục đã hiện đủ
      new ResizeObserver(() => wrap.classList.toggle('is-static', maxScroll() <= 2)).observe(slider);
    }

    if (options.pageDots) {
      const dots = document.createElement('div');
      dots.className = 'slider-dots';
      slides.forEach((_, i) => {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.setAttribute('aria-label', `Slide ${i + 1}`);
        dot.addEventListener('click', () => goTo(i));
        dots.append(dot);
      });
      wrap.append(dots);
      const mark = () => [...dots.children]
        .forEach((dot, i) => dot.classList.toggle('is-active', i === current()));
      slider.addEventListener('scroll', mark, { passive: true });
      mark();
    }

    const delay = Number(options.autoPlay);
    if (delay > 0 && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      let paused = false;
      wrap.addEventListener('mouseenter', () => { paused = true; });
      wrap.addEventListener('mouseleave', () => { paused = false; });
      setInterval(() => { if (!paused && !document.hidden) step(1); }, delay);
    }
  }

  /* Ảnh thumbnail của trang sản phẩm điều khiển ảnh lớn */
  function initGallery() {
    const main = document.querySelector('.product-gallery-slider');
    if (!main) return;
    const thumbs = $$('.product-thumbnails > .col');
    thumbs.forEach((thumb, i) => {
      thumb.addEventListener('click', (event) => {
        event.preventDefault();
        const slide = main.children[i];
        if (slide) {
          main.scrollTo({ left: slide.offsetLeft - main.children[0].offsetLeft, behavior: 'smooth' });
        }
        thumbs.forEach((t) => t.classList.toggle('is-nav-selected', t === thumb));
      });
    });
  }

  /* ---------- Tabs, accordion, "Xem thêm", số lượng ---------- */
  function initTabs() {
    $$('.tabbed-content').forEach((box) => {
      const links = $$('.tabs a', box);
      links.forEach((link) => link.addEventListener('click', (event) => {
        event.preventDefault();
        links.forEach((other) => {
          const active = other === link;
          other.parentElement.classList.toggle('active', active);
          other.setAttribute('aria-selected', String(active));
          const panel = document.querySelector(other.getAttribute('href'));
          if (panel) panel.classList.toggle('active', active);
        });
      }));
    });
  }

  function initAccordion() {
    $$('.accordion-title').forEach((title) => title.addEventListener('click', (event) => {
      event.preventDefault();
      const open = title.classList.toggle('active');
      title.setAttribute('aria-expanded', String(open));
      const panel = title.nextElementSibling;
      if (panel) panel.style.display = open ? 'block' : 'none';
    }));
  }

  function initCollapse() {
    $$('.term-description-toggle').forEach((button) => button.addEventListener('click', () => {
      const wrapper = button.parentElement;
      const collapsed = wrapper.classList.toggle('is-collapsed');
      button.querySelector('.btn-text').textContent = collapsed ? 'Xem thêm' : 'Thu gọn';
      if (collapsed) wrapper.scrollIntoView({ behavior: 'smooth' });
    }));
  }

  function initQuantity() {
    $$('.quantity').forEach((box) => {
      const input = box.querySelector('input.qty');
      if (!input) return;
      const change = (delta) => {
        input.value = Math.max(1, (Number(input.value) || 1) + delta);
      };
      box.querySelector('.minus')?.addEventListener('click', () => change(-1));
      box.querySelector('.plus')?.addEventListener('click', () => change(1));
    });
  }

  /* ---------- Header dính, nút lên đầu trang ---------- */
  function initScroll() {
    const header = document.querySelector('#header');
    const wrapper = header?.querySelector('.header-wrapper');
    const topLink = document.querySelector('#top-link');

    const onScroll = () => {
      if (wrapper) {
        const stuck = wrapper.classList.contains('stuck');
        if (!stuck && window.scrollY > header.offsetHeight + 100) {
          header.style.height = `${header.offsetHeight}px`;
          wrapper.classList.add('stuck');
        } else if (stuck && window.scrollY < 100) {
          wrapper.classList.remove('stuck');
          header.style.height = '';
        }
      }
      topLink?.classList.toggle('active', window.scrollY > window.innerHeight);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    topLink?.addEventListener('click', (event) => {
      event.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  /* ---------- Menu ---------- */
  function initDesktopMenu() {
    $$('.header-nav li.has-dropdown').forEach((item) => {
      let timer;
      item.addEventListener('mouseenter', () => {
        clearTimeout(timer);
        $$('.header-nav li.current-dropdown').forEach((other) => {
          if (other !== item) other.classList.remove('current-dropdown');
        });
        item.classList.add('current-dropdown');
      });
      // Trễ một chút để rê chuột qua khe giữa mục menu và dropdown không làm đóng menu
      item.addEventListener('mouseleave', () => {
        timer = setTimeout(() => item.classList.remove('current-dropdown'), 250);
      });
    });
  }

  function initMobileMenu() {
    $$('#main-menu li.has-child, .widget_product_categories li.has-child').forEach((item) => {
      const toggle = () => {
        const open = item.classList.toggle('active');
        item.setAttribute('aria-expanded', String(open));
      };
      item.querySelector(':scope > .toggle')?.addEventListener('click', toggle);
      // Mục không có trang đích: bấm vào chữ cũng mở menu con
      item.querySelector(':scope > a:not([href])')?.addEventListener('click', toggle);
    });
  }

  /* ---------- Thẻ sản phẩm cùng hàng cao bằng nhau (giá thẳng hàng) ---------- */
  function equalizeBoxes() {
    $$('.equalize-box').forEach((box) => {
      ['p.name', '.box-excerpt', '.price-wrapper', '.box-text'].forEach((selector) => {
        const items = $$(selector, box);
        items.forEach((item) => { item.style.minHeight = ''; });
        const rows = new Map();
        items.forEach((item) => {
          const top = item.closest('.col')?.offsetTop ?? 0;
          rows.set(top, [...(rows.get(top) || []), item]);
        });
        rows.forEach((row) => {
          // Dùng số lẻ như theme gốc; làm tròn sẽ cộng dồn lệch vài px mỗi hàng
          const height = Math.max(...row.map((item) => item.getBoundingClientRect().height));
          if (height) row.forEach((item) => { item.style.minHeight = `${height}px`; });
        });
      });
    });
  }

  /* ---------- Mục lục ẩn/hiện, phóng to ảnh sản phẩm ---------- */
  function initToc() {
    const nav = document.querySelector('#ez-toc-container nav');
    document.querySelector('.ez-toc-toggle')?.addEventListener('click', (event) => {
      event.preventDefault();
      if (nav) nav.style.display = nav.style.display === 'none' ? '' : 'none';
    });
  }

  function initZoom() {
    const slider = document.querySelector('.product-gallery-slider');
    if (!slider) return;
    const images = $$('.woocommerce-product-gallery__image img', slider);
    if (!images.length) return;

    const dialog = document.createElement('dialog');
    dialog.className = 'zoom-dialog';
    const view = document.createElement('img');
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'zoom-close';
    close.setAttribute('aria-label', 'Đóng');
    close.textContent = '×';
    dialog.append(view, close);
    document.body.append(dialog);

    const open = (event) => {
      event.preventDefault();
      // Ảnh đang hiện trong slider
      const index = Math.round(slider.scrollLeft / slider.clientWidth) || 0;
      const image = images[index] || images[0];
      view.src = image.getAttribute('src');
      view.alt = image.alt;
      dialog.showModal();
    };
    document.querySelector('.zoom-button')?.addEventListener('click', open);
    images.forEach((image) => image.addEventListener('click', open));
    dialog.addEventListener('click', () => dialog.close());
  }

  initDesktopMenu();
  initMobileMenu();
  $$('.slider').forEach(initSlider);
  equalizeBoxes();
  document.fonts.ready.then(equalizeBoxes);
  window.addEventListener('load', equalizeBoxes);
  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(equalizeBoxes, 150);
  });
  initGallery();
  initTabs();
  initAccordion();
  initCollapse();
  initQuantity();
  initToc();
  initZoom();
  initScroll();
  $$('.static-form').forEach((form) => form.addEventListener('submit', (e) => e.preventDefault()));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && location.hash) location.hash = '!';
  });
})();
