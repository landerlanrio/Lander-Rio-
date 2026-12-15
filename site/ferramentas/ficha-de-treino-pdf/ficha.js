(() => {
  'use strict';
  const printButton = document.getElementById('sheet-print');
  if (printButton && typeof window.print === 'function') {
    printButton.hidden = false;
    printButton.addEventListener('click', () => window.print());
  }
})();
