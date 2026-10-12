/* AI-Assisted Negative Keywords: the Sheet demo and the business context builder.
   No dependencies. The page reads fine with this file missing. */

(function () {
  'use strict';

  var root = document.querySelector('.ank');
  if (!root) return;

  /* ---------- The Sheet: tick boxes and count what would be applied ---------- */

  var ticks = Array.prototype.slice.call(root.querySelectorAll('.ank-tick'));
  var live = root.querySelector('#ank-sheet-live');

  function countPending() {
    return ticks.filter(function (tick) {
      return tick.getAttribute('aria-checked') === 'true' && !tick.hasAttribute('data-applied');
    }).length;
  }

  function paintCount() {
    if (!live) return;
    var n = countPending();
    live.textContent = n === 0
      ? 'Nothing ticked: the apply script would change nothing.'
      : n + (n === 1 ? ' row' : ' rows') + ' ticked: the apply script would add ' + n +
        (n === 1 ? ' negative keyword.' : ' negative keywords.');
  }

  ticks.forEach(function (tick) {
    if (tick.disabled) return;
    tick.addEventListener('click', function () {
      tick.setAttribute('aria-checked', tick.getAttribute('aria-checked') === 'true' ? 'false' : 'true');
      paintCount();
    });
  });

  paintCount();

  /* ---------- Business context builder ---------- */

  var form = root.querySelector('#ank-builder');
  var output = root.querySelector('#ank-output');
  var copyButton = root.querySelector('#ank-copy');
  var copyStatus = root.querySelector('#ank-copy-status');
  if (!form || !output) return;

  function field(name) {
    return form.elements[name].value.replace(/\s+/g, ' ').trim();
  }

  function sentence(text) {
    if (!text) return '';
    return /[.!?]$/.test(text) ? text : text + '.';
  }

  /* The script's CONFIG is JavaScript: a backslash or an apostrophe inside the
     quotes would end the string early and cause a SyntaxError. */
  function escapeForConfig(text) {
    return text.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  }

  function contextText() {
    var sell = field('sell');
    var who = field('who');
    var parts = [];
    if (sell) parts.push(sentence('We sell ' + sell + (who ? ' to ' + who : '')));
    if (field('not')) parts.push(sentence('We do not sell ' + field('not')));
    if (field('rules')) parts.push(sentence(field('rules')));
    return parts.join(' ');
  }

  function configLine() {
    return "businessContext: '" + escapeForConfig(contextText()) + "',";
  }

  function render() {
    var key = document.createElement('span');
    key.className = 'ank-output-key';
    key.textContent = 'businessContext:';
    output.textContent = '';
    output.appendChild(key);
    output.appendChild(document.createTextNode(configLine().slice('businessContext:'.length)));
    if (copyStatus) copyStatus.textContent = '';
  }

  function selectOutput() {
    var range = document.createRange();
    range.selectNodeContents(output);
    var selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
  }

  form.addEventListener('input', render);
  form.addEventListener('submit', function (event) { event.preventDefault(); });

  if (copyButton) {
    copyButton.addEventListener('click', function () {
      var done = function () { copyStatus.textContent = 'Copied. Paste it over the businessContext line in CONFIG.'; };
      var fallback = function () {
        selectOutput();
        copyStatus.textContent = 'Selected. Press Ctrl+C (Cmd+C on a Mac) to copy.';
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(configLine()).then(done, fallback);
      } else {
        fallback();
      }
    });
  }

  render();
})();
