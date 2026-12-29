// Static layouts only. Replace the selector with game controls for the finished puzzle.
(function () {
  'use strict';
  const board = document.getElementById('board');
  const ctx = board.getContext('2d');
  const choices = document.getElementById('choices');
  const empty = { size: 5, sources: [], mirrors: [], targets: [], walls: [] };
  const layouts = [empty, ...window.LEVELS];
  const language = document.getElementById('language');
  let chinese = false;
  let selected = 0;
  let state;

  // Draw relative to the cell center. One unit is one cell width.
  function source(direction) {
    ctx.rotate({ E: 0, S: 1, W: 2, N: 3 }[direction] * Math.PI / 2);
    ctx.fillStyle = '#ffca76';
    ctx.beginPath();
    ctx.moveTo(.29, 0);
    ctx.lineTo(-.19, -.26);
    ctx.lineTo(-.19, .26);
    ctx.closePath();
    ctx.fill();
  }

  function mirror(face) {
    ctx.rotate(face === '/' ? -Math.PI / 4 : Math.PI / 4);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-.39, 0);
    ctx.lineTo(.39, 0);
    ctx.lineWidth = .14;
    ctx.strokeStyle = '#3b6378';
    ctx.stroke();
    ctx.lineWidth = .065;
    ctx.strokeStyle = '#fff8e9';
    ctx.stroke();
  }

  function target() {
    ctx.strokeStyle = '#5be8ca';
    ctx.lineWidth = .055;
    ctx.beginPath();
    ctx.arc(0, 0, .25, 0, 2 * Math.PI);
    ctx.stroke();
  }

  function wall() {
    ctx.fillStyle = '#647d91';
    ctx.beginPath();
    ctx.roundRect(-.38, -.38, .76, .76, .08);
    ctx.fill();
  }

  function draw() {
    const { level, faces } = state;
    const n = level.size;
    const pixels = Math.round(board.clientWidth * window.devicePixelRatio);
    board.width = board.height = pixels;
    const cell = pixels / (n + 1);
    ctx.translate(.68 * cell, .68 * cell);
    const fontSize = Math.max(12, Math.min(17, board.clientWidth * .22 / (n + 1)));

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = Math.round(fontSize * window.devicePixelRatio) + 'px system-ui, sans-serif';
    ctx.fillStyle = '#afc5d2';
    for (let k = 0; k < n; k++) {
      ctx.fillText(k, (k + .5) * cell, -.32 * cell);
      ctx.fillText(k, -.32 * cell, (k + .5) * cell);
    }

    ctx.scale(cell, cell);
    ctx.fillStyle = '#10273b';
    ctx.fillRect(0, 0, n, n);
    ctx.lineWidth = .014;
    ctx.strokeStyle = '#30506a';
    ctx.beginPath();
    for (let k = 0; k <= n; k++) {
      ctx.moveTo(k, 0);
      ctx.lineTo(k, n);
      ctx.moveTo(0, k);
      ctx.lineTo(n, k);
    }
    ctx.stroke();

    // [row, column] maps to Canvas [y, x]. Draw the traced paths here.
    function place(items, paint) {
      items.forEach(([r, c, value], index) => {
        ctx.save();
        ctx.translate(c + .5, r + .5);
        paint(value, index);
        ctx.restore();
      });
    }
    place(level.walls, wall);
    place(level.targets, target);
    place(level.sources, source);
    place(level.mirrors, (_, index) => mirror(faces[index]));
  }

  function select(index) {
    selected = index;
    const level = layouts[index];
    state = window.Optics.start(level);
    Array.from(choices.children).forEach((button, i) => {
      button.setAttribute('aria-pressed', String(i === index));
    });
    for (const key of ['sources', 'mirrors', 'targets', 'walls']) {
      document.getElementById(key).textContent = level[key].length;
    }
    caption();
    draw();
  }

  function caption() {
    const size = state.level.size;
    const name = selected
      ? (chinese ? '第 ' + selected + ' 关初态' : 'Level ' + selected)
      : choices.firstElementChild.textContent;
    document.getElementById('caption').textContent =
      name + ' · ' + size + ' × ' + size + ' · ' + (chinese ? '左上角' : 'Top left') + ' (0, 0)';
  }

  const labels = Array.from(document.querySelectorAll('[data-zh]'), el => [el, el.textContent]);
  function translate() {
    document.documentElement.lang = chinese ? 'zh-CN' : 'en';
    document.title = chinese ? '折光迷阵 · 起始工程' : 'Prism Relay · Starter';
    language.lang = chinese ? 'en' : 'zh-CN';
    for (const [el, english] of labels) el.textContent = chinese ? el.dataset.zh : english;
    for (const p of document.querySelectorAll('aside p')) p.hidden = p.lang !== document.documentElement.lang;
    choices.setAttribute('aria-label', chinese ? '选择要查看的静态布局' : 'Choose a layout');
    document.querySelector('dl').setAttribute('aria-label', chinese ? '格子图例与数量' : 'Legend and counts');
    for (let i = 1; i < choices.children.length; i++) {
      choices.children[i].setAttribute('aria-label', chinese ? '预览第 ' + i + ' 关' : 'Preview level ' + i);
    }
    caption();
  }

  language.addEventListener('click', () => {
    chinese = !chinese;
    translate();
  });
  choices.firstElementChild.addEventListener('click', () => select(0));
  window.LEVELS.forEach((_, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = String(index + 1).padStart(2, '0');
    button.addEventListener('click', () => select(index + 1));
    choices.appendChild(button);
  });
  window.addEventListener('resize', draw);
  select(0);
  translate();
})();
