(() => {
  const action = document.querySelector('#buy');
  const current = document.querySelector('#product');
  const icon = document.querySelector('#animal');
  const options = document.querySelectorAll('[data-product]');
  const goal = detail => window.dispatchEvent(new CustomEvent('gift-goal', {detail}));
  for (const option of options) {
    option.addEventListener('click', () => {
      for (const other of options) other.setAttribute('aria-pressed',String(option === other));
      current.textContent = option.dataset.product;
      icon.src = option.dataset.icon;
      action.href = option.dataset.checkout;
      document.querySelector('#activate').href = option.dataset.checkout;
      goal('gift_product');
    });
  }
  action.addEventListener('click', () => goal('gift_checkout'));
})();
