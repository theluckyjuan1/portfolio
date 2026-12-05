const patterns = [
  ['Optic Front', 'Optic_Front_Hydraulic.svg', 'The front layer uses a curved cellular grid. The hydraulic review proposed adding upper links between selected chambers to give air a clearer route to the outlet.'],
  ['Optic Back', 'Optic_Back_Hydraulic.svg', 'The companion layer changes the geometry seen through the front. The review identified more restricted connections in this layer that could benefit from widening.'],
  ['Chromatic Mosaic C', 'Pattern_C_Close_Outlet.svg', 'Larger rounded chambers feed a lower collector. C had the strongest downhill and uphill geometric accessibility among the six supplied drawings in the project audit.'],
  ['Chromatic Mosaic D', 'Pattern_D_Close_Outlet.svg', 'This alternate mosaic studies a different chamber layout with the outlet kept close. The review proposed retaining the lower collector while connecting more chamber high points.'],
  ['Fine Dahlia E', 'Pattern_E_Close_Outlet.svg', 'Concentric petals concentrate detail toward the center. Narrow connections between petals raised concerns about flow resistance and air evacuation.'],
  ['Fine Dahlia F', 'Pattern_F_15deg.svg', 'A 15-degree local petal twist revises the floral geometry. The design study retained the twist and proposed widening selected connections for better flow.']
];
const select = document.querySelector('#pattern');
const drawing = document.querySelector('#pattern-image');
const view = document.querySelector('#view');
const canvas = document.querySelector('#pattern-model');
const angle = document.querySelector('#angle');
const tiltControl = document.querySelector('#tilt');
const rotation = document.querySelector('#rotation');
const context = canvas.getContext('2d');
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

function renderRelief(file) {
  try {
    const contours = getContours(file);
    const radians = Number(angle.value) * Math.PI / 180;
    const scale = 1.75;
    const cos = Math.cos(radians) * scale;
    const sin = Math.sin(radians) * scale;
    const tilt = Math.sin(Number(tiltControl.value) * Math.PI / 180);
    context.resetTransform();
    context.clearRect(0, 0, canvas.width, canvas.height);
    // Project identical cross-sections at successive heights to show the acrylic edge.
    for (let depth = 19; depth >= 0; depth--) {
      context.setTransform(cos, sin * tilt, -sin, cos * tilt,
        320 - 100 * (cos - sin), 265 - 100 * (sin + cos) * tilt + depth);
      context.fillStyle = depth === 0 ? '#268895' : '#185764';
      context.strokeStyle = '#194b52';
      context.lineWidth = .45;
      contours.forEach(path => {
        context.fill(path, 'evenodd');
        if (depth === 0) context.stroke(path);
      });
    }
  } catch {
    context.resetTransform();
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = '#194b52';
    context.font = '20px system-ui';
    context.fillText('Relief unavailable. Switch to the plan view.', 32, 280);
  }
}

function updatePattern() {
  const [name, file, note] = patterns[select.value];
  renderPlan(drawing, file);
  drawing.setAttribute('aria-label', name + ' acrylic channel plan');
  document.querySelector('#pattern-name').textContent = name;
  document.querySelector('#pattern-note').textContent = note;
  libraryButtons.forEach((button, index) => {
    button.setAttribute('aria-pressed', String(index === select.selectedIndex));
  });
  if (!canvas.hidden) renderRelief(file);
}
select.addEventListener('change', updatePattern);
view.addEventListener('click', () => {
  const showRelief = canvas.hidden;
  canvas.hidden = !showRelief;
  rotation.hidden = !showRelief;
  drawing.hidden = showRelief;
  view.setAttribute('aria-pressed', String(showRelief));
  view.textContent = showRelief ? 'Show plan view' : 'Show 3D preview';
  if (showRelief) renderRelief(patterns[select.value][1]);
});
function updateView() {
  renderRelief(patterns[select.value][1]);
}

angle.addEventListener('input', updateView);
tiltControl.addEventListener('input', updateView);
document.querySelector('#reset-view').addEventListener('click', () => {
  angle.value = angle.defaultValue;
  tiltControl.value = tiltControl.defaultValue;
  updateView();
});

let dragStart;
canvas.addEventListener('pointerdown', event => {
  if (dragStart || event.button !== 0) return;
  canvas.setPointerCapture(event.pointerId);
  dragStart = { id: event.pointerId, x: event.clientX, y: event.clientY,
    angle: Number(angle.value), tilt: Number(tiltControl.value) };
});
canvas.addEventListener('pointermove', event => {
  if (dragStart?.id !== event.pointerId) return;
  const nextAngle = dragStart.angle + (event.clientX - dragStart.x) * .8;
  angle.value = ((nextAngle + 180) % 360 + 360) % 360 - 180;
  tiltControl.value = dragStart.tilt - (event.clientY - dragStart.y) * .55;
  updateView();
});
canvas.addEventListener('lostpointercapture', event => {
  if (dragStart?.id === event.pointerId) dragStart = undefined;
});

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
