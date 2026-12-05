const canvas = document.querySelector("#field");
const ctx = canvas.getContext("2d");
const projects = Array.from(document.querySelectorAll(".project"));
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let light = { x: .73, y: .32 };
let target = { ...light };
let frame;

function shape(points, fill) {
  ctx.beginPath();
  points.forEach(([x,y], i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function draw() {
  const width = canvas.clientWidth, height = canvas.clientHeight;
  if (!width || !height) return;
  const scale = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  ctx.setTransform(scale,0,0,scale,0,0);
  const lx = light.x * width, ly = light.y * height;
  for (const [index, project] of projects.entries()) {
    project.style.setProperty("--facet-x", ((.5 - light.x) * 44) + "px");
    project.style.setProperty("--facet-y", (12 + (.5 - light.y) * 19) + "px");
    project.style.setProperty("--drift", reducedMotion.matches ? "0px" : ((light.y - .5) * (index ? -24 : 24)) + "px");
  }
  const wash = ctx.createRadialGradient(lx,ly,0,lx,ly,Math.max(width,height)*.75);
  wash.addColorStop(0,"#164b57");
  wash.addColorStop(.35,"#122e4b");
  wash.addColorStop(1,"#061223");
  ctx.fillStyle = wash;
  ctx.fillRect(0,0,width,height);

  const step = Math.max(36, Math.min(76, width / 19));
  for (let row = -1; row < height / step + 2; row++) {
    for (let col = -1; col < width / step + 2; col++) {
      const baseX = col * step + (row % 2) * step / 2;
      const baseY = row * step;
      const direction = (baseX - lx) / (step * 2.5) + (baseY - ly) / (step * 4);
      const influence = Math.exp(-Math.hypot(baseX-lx,baseY-ly) / (step * 8));
      const motion = reducedMotion.matches ? 0 : 1;
      const x = baseX + motion * ((.5-light.x)*step*.46 + Math.sin(direction)*step*.32*influence);
      const center = height * (.5 + .15 * Math.sin(x / width * Math.PI * 2 - .5));
      const y = baseY + Math.sin(col * .5) * step * .25
        + motion * ((.5-light.y)*step*.55 + Math.cos(direction)*step*.52*influence);
      const band = Math.exp(-Math.pow((y - center) / (height * .28), 2));
      if (band < .12) continue;
      const distance = Math.hypot(lx-x,ly-y);
      const glow = Math.exp(-distance / (step * 3.8));
      const fold = .28 + .39 * glow + .18 * Math.sin(col*.75 + row*.7);
      const side = step * (.23 + band * .28);
      const lift = side * fold;
      const heading = (row + col) % 2 ? 1 : -1;
      const top = [x,y-side], tip = [x+heading*side,y], bottom = [x,y+side];
      const ridge = [x-heading*lift,y-lift*.22];
      const reach = step * (.32 + fold * .73);
      const shadowX = (x - lx) / Math.max(step, distance) * reach;
      const shadowY = (y - ly) / Math.max(step, distance) * reach + step * .13;
      const farEdge = [ridge[0] + shadowX, ridge[1] + shadowY];
      const shadow = ctx.createLinearGradient(ridge[0], ridge[1], ...farEdge);
      shadow.addColorStop(0, "rgba(0, 4, 14, .94)");
      shadow.addColorStop(.72, "rgba(0, 5, 17, .78)");
      shadow.addColorStop(1, "rgba(1, 10, 23, .28)");
      shape([top, farEdge, bottom, tip], shadow);
      const hue = 225 - 55 * glow;
      const tone = 22 + 48*glow + 13*band;
      shape([top,bottom,ridge], `hsl(${hue} 63% ${tone}%)`);
      shape([top,tip,bottom], `hsl(${hue+10} 52% ${tone*.57}%)`);
      shape([top,tip,ridge], `hsl(${hue+9} 82% ${Math.min(94,tone+14)}%)`);
      shape([tip,bottom,ridge], `hsl(${hue+8} 63% ${tone*.78}%)`);
    }
  }
}

function setLight(x,y) {
  target = {x: Math.max(0,Math.min(1,x)), y: Math.max(0,Math.min(1,y))};
  if (reducedMotion.matches) {
    light = { ...target };
    draw();
    return;
  }
  if (frame === undefined) frame = requestAnimationFrame(flow);
}

function flow() {
  frame = undefined;
  const dx = target.x - light.x, dy = target.y - light.y;
  if (Math.hypot(dx,dy) < .001) {
    light = { ...target };
    draw();
    return;
  }
  light.x += dx * .15;
  light.y += dy * .15;
  draw();
  frame = requestAnimationFrame(flow);
}

function point(event) {
  const bounds = canvas.getBoundingClientRect();
  setLight((event.clientX-bounds.left)/bounds.width,(event.clientY-bounds.top)/bounds.height);
}
window.addEventListener("pointermove", (event) => {
  if (event.pointerType === "mouse" && !reducedMotion.matches) point(event);
});
canvas.addEventListener("pointerdown", point);
canvas.addEventListener("keydown", (event) => {
  const step = {ArrowLeft:[-.06,0],ArrowRight:[.06,0],ArrowUp:[0,-.06],ArrowDown:[0,.06]}[event.key];
  if (!step) return;
  event.preventDefault();
  setLight(target.x+step[0],target.y+step[1]);
});
new ResizeObserver(draw).observe(canvas);
draw();

for (const project of projects) {
  const image = project.querySelector(".project-image");
  project.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse" || reducedMotion.matches) return;
    const bounds = image.getBoundingClientRect();
    const x = Math.max(0,Math.min(1,(event.clientX - bounds.left) / bounds.width));
    const y = Math.max(0,Math.min(1,(event.clientY - bounds.top) / bounds.height));
    project.style.setProperty("--photo-x", x * 100 + "%");
    project.style.setProperty("--photo-y", y * 100 + "%");
    project.style.setProperty("--photo-dx", (.5 - x) * 9 + "px");
    project.style.setProperty("--photo-dy", (.5 - y) * 9 + "px");
  });
  project.addEventListener("pointerleave", () => {
    project.style.removeProperty("--photo-dx");
    project.style.removeProperty("--photo-dy");
  });
}
