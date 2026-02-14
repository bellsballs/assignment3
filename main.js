// main.js (NO cuon-utils.js needed)

let gl, canvas;
let programInfo;
let camera;
let cubeMesh;
let pig;

let storyHud;
let story = {
  active: true,
  rescued: false,
  msg: "Find the pig in the maze. Get close to rescue it!",
};

const WORLD_W = 32;
const WORLD_D = 32;
const MAX_H = 12; 
let mapH = []; // heights
let mapT = []; // texture type 0/1

let wallInstances = []; // {x,y,z, tex}
let dirtyWorld = true;

const keys = Object.create(null);

// -------------------- WebGL --------------------

function createGLContext(canvas) {
  return canvas.getContext("webgl", { antialias: true });
}

function compileShader(gl, type, source) {
  const sh = gl.createShader(type);
  gl.shaderSource(sh, source);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    const msg = gl.getShaderInfoLog(sh);
    gl.deleteShader(sh);
    throw new Error(msg);
  }
  return sh;
}

function createProgram(gl, vsrc, fsrc) {
  const vsh = compileShader(gl, gl.VERTEX_SHADER, vsrc);
  const fsh = compileShader(gl, gl.FRAGMENT_SHADER, fsrc);

  const prog = gl.createProgram();
  gl.attachShader(prog, vsh);
  gl.attachShader(prog, fsh);
  gl.linkProgram(prog);

  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    const msg = gl.getProgramInfoLog(prog);
    gl.deleteProgram(prog);
    throw new Error(msg);
  }

  gl.deleteShader(vsh);
  gl.deleteShader(fsh);
  return prog;
}

// -------------------- World building --------------------

function buildMaps() {
  mapH = [];
  mapT = [];

  for (let z = 0; z < WORLD_D; z++) {
    const rowH = [];
    const rowT = [];
    for (let x = 0; x < WORLD_W; x++) {
      const border = x === 0 || z === 0 || x === WORLD_W - 1 || z === WORLD_D - 1;

      // base height
      let h = border ? 8 : 0;

      // interior structures
      if (!border && x % 7 === 0 && z % 5 < 3) h = Math.max(h, 4);
      if (!border && z % 9 === 0 && x % 6 < 3) h = Math.max(h, 3);
      if (!border && x > 10 && x < 22 && z > 10 && z < 22 && (x + z) % 6 === 0) h = Math.max(h, 2);

      rowH.push(Math.min(h, MAX_H));
      rowT.push((x + z) % 2); // 0/1 alternation
    }
    mapH.push(rowH);
    mapT.push(rowT);
  }

  // clear spawn area
  for (let z = 26; z < 31; z++) {
    for (let x = 14; x < 19; x++) {
      mapH[z][x] = 0;
    }
  }
}

function rebuildWorldInstances() {
  wallInstances.length = 0;

  for (let z = 0; z < WORLD_D; z++) {
    for (let x = 0; x < WORLD_W; x++) {
      const h = mapH[z][x];
      if (h <= 0) continue;

      const tex = mapT[z][x];
      for (let y = 0; y < h; y++) {
        wallInstances.push({ x, y, z, tex });
      }
    }
  }

  dirtyWorld = false;
}

// -------------------- Story helpers --------------------

function distXZ(ax, az, bx, bz) {
  const dx = ax - bx;
  const dz = az - bz;
  return Math.sqrt(dx * dx + dz * dz);
}

// -------------------- App init --------------------

function main() {
  canvas = document.getElementById("webgl");
  storyHud = document.getElementById("storyHud");

  gl = createGLContext(canvas);
  if (!gl) {
    console.error("WebGL not available");
    return;
  }

  let program;
  try {
    program = createProgram(gl, VSHADER_SOURCE, FSHADER_SOURCE);
  } catch (e) {
    console.error("Shader/Program error:\n", e.message || e);
    return;
  }

  gl.useProgram(program);
  gl.program = program;

  programInfo = {
    a_Position: gl.getAttribLocation(gl.program, "a_Position"),
    a_UV: gl.getAttribLocation(gl.program, "a_UV"),

    u_ModelMatrix: gl.getUniformLocation(gl.program, "u_ModelMatrix"),
    u_ViewMatrix: gl.getUniformLocation(gl.program, "u_ViewMatrix"),
    u_ProjectionMatrix: gl.getUniformLocation(gl.program, "u_ProjectionMatrix"),

    u_BaseColor: gl.getUniformLocation(gl.program, "u_BaseColor"),
    u_TexColorWeight: gl.getUniformLocation(gl.program, "u_TexColorWeight"),
    u_WhichTex: gl.getUniformLocation(gl.program, "u_WhichTex"),

    u_Sampler0: gl.getUniformLocation(gl.program, "u_Sampler0"),
    u_Sampler1: gl.getUniformLocation(gl.program, "u_Sampler1"),
    u_Sampler2: gl.getUniformLocation(gl.program, "u_Sampler2"),
  };

  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);

  camera = new Camera(canvas);
  cubeMesh = new CubeMesh(gl);

  buildMaps();

 pig = new Pig(2, 2);

  pig.yawDeg = 180;

  //  pig cell isn't a wall
  mapH[pig.z][pig.x] = 0;
  dirtyWorld = true;

  initInput();
  initTextures(() => requestAnimationFrame(tick));
}

// -------------------- Textures --------------------

function initTextures(onDone) {
  const texFiles = [
    { unit: 0, uniform: programInfo.u_Sampler0, url: "assets/wall.png" },
    { unit: 1, uniform: programInfo.u_Sampler1, url: "assets/ground.png" },
    { unit: 2, uniform: programInfo.u_Sampler2, url: "assets/altwall.png" },
  ];

  let remaining = texFiles.length;

  texFiles.forEach((t) => {
    const tex = gl.createTexture();
    const img = new Image();

    img.onload = () => {
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);

      gl.activeTexture(gl.TEXTURE0 + t.unit);
      gl.bindTexture(gl.TEXTURE_2D, tex);

      // NPOT safe settings
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);

      gl.uniform1i(t.uniform, t.unit);

      remaining--;
      if (remaining === 0) onDone();
    };

    img.onerror = () => console.error("Failed to load texture:", t.url);
    img.src = t.url;
  });
}

// -------------------- Input --------------------

function initInput() {
  document.addEventListener("keydown", (e) => (keys[e.key.toLowerCase()] = true));
  document.addEventListener("keyup", (e) => (keys[e.key.toLowerCase()] = false));

  // Pointer lock for mouse look
  canvas.addEventListener("click", () => canvas.requestPointerLock?.());

  document.addEventListener("mousemove", (e) => {
    if (document.pointerLockElement !== canvas) return;
    const sensitivity = 0.12;
    camera.rotateYaw(e.movementX * sensitivity);
    camera.rotatePitch(-e.movementY * sensitivity);
  });

  // Minecraft add/remove
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());
  canvas.addEventListener("mousedown", (e) => {
    if (document.pointerLockElement !== canvas) return;
    if (e.button === 0) removeBlockInFront();
    if (e.button === 2) addBlockInFront();
  });

  // Story: press F once you found pig
  document.addEventListener("keydown", (e) => {
    if (e.key.toLowerCase() === "f" && story.rescued && story.active) {
      pig.x = 16;
      pig.z = 28;
      mapH[pig.z][pig.x] = 0;
      dirtyWorld = true;

      story.active = false;
      story.msg = "Pig rescued. Mission complete!";
      pig.triggerPoke?.();
    }
  });
}

// -------------------- Loop --------------------

function tick() {
  update();
  render();
  requestAnimationFrame(tick);
}

function update() {
  const moveSpeed = 0.25;

  let dx = 0,
    dz = 0;

  if (keys["w"] || keys["s"] || keys["a"] || keys["d"]) {
    const f = camera.getForwardFlat();
    const fx = f.elements[0];
    const fz = f.elements[2];

    const rx = -fz;
    const rz = fx;

    if (keys["w"]) {
      dx += fx * moveSpeed;
      dz += fz * moveSpeed;
    }
    if (keys["s"]) {
      dx -= fx * moveSpeed;
      dz -= fz * moveSpeed;
    }
    if (keys["d"]) {
      dx += rx * moveSpeed;
      dz += rz * moveSpeed;
    }
    if (keys["a"]) {
      dx -= rx * moveSpeed;
      dz -= rz * moveSpeed;
    }

    tryMove(dx, dz);
  }

  // Q/E turning
  if (keys["q"]) camera.panLeft(2.5);
  if (keys["e"]) camera.panRight(2.5);

  // Story proximity trigger
  if (story.active && !story.rescued) {
    const ex = camera.eye.elements[0];
    const ez = camera.eye.elements[2];
    const d = distXZ(ex, ez, pig.x + 0.5, pig.z + 0.5);

    if (d < 1.4) {
      story.rescued = true;
      story.msg = "You found the pig! Press F to bring it to the pen!";
      pig.triggerPoke?.();
    }
  }
}

// -------------------- Render --------------------

function render() {
  if (dirtyWorld) rebuildWorldInstances();

  const time = performance.now() * 0.001;
  const sky = 0.5 + 0.5 * Math.sin(time);

  gl.clearColor(0.2 * sky, 0.4 * sky, 0.8 * sky, 1);

  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

  camera.updateView();
  gl.uniformMatrix4fv(programInfo.u_ViewMatrix, false, camera.viewMatrix.elements);
  gl.uniformMatrix4fv(programInfo.u_ProjectionMatrix, false, camera.projectionMatrix.elements);

  cubeMesh.bind(programInfo);

  const M = new Matrix4();

  // SKYBOX (animated day/night)
  const t = performance.now() * 0.0015;      
  const k = 0.5 + 0.5 * Math.sin(t);          

  // night -> day blend
  const r = 0.05 + 0.45 * k;
  const g = 0.08 + 0.60 * k;
  const b = 0.15 + 0.85 * k;

  gl.uniform4f(programInfo.u_BaseColor, r, g, b, 1.0);
  gl.uniform1f(programInfo.u_TexColorWeight, 0.0);
  gl.uniform1i(programInfo.u_WhichTex, 0);


  gl.disable(gl.CULL_FACE);
  M.setIdentity();
  M.translate(WORLD_W / 2, 2, WORLD_D / 2);
  M.scale(200, 200, 200);
  gl.uniformMatrix4fv(programInfo.u_ModelMatrix, false, M.elements);
  cubeMesh.draw();
  gl.enable(gl.CULL_FACE);

  // GROUND
  gl.uniform4f(programInfo.u_BaseColor, 1, 1, 1, 1);
  gl.uniform1f(programInfo.u_TexColorWeight, 1.0);
  gl.uniform1i(programInfo.u_WhichTex, 1);

  M.setIdentity();
  M.translate(WORLD_W / 2, -0.51, WORLD_D / 2);
  M.scale(WORLD_W, 1, WORLD_D);
  gl.uniformMatrix4fv(programInfo.u_ModelMatrix, false, M.elements);
  cubeMesh.draw();

  // WALLS
  for (let i = 0; i < wallInstances.length; i++) {
    const inst = wallInstances[i];
    gl.uniform1f(programInfo.u_TexColorWeight, 1.0);
    gl.uniform4f(programInfo.u_BaseColor, 1, 1, 1, 1);
    gl.uniform1i(programInfo.u_WhichTex, inst.tex === 0 ? 0 : 2);

    M.setIdentity();
    M.translate(inst.x + 0.5, inst.y + 0.0, inst.z + 0.5);
    gl.uniformMatrix4fv(programInfo.u_ModelMatrix, false, M.elements);
    cubeMesh.draw();
  }

  // PIG
  pig.update(0);
  pig.draw(gl, programInfo, cubeMesh, M);

  // HUD
  if (storyHud) storyHud.textContent = story.msg;
}

// -------------------- Minecraft add/remove --------------------

function getCellInFront() {
  const f = camera.getForwardFlat();
  const eye = camera.eye.elements;

  const lookDist = 1.1;
  const fx = eye[0] + f.elements[0] * lookDist;
  const fz = eye[2] + f.elements[2] * lookDist;

  const cx = Math.floor(fx);
  const cz = Math.floor(fz);

  if (cx < 0 || cx >= WORLD_W || cz < 0 || cz >= WORLD_D) return null;
  return { x: cx, z: cz };
}

function removeBlockInFront() {
  const cell = getCellInFront();
  if (!cell) return;
  const cur = mapH[cell.z][cell.x];
  if (cur <= 0) return;
  mapH[cell.z][cell.x] = cur - 1;
  dirtyWorld = true;
}

function addBlockInFront() {
  const cell = getCellInFront();
  if (!cell) return;
  const cur = mapH[cell.z][cell.x];
  if (cur >= MAX_H) return;
  mapH[cell.z][cell.x] = cur + 1;
  dirtyWorld = true;
}

// -------------------- Collision --------------------

function isSolidAt(x, z) {
  const cx = Math.floor(x);
  const cz = Math.floor(z);

  if (cx < 0 || cx >= WORLD_W || cz < 0 || cz >= WORLD_D) return true;

  const h = mapH[cz][cx];

  const eyeY = camera.eye.elements[1];
  const playerHeight = 1.7;
  const feetY = eyeY - playerHeight;

  return h > 0 && feetY < h;
}

function tryMove(dx, dz) {
  const r = 0.20;

  const ex = camera.eye.elements[0];
  const ez = camera.eye.elements[2];

  const nx = ex + dx;
  const blockedX =
    isSolidAt(nx + r, ez) ||
    isSolidAt(nx - r, ez) ||
    isSolidAt(nx, ez + r) ||
    isSolidAt(nx, ez - r);

  if (!blockedX) camera.eye.elements[0] = nx;

  const nz = camera.eye.elements[2] + dz;
  const cx = camera.eye.elements[0];

  const blockedZ =
    isSolidAt(cx + r, nz) ||
    isSolidAt(cx - r, nz) ||
    isSolidAt(cx, nz + r) ||
    isSolidAt(cx, nz - r);

  if (!blockedZ) camera.eye.elements[2] = nz;

  camera.recomputeAtFromAngles();
}

// Start
main();
