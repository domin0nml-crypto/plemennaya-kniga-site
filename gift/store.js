(() => {
  const action = document.querySelector('#buy');
  const current = document.querySelector('#product');
  const icon = document.querySelector('#animal');
  const options = document.querySelectorAll('[data-product]');
  const goal = detail => window.dispatchEvent(new CustomEvent('gift-goal', {detail}));
  const activate = document.querySelector('#activate');
  function activationUrl(checkout) {
    const url = new URL(checkout, location.href);
    url.searchParams.set('view', 'redeem');
    return url.href;
  }
  activate.href = activationUrl(action.href);
  for (const option of options) {
    option.addEventListener('click', () => {
      for (const other of options) other.setAttribute('aria-pressed',String(option === other));
      current.textContent = option.dataset.product;
      icon.src = option.dataset.icon;
      icon.alt = 'Новогодний сертификат — ' + option.dataset.product;
      document.querySelector('#zoom').href = icon.src;
      action.href = option.dataset.checkout;
      activate.href = activationUrl(option.dataset.checkout);
      goal('gift_product');
    });
  }
  action.addEventListener('click', () => goal('gift_checkout'));
})();
