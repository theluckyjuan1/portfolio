const patterns = [
  ['Chromatic Mosaic C', 'Pattern_C_Close_Outlet.svg', 'Larger rounded chambers feed a lower collector. C had the strongest downhill and uphill geometric accessibility among the six supplied drawings in the project audit.'],
  ['Chromatic Mosaic D', 'Pattern_D_Close_Outlet.svg', 'This alternate mosaic studies a different chamber layout with the outlet kept close. The review proposed retaining the lower collector while connecting more chamber high points.'],
  ['Fine Dahlia E', 'Pattern_E_Close_Outlet.svg', 'Concentric petals concentrate detail toward the center. Narrow connections between petals raised concerns about flow resistance and air evacuation.'],
  ['Fine Dahlia F', 'Pattern_F_15deg.svg', 'A 15-degree local petal twist revises the floral geometry. The design study retained the twist and proposed widening selected connections for better flow.'],
  ['Optic A', 'Optic_Front_Hydraulic.svg', 'The front layer uses a curved cellular grid. The hydraulic review proposed adding upper links between selected chambers to give air a clearer route to the outlet.'],
  ['Optic B', 'Optic_Back_Hydraulic.svg', 'The companion layer changes the geometry seen through the front. The review identified more restricted connections in this layer that could benefit from widening.']
];
const select = document.querySelector('#pattern');
const drawing = document.querySelector('#pattern-image');
const fillButton = document.querySelector('#fill-pattern');
const resetButton = document.querySelector('#reset-fill');
let fillFrame;
const contoursByFile = new Map();

patterns.forEach(([name], index) => select.add(new Option(name, index)));

function getContours(file) {
  if (!contoursByFile.has(file)) {
    contoursByFile.set(file, patternContours[file].map(data => new Path2D(data)));
  }
  return contoursByFile.get(file);
}

function renderPlan(target, file) {
  const plan = target.getContext('2d');
  const scale = Math.min(target.width, target.height) * .84 / 200;
  const size = 200 * scale;
  plan.resetTransform();
  plan.clearRect(0, 0, target.width, target.height);
  plan.setTransform(scale, 0, 0, scale, (target.width - size) / 2, (target.height - size) / 2);
  plan.fillStyle = '#268895';
  plan.strokeStyle = '#194b52';
  plan.lineWidth = .45;
  getContours(file).forEach(path => {
    plan.fill(path, 'evenodd');
    plan.stroke(path);
  });
}

function fillPattern() {
  resetFill();
  const context = drawing.getContext('2d');
  const width = drawing.width, height = drawing.height;
  const size = Math.min(width, height) * .84;
  const left = (width - size) / 2, top = (height - size) / 2;
  const image = context.getImageData(0, 0, width, height);
  const pixels = image.data;
  const queue = new Int32Array(width * height);
  const distance = new Int32Array(width * height);
  distance.fill(-1);
  let head = 0, tail = 0;
  const minX = Math.ceil(left + 1), maxX = Math.floor(left + size - 1);
  const minY = Math.ceil(top + 1), maxY = Math.floor(top + size - 1);

  function visit(x, y, depth) {
    if (x < minX || x > maxX || y < minY || y > maxY) return;
    const index = y * width + x;
    if (distance[index] !== -1 || pixels[index * 4 + 3] !== 0) return;
    distance[index] = depth;
    queue[tail++] = index;
  }

  // Seed the opening at the bottom-left port.
  for (let x = Math.ceil(left + size * .07); x <= left + size * .16; x++) visit(x, maxY, 0);
  while (head < tail) {
    const index = queue[head++];
    const x = index % width, y = Math.floor(index / width);
    const depth = distance[index] + 1;
    visit(x - 1, y, depth);
    visit(x + 1, y, depth);
    visit(x, y - 1, depth);
    visit(x, y + 1, depth);
  }
  if (!tail) return;
  const lastDepth = distance[queue[tail - 1]];
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let cursor = 0;
  const start = performance.now();
  function animate(now) {
    const depth = lastDepth * (reducedMotion ? 1 : Math.min(1, (now - start) / 7000));
    while (cursor < tail && distance[queue[cursor]] <= depth) {
      pixels.set([50, 166, 236, 255], queue[cursor++] * 4);
    }
    context.putImageData(image, 0, 0);
    if (cursor < tail) fillFrame = requestAnimationFrame(animate);
  }
  fillFrame = requestAnimationFrame(animate);
}

function resetFill() {
  cancelAnimationFrame(fillFrame);
  renderPlan(drawing, patterns[select.value][1]);
}

function updatePattern() {
  const [name, file, note] = patterns[select.value];
  resetFill();
  drawing.setAttribute('aria-label', name + ' acrylic channel plan');
  document.querySelector('#pattern-name').textContent = name;
  document.querySelector('#pattern-note').textContent = note;
  libraryButtons.forEach((button, index) => {
    button.setAttribute('aria-pressed', String(index === select.selectedIndex));
  });
}
select.addEventListener('change', updatePattern);
fillButton.addEventListener('click', fillPattern);
resetButton.addEventListener('click', resetFill);

const library = document.querySelector('#pattern-library');
const libraryButtons = patterns.map(([name, file], index) => {
  const item = document.createElement('li');
  const button = document.createElement('button');
  const thumbnail = document.createElement('canvas');
  const label = document.createElement('span');
  thumbnail.width = 200;
  thumbnail.height = 200;
  thumbnail.setAttribute('aria-hidden', 'true');
  renderPlan(thumbnail, file);
  label.textContent = name;
  button.type = 'button';
  button.append(thumbnail, label);
  button.addEventListener('click', () => {
    select.value = index;
    updatePattern();
    select.focus();
  });
  item.append(button);
  library.append(item);
  return button;
});
updatePattern();

const photos = [
  ['hero', 'Solar Flow exhibit'],
  ['fluid-detail', 'Colored fluid in the acrylic channels'],
  ['installation', 'Tabletop installation'],
  ['hardware', 'Prototype hardware'],
  ['test-setup', 'Flow test setup'],
  ['electronics-bench', 'Control electronics on the workbench'],
  ['fluid-connection', 'Panel fluid connection'],
  ['laser-cut-preparation', 'Laser-cut preparation'],
  ['cut-patterns', 'Cut acrylic patterns'],
  ['acrylic-pattern-study', 'Acrylic pattern study']
];
const gallery = document.querySelector('#photos');
const photoDialog = document.querySelector('#photo-dialog');
photos.forEach(([slug, caption], index) => {
  const file = 'assets/photos/' + String(index + 1).padStart(2, '0') + '-solar-flow-' + slug + '.jpg';
  const button = document.createElement('button');
  const image = document.createElement('img');
  const label = document.createElement('span');
  image.src = file;
  image.alt = '';
  image.loading = 'lazy';
  label.textContent = caption;
  button.append(image, label);
  gallery.append(button);
  button.addEventListener('click', () => {
    const full = photoDialog.querySelector('img');
    full.src = file;
    full.alt = caption;
    photoDialog.querySelector('p').textContent = caption;
    photoDialog.showModal();
  });
});

document.querySelectorAll('.photo-strip').forEach(strip => {
  const controls = strip.previousElementSibling;
  const [previous, next] = controls.querySelectorAll('button');
  function updateControls() {
    const maxScroll = strip.scrollWidth - strip.clientWidth;
    previous.disabled = strip.scrollLeft < 2;
    next.disabled = strip.scrollLeft >= maxScroll - 2;
    controls.hidden = maxScroll < 2;
  }

  controls.addEventListener('click', event => {
    const button = event.target.closest('button[data-photo-step]');
    if (!button) return;
    const width = strip.firstElementChild.getBoundingClientRect().width;
    const gap = parseFloat(getComputedStyle(strip).columnGap);
    strip.scrollBy({
      left: Number(button.dataset.photoStep) * (width + gap),
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
    });
  });
  strip.addEventListener('scroll', updateControls, { passive: true });
  new ResizeObserver(updateControls).observe(strip);
  updateControls();
});
