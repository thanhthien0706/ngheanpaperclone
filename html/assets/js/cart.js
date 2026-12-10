/* Giỏ hàng và thanh toán DEMO: chạy hoàn toàn trên trình duyệt, không gửi dữ liệu đi đâu. */
(() => {
  'use strict';

  const KEY = 'nap_cart';
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  /* Tạo phần tử bằng DOM API để tên sản phẩm không bao giờ bị hiểu là HTML */
  function el(tag, props = {}, ...children) {
    const node = document.createElement(tag);
    Object.entries(props).forEach(([key, value]) => {
      if (key === 'class') node.className = value;
      else if (key === 'on') Object.entries(value).forEach(([type, fn]) => node.addEventListener(type, fn));
      else node.setAttribute(key, value);
    });
    node.append(...children.filter((child) => child !== null && child !== undefined));
    return node;
  }

  const money = (value) => `${value.toLocaleString('vi-VN')} ₫`;
  const amount = (value) => el('span', { class: 'woocommerce-Price-amount amount' }, money(value));

  /* ---------- Dữ liệu giỏ hàng ---------- */
  let memory = [];
  function load() {
    try {
      const data = JSON.parse(localStorage.getItem(KEY) || '[]');
      return Array.isArray(data)
        ? data.filter((i) => i && i.name && Number.isFinite(i.price) && i.qty > 0)
        : [];
    } catch {
      return memory; // trình duyệt chặn localStorage
    }
  }
  function save(items) {
    memory = items;
    try { localStorage.setItem(KEY, JSON.stringify(items)); } catch { /* giữ trong bộ nhớ */ }
    render();
  }
  const total = (items) => items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const count = (items) => items.reduce((sum, item) => sum + item.qty, 0);

  function add(product, qty) {
    const items = load();
    const found = items.find((item) => item.name === product.name);
    if (found) found.qty += qty;
    else items.push({ ...product, qty });
    save(items);
    location.hash = 'cart-popup';
  }
  function setQty(name, qty) {
    save(load()
      .map((item) => (item.name === name ? { ...item, qty } : item))
      .filter((item) => item.qty > 0));
  }

  const removeButton = (item) => el('button', {
    type: 'button',
    class: 'remove cart-remove',
    'aria-label': `Xóa ${item.name} khỏi giỏ hàng`,
    on: { click: () => setQty(item.name, 0) },
  }, '×');

  /* ---------- Nút "Thêm vào giỏ" ---------- */
  function readPrice(root) {
    const amounts = $$('.price .amount', root);
    // Có giảm giá thì giá bán là số cuối cùng
    const text = amounts.length ? amounts[amounts.length - 1].textContent : '';
    return Number(text.replace(/\D/g, ''));
  }

  function initProductPage() {
    const button = $('.single_add_to_cart_button');
    if (!button) return;
    const info = button.closest('.product-info') || document;
    button.addEventListener('click', () => {
      const product = {
        name: $('h1.product-title', info)?.textContent.trim(),
        price: readPrice($('.price-wrapper', info) || info),
        image: $('.woocommerce-product-gallery__image img')?.getAttribute('src') || '',
      };
      const qty = Math.max(1, Math.floor(Number($('input.qty', info)?.value)) || 1);
      if (product.name && product.price) add(product, qty);
    });
  }

  function initCards() {
    $$('.product-small.box').forEach((card) => {
      const image = $('.box-image', card);
      const name = $('.product-title', card)?.textContent.trim();
      const price = readPrice(card);
      if (!image || !name || !price) return;
      const product = { name, price, image: $('img', image)?.getAttribute('src') || '' };
      image.append(el('button', {
        type: 'button',
        class: 'card-add',
        title: 'Thêm vào giỏ hàng',
        'aria-label': `Thêm ${name} vào giỏ hàng`,
        on: { click: () => add(product, 1) },
      }));
    });
  }

  /* ---------- Bảng giỏ hàng trượt và nút nổi ---------- */
  function renderPopup(items) {
    const box = $('#cart-popup .widget_shopping_cart_content');
    if (!box) return;
    if (!items.length) {
      box.replaceChildren(el('p', { class: 'woocommerce-mini-cart__empty-message' }, 'Chưa có sản phẩm trong giỏ hàng.'));
      return;
    }
    const list = el('ul', { class: 'woocommerce-mini-cart cart_list product_list_widget' },
      ...items.map((item) => el('li', { class: 'woocommerce-mini-cart-item mini_cart_item' },
        removeButton(item),
        el('a', {}, el('img', { src: item.image, alt: '', width: '60', height: '60' }), item.name),
        el('span', { class: 'quantity' }, `${item.qty} × `, amount(item.price)))));
    box.replaceChildren(
      list,
      el('p', { class: 'woocommerce-mini-cart__total total' }, el('strong', {}, 'Tổng số phụ: '), amount(total(items))),
      el('p', { class: 'woocommerce-mini-cart__buttons buttons' },
        el('a', { class: 'button wc-forward', href: 'gio-hang.html' }, 'Xem giỏ hàng'),
        el('a', { class: 'button checkout wc-forward', href: 'thanh-toan.html' }, 'Thanh toán')),
    );
  }

  /* Icon giỏ trên header của theme gốc bị ô tìm kiếm che, nên cần thêm nút nổi */
  let fab;
  function renderFab(items) {
    // Trang giỏ hàng / thanh toán không có bảng giỏ trượt nên không cần nút
    if (!$('#cart-popup')) return;
    if (!fab) {
      fab = el('a', { class: 'cart-fab', href: '#cart-popup' }, el('span', { class: 'cart-fab-count' }));
      document.body.append(fab);
    }
    const n = count(items);
    fab.hidden = n === 0;
    fab.setAttribute('aria-label', `Giỏ hàng: ${n} sản phẩm`);
    fab.firstChild.textContent = String(n);
  }

  /* ---------- Trang giỏ hàng ---------- */
  const emptyCart = () => el('div', { class: 'text-center pt pb' },
    el('p', { class: 'cart-empty' }, 'Chưa có sản phẩm nào trong giỏ hàng.'),
    el('p', { class: 'return-to-shop' },
      el('a', { class: 'button primary wc-backward', href: 'cua-hang.html' }, 'Quay trở lại cửa hàng')));

  function quantityControl(item) {
    const input = el('input', {
      class: 'input-text qty text', type: 'number', min: '1', step: '1',
      inputmode: 'numeric', value: String(item.qty), 'aria-label': `Số lượng ${item.name}`,
    });
    input.addEventListener('change', () => setQty(item.name, Math.max(1, Math.floor(Number(input.value)) || 1)));
    const step = (delta) => el('input', {
      type: 'button', class: `${delta < 0 ? 'minus' : 'plus'} button is-form`, value: delta < 0 ? '-' : '+',
      on: { click: () => setQty(item.name, Math.max(1, item.qty + delta)) },
    });
    return el('div', { class: 'quantity buttons_added' }, step(-1), input, step(1));
  }

  function renderCartPage(items) {
    const page = $('#cart-page');
    if (!page) return;
    if (!items.length) { page.replaceChildren(emptyCart()); return; }

    const head = el('thead', {}, el('tr', {},
      el('th', { class: 'product-name', colspan: '3' }, 'Sản phẩm'),
      el('th', { class: 'product-price' }, 'Giá'),
      el('th', { class: 'product-quantity' }, 'Số lượng'),
      el('th', { class: 'product-subtotal' }, 'Tạm tính')));
    const rows = items.map((item) => el('tr', { class: 'woocommerce-cart-form__cart-item cart_item' },
      el('td', { class: 'product-remove' }, removeButton(item)),
      el('td', { class: 'product-thumbnail' }, el('img', { src: item.image, alt: item.name, width: '300', height: '300' })),
      el('td', { class: 'product-name' }, item.name,
        el('div', { class: 'show-for-small mobile-product-price' }, `${item.qty} x `, amount(item.price))),
      el('td', { class: 'product-price' }, amount(item.price)),
      el('td', { class: 'product-quantity' }, quantityControl(item)),
      el('td', { class: 'product-subtotal' }, amount(item.price * item.qty))));
    const actions = el('tr', {}, el('td', { class: 'actions clear', colspan: '6' },
      el('div', { class: 'continue-shopping pull-left text-left' },
        el('a', { class: 'button-continue-shopping button primary is-outline', href: 'cua-hang.html' }, '← Tiếp tục xem sản phẩm'))));

    const totals = el('table', { class: 'shop_table shop_table_responsive' }, el('tbody', {},
      el('tr', { class: 'cart-subtotal' }, el('th', {}, 'Tạm tính'), el('td', {}, amount(total(items)))),
      el('tr', { class: 'order-total' }, el('th', {}, 'Tổng'), el('td', {}, el('strong', {}, amount(total(items)))))));

    page.replaceChildren(el('div', { class: 'woocommerce row row-large row-divided' },
      el('div', { class: 'col large-7 pb-0' },
        el('div', { class: 'woocommerce-cart-form' },
          el('div', { class: 'cart-wrapper sm-touch-scroll' },
            el('table', { class: 'shop_table shop_table_responsive cart woocommerce-cart-form__contents', cellspacing: '0' },
              head, el('tbody', {}, ...rows, actions))))),
      el('div', { class: 'cart-collaterals large-5 col pb-0' },
        el('div', { class: 'cart-sidebar col-inner' },
          el('div', { class: 'cart_totals' },
            el('h2', {}, 'Tổng cộng giỏ hàng'),
            totals,
            el('div', { class: 'wc-proceed-to-checkout' },
              el('a', { class: 'checkout-button button alt wc-forward', href: 'thanh-toan.html' }, 'Tiến hành thanh toán')))))));
  }

  /* ---------- Mã QR giả ---------- */
  /* Chỉ là hình trang trí giống mã QR, KHÔNG quét được và không chứa thông tin thanh toán */
  function fakeQr(seed) {
    const SIZE = 29;
    let state = [...seed].reduce((hash, ch) => (hash * 31 + ch.charCodeAt(0)) >>> 0, 2166136261);
    const random = () => {
      state = (state * 1664525 + 1013904223) >>> 0;
      return state / 4294967296;
    };
    const finder = (x, y) => [[0, 0], [SIZE - 7, 0], [0, SIZE - 7]]
      .find(([fx, fy]) => x >= fx - 1 && x <= fx + 7 && y >= fy - 1 && y <= fy + 7);
    let path = '';
    for (let y = 0; y < SIZE; y += 1) {
      for (let x = 0; x < SIZE; x += 1) {
        const corner = finder(x, y);
        let dark;
        if (corner) {
          const ring = Math.max(Math.abs(x - corner[0] - 3), Math.abs(y - corner[1] - 3));
          dark = ring <= 3 && ring !== 2;
        } else {
          dark = random() > 0.52;
        }
        if (dark) path += `M${x} ${y}h1v1h-1z`;
      }
    }
    const svgEl = (tag, attrs) => {
      const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
      Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
      return node;
    };
    const svg = svgEl('svg', { viewBox: '-2 -2 33 33', class: 'qr-image', role: 'img', 'aria-label': 'Mã QR thanh toán' });
    svg.append(
      svgEl('rect', { x: '-2', y: '-2', width: '33', height: '33', fill: '#fff' }),
      svgEl('path', { d: path, fill: '#111' }),
    );
    return svg;
  }

  const qrBlock = (code, value) => el('div', { class: 'qr-box' },
    fakeQr(code),
    el('p', {}, 'Số tiền: ', el('strong', {}, money(value))),
    el('p', {}, 'Nội dung chuyển khoản: ', el('strong', {}, code)));

  /* ---------- Trang thanh toán ---------- */
  const METHODS = { cod: 'Tiền mặt khi nhận hàng', qr: 'Chuyển khoản qua mã QR' };
  const orderCode = `DH${String(Date.now()).slice(-6)}`;
  let method = 'cod';
  let ordered = false;

  function orderTable(items) {
    return el('table', { class: 'shop_table woocommerce-checkout-review-order-table' },
      el('thead', {}, el('tr', {},
        el('th', { class: 'product-name' }, 'Sản phẩm'),
        el('th', { class: 'product-total' }, 'Tạm tính'))),
      el('tbody', {}, ...items.map((item) => el('tr', { class: 'cart_item' },
        el('td', { class: 'product-name' }, `${item.name} `, el('strong', { class: 'product-quantity' }, `× ${item.qty}`)),
        el('td', { class: 'product-total' }, amount(item.price * item.qty))))),
      el('tfoot', {},
        el('tr', { class: 'cart-subtotal' }, el('th', {}, 'Tạm tính'), el('td', {}, amount(total(items)))),
        el('tr', { class: 'order-total' }, el('th', {}, 'Tổng'), el('td', {}, el('strong', {}, amount(total(items)))))));
  }

  function paymentBlock(items) {
    const option = (value) => {
      const id = `payment_method_${value}`;
      const radio = el('input', { type: 'radio', class: 'input-radio', name: 'payment_method', id, value });
      radio.checked = method === value;
      radio.addEventListener('change', () => {
        method = value;
        renderCheckout(load());
        $(`#${id}`)?.focus();
      });
      const detail = value === 'qr'
        ? qrBlock(orderCode, total(items))
        : el('p', {}, 'Trả tiền mặt cho nhân viên khi nhận hàng.');
      return el('li', { class: `wc_payment_method payment_method_${value}` },
        radio, el('label', { for: id }, METHODS[value]),
        method === value ? el('div', { class: `payment_box payment_method_${value}` }, detail) : null);
    };
    return el('div', { id: 'payment', class: 'woocommerce-checkout-payment' },
      el('ul', { class: 'wc_payment_methods payment_methods methods', 'aria-label': 'Phương thức thanh toán' },
        option('cod'), option('qr')),
      el('div', { class: 'form-row place-order' },
        el('button', { type: 'submit', class: 'button alt', id: 'place_order' }, 'Đặt hàng')));
  }

  function renderCheckout(items) {
    const page = $('#checkout-page');
    const review = $('#order_review');
    if (!page || !review || ordered) return;
    $('form.checkout', page).hidden = items.length === 0;
    $('.checkout-empty', page)?.remove();
    if (!items.length) {
      const empty = emptyCart();
      empty.classList.add('checkout-empty');
      page.append(empty);
      return;
    }
    review.replaceChildren(orderTable(items), paymentBlock(items));
  }

  function showReceipt(items, customer) {
    const rows = [
      ['Mã đơn hàng', orderCode],
      ['Phương thức thanh toán', METHODS[method]],
      ['Họ và tên', customer.name],
      ['Số điện thoại', customer.phone],
      ['Địa chỉ', customer.address],
    ];
    const receipt = el('div', { class: 'order-receipt' },
      el('h3', {}, 'Đặt hàng thành công'),
      el('ul', {}, ...rows.map(([label, value]) => el('li', {}, `${label}: `, el('strong', {}, value)))),
      method === 'qr' ? qrBlock(orderCode, total(items)) : null,
      orderTable(items),
      el('p', {}, el('a', { class: 'button primary', href: 'cua-hang.html' }, 'Tiếp tục mua hàng')));
    $('#checkout-page').replaceChildren(receipt);
    window.scrollTo(0, 0);
  }

  function initCheckout() {
    const form = $('#checkout-page form.checkout');
    if (!form) return;
    const phone = $('#billing_phone', form);
    phone?.setAttribute('pattern', '(\\+84|0)[0-9 .]{8,12}');
    phone?.setAttribute('title', 'Số điện thoại bắt đầu bằng 0 hoặc +84');
    // Chỉ gõ khoảng trắng thì coi như chưa nhập
    $$('[required]', form).forEach((input) => input.addEventListener('input', () => {
      input.setCustomValidity(input.value && !input.value.trim() ? 'Vui lòng nhập thông tin này' : '');
    }));
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const items = load();
      if (!items.length || !form.reportValidity()) return;
      const value = (id) => $(`#${id}`, form)?.value.trim() || '';
      const customer = {
        name: value('billing_first_name'),
        phone: value('billing_phone'),
        address: value('billing_address_1'),
      };
      ordered = true;
      showReceipt(items, customer);
      save([]);
    });
  }

  function render() {
    const items = load();
    renderPopup(items);
    renderFab(items);
    renderCartPage(items);
    renderCheckout(items);
  }

  initProductPage();
  initCards();
  initCheckout();
  render();
  // Đồng bộ khi mở nhiều tab hoặc bấm nút Back
  window.addEventListener('storage', render);
  window.addEventListener('pageshow', render);
})();
