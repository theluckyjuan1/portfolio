const canvas = document.querySelector("#mesh");
const context = canvas.getContext("2d");
const selector = document.querySelector("#geometry");
let triangles;
let pitch = -0.48;
let yaw = 0.68;
let frame;
let pointer;

async function decode(encoded) {
  const raw = atob(encoded);
  const compressed = Uint8Array.from(raw, (char) => char.charCodeAt(0));
  const stream = new Blob([compressed]).stream().pipeThrough(new DecompressionStream("gzip"));
  const buffer = await new Response(stream).arrayBuffer();
  const view = new DataView(buffer);
  const vertexCount = view.getUint32(0, true);
  const faceCount = view.getUint32(4, true);
  const faceOffset = 8 + vertexCount * 12;
  const vertices = new Float32Array(buffer, 8, vertexCount * 3);
  const faces = new Uint32Array(buffer, faceOffset, faceCount * 4);
  const result = new Float32Array(faceCount * 18);
  let offset = 0;

  function addVertex(index) {
    const i = index * 3;
    result[offset++] = vertices[i] / 60;
    result[offset++] = (vertices[i + 2] - 30) / 60;
    result[offset++] = -vertices[i + 1] / 60;
  }

  for (let i = 0; i < faces.length; i += 4) {
    addVertex(faces[i]);
    addVertex(faces[i + 1]);
    addVertex(faces[i + 2]);
    if (faces[i + 2] !== faces[i + 3]) {
      addVertex(faces[i]);
      addVertex(faces[i + 2]);
      addVertex(faces[i + 3]);
    }
  }
  return result.subarray(0, offset);
}

function draw() {
  if (!triangles) return;
  const ratio = Math.min(devicePixelRatio || 1, 2);
  const width = Math.round(canvas.clientWidth * ratio);
  const height = Math.round(canvas.clientHeight * ratio);
  if (!width || !height) return;
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  context.clearRect(0, 0, width, height);
  const size = Math.min(width, height) * .53;
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const cp = Math.cos(pitch), sp = Math.sin(pitch);
  const projected = new Float32Array(triangles.length);
  for (let i = 0; i < triangles.length; i += 3) {
    const x = triangles[i], y = triangles[i + 1], z = triangles[i + 2];
    const u = x * cy + z * sy;
    const w = z * cy - x * sy;
    projected[i] = u;
    projected[i + 1] = y * cp - w * sp;
    projected[i + 2] = y * sp + w * cp;
  }
  const depth = (i) => projected[i + 2] + projected[i + 5] + projected[i + 8];
  const faces = Array.from({length: triangles.length / 9}, (_, i) => i * 9);
  faces.sort((a, b) => depth(a) - depth(b));
  for (const i of faces) {
    const ax = projected[i + 3] - projected[i];
    const ay = projected[i + 4] - projected[i + 1];
    const az = projected[i + 5] - projected[i + 2];
    const bx = projected[i + 6] - projected[i];
    const by = projected[i + 7] - projected[i + 1];
    const bz = projected[i + 8] - projected[i + 2];
    const nx = ay * bz - az * by;
    const ny = az * bx - ax * bz;
    const nz = ax * by - ay * bx;
    const length = Math.hypot(nx, ny, nz);
    if (!length) continue;
    const light = Math.abs((-.35 * nx + .45 * ny + .8 * nz) / length);
    const color = 'hsl(34 59% ' + (32 + 42 * light) + '%)';
    context.fillStyle = color;
    context.strokeStyle = color;
    context.lineWidth = .65;
    context.beginPath();
    context.moveTo(width / 2 + size * projected[i], height / 2 - size * projected[i + 1]);
    context.lineTo(width / 2 + size * projected[i + 3], height / 2 - size * projected[i + 4]);
    context.lineTo(width / 2 + size * projected[i + 6], height / 2 - size * projected[i + 7]);
    context.closePath();
    context.fill();
    context.stroke();
  }
}

function scheduleDraw() {
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(draw);
}

function resetView() {
  pitch = -.48;
  yaw = .68;
  scheduleDraw();
}

for (const model of chladniModels) selector.add(new Option(model.name, model.name));
const notice = document.querySelector("#model-status");
let selection = 0;

async function selectModel() {
  const request = ++selection;
  const name = selector.value;
  notice.textContent = "Loading " + name + "…";
  try {
    const model = chladniModels.find((entry) => entry.name === name);
    const mesh = await decode(model.data);
    if (request !== selection) return;
    triangles = mesh;
    notice.textContent = name + " loaded.";
    resetView();
  } catch (error) {
    if (request !== selection) return;
    notice.textContent = "Could not load " + name + ".";
    console.error(error);
  }
}
selector.addEventListener("change", selectModel);
document.querySelector("#reset").addEventListener("click", resetView);
canvas.addEventListener("pointerdown", (event) => {
  if (pointer || event.button !== 0) return;
  pointer = {id: event.pointerId, x: event.clientX, y: event.clientY};
  canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener("pointermove", (event) => {
  if (pointer?.id !== event.pointerId) return;
  yaw += (event.clientX - pointer.x) * .013;
  pitch += (event.clientY - pointer.y) * .013;
  pointer.x = event.clientX;
  pointer.y = event.clientY;
  scheduleDraw();
});
canvas.addEventListener("lostpointercapture", (event) => {
  if (pointer?.id === event.pointerId) pointer = null;
});
canvas.addEventListener("keydown", (event) => {
  const rotation = {ArrowLeft: [-.14, 0], ArrowRight: [.14, 0], ArrowUp: [0, -.14], ArrowDown: [0, .14]}[event.key];
  if (!rotation) return;
  event.preventDefault();
  yaw += rotation[0];
  pitch += rotation[1];
  scheduleDraw();
});
selectModel();
new ResizeObserver(scheduleDraw).observe(canvas);

