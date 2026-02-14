// pig.js


class Pig {
  constructor(x = 6, z = 6) {
    this.x = x;
    this.z = z;
    this.y = 0.0;         
    this.yawDeg = 0.0;     

    // animation state
    this.animSpeed = 1.0;
    this.animate = true;

    // walk angles
    this.t = 0;

    this.FL_thigh = 0; this.FL_calf = 0;
    this.FR_thigh = 0; this.FR_calf = 0;
    this.BL_thigh = 0; this.BL_calf = 0;
    this.BR_thigh = 0; this.BR_calf = 0;

    this.bodyBobY = 0;

    // poke state
    this.pokeActive = false;
    this.pokeStart = 0;
    this.pokeDuration = 0.9;

    this.headNodDeg = 0;
    this.bodyTiltDeg = 0;
    this.earPinDeg = 0;

    // colors
    this.BODY_COLOR = [1.00, 0.72, 0.82, 1];
    this.LEG_COLOR  = [0.95, 0.66, 0.78, 1];
    this.CALF_COLOR = [0.90, 0.60, 0.72, 1];
    this.HOOF_COLOR = [0.25, 0.15, 0.15, 1];
  }

  triggerPoke() {
    this.pokeActive = true;
    this.pokeStart = performance.now() / 1000;
  }

  update(dtSeconds) {
    if (!dtSeconds) dtSeconds = 1 / 60;
    this.t += dtSeconds * this.animSpeed;

   
    this.headNodDeg = 0;
    this.bodyTiltDeg = 0;
    this.earPinDeg = 0;

    const now = performance.now() / 1000;

    // ---- POKE OVERRIDE ----
    if (this.pokeActive) {
      const u = (now - this.pokeStart) / this.pokeDuration;

      if (u >= 1.0) {
        this.pokeActive = false;
      } else {
        const pulse = Math.sin(u * Math.PI);

        this.headNodDeg  = -25 * pulse;
        this.bodyTiltDeg =  12 * pulse;
        this.earPinDeg   = -18 * pulse;

        this.FL_thigh =  15 * pulse; this.FL_calf = -35 * pulse;
        this.FR_thigh = -15 * pulse; this.FR_calf = -35 * pulse;
        this.BL_thigh =  10 * pulse; this.BL_calf = -25 * pulse;
        this.BR_thigh = -10 * pulse; this.BR_calf = -25 * pulse;

        this.bodyBobY = 0.03 * pulse;
        return; // skip normal walk while poking
      }
    }

    // ---- NORMAL WALK ----
    if (!this.animate) return;

    const w = 3.2 * this.animSpeed;
    const a = Math.sin(this.t * w);
    const b = Math.sin(this.t * w + Math.PI);

    const thighAmp = 28;
    const kneeMax = 42;

    const thighA = thighAmp * a;
    const thighB = thighAmp * b;

    const kneeA = -kneeMax * Math.max(0, a);
    const kneeB = -kneeMax * Math.max(0, b);

    // diagonal gait
    this.FL_thigh = thighA; this.FL_calf = kneeA;
    this.BR_thigh = thighA; this.BR_calf = kneeA;

    this.FR_thigh = thighB; this.FR_calf = kneeB;
    this.BL_thigh = thighB; this.BL_calf = kneeB;

    this.bodyBobY = 0.04 * Math.sin(this.t * w * 2.0);
  }

  // --------- internal drawing helpers (Matrix4) ---------

  _drawCube(gl, programInfo, cubeMesh, M, colorRGBA) {
    gl.uniform4f(programInfo.u_BaseColor, colorRGBA[0], colorRGBA[1], colorRGBA[2], colorRGBA[3]);
    gl.uniform1f(programInfo.u_TexColorWeight, 0.0); // solid color
    gl.uniformMatrix4fv(programInfo.u_ModelMatrix, false, M.elements);
    cubeMesh.draw();
  }

  _degToRad(d) { return d * Math.PI / 180; }

  _drawLeg(gl, programInfo, cubeMesh, parent, x, z, thighDeg, calfDeg, bodyY, kneeDir) {
    const thighLen = 0.30;
    const calfLen  = 0.26;

    // hip 
    const hip = new Matrix4(parent);
    hip.translate(x, -bodyY * 0.45, z);

    // THIGH frame
    const thighFrame = new Matrix4(hip);
    thighFrame.rotate(thighDeg, 1, 0, 0);

    // draw thigh 
    const thighDraw = new Matrix4(thighFrame);
    thighDraw.scale(0.18, thighLen, 0.18);
    thighDraw.translate(0, -0.5, 0);
    this._drawCube(gl, programInfo, cubeMesh, thighDraw, this.LEG_COLOR);

    // knee
    const knee = new Matrix4(thighFrame);
    knee.translate(0, -thighLen, 0);

    // CALF frame
    const calfFrame = new Matrix4(knee);
    calfFrame.rotate(calfDeg * kneeDir, 1, 0, 0);

    // draw calf
    const calfDraw = new Matrix4(calfFrame);
    calfDraw.scale(0.16, calfLen, 0.16);
    calfDraw.translate(0, -0.5, 0);
    this._drawCube(gl, programInfo, cubeMesh, calfDraw, this.CALF_COLOR);

    // ankle at bottom of calf
    const ankle = new Matrix4(calfFrame);
    ankle.translate(0, -calfLen, 0);

    // two-toe hoof (like your code)
    const drawToe = (side) => {
      const toe = new Matrix4(ankle);
      toe.translate(0.045 * side, 0, 0.04);
      toe.scale(0.075, 0.12, 0.18);
      toe.translate(0, -0.5, 0);
      this._drawCube(gl, programInfo, cubeMesh, toe, this.HOOF_COLOR);
    };

    drawToe( 1);
    drawToe(-1);
  }

  draw(gl, programInfo, cubeMesh, M) {
    // Root pig transform in world
    const bodyX = 1.2, bodyY = 0.75, bodyZ = 1.6;

    const root = new Matrix4();
    root.setIdentity();
    root.translate(this.x + 0.5, 1. + this.bodyBobY, this.z + 0.5);

    root.rotate(this.yawDeg, 0, 1, 0);

    // BODY (with poke tilt)
    const bodyFrame = new Matrix4(root);
    bodyFrame.rotate(this.bodyTiltDeg, 1, 0, 0);

    const bodyDraw = new Matrix4(bodyFrame);
    bodyDraw.scale(bodyX, bodyY, bodyZ);
    this._drawCube(gl, programInfo, cubeMesh, bodyDraw, this.BODY_COLOR);

    // HEAD (with poke nod)
    const head = new Matrix4(bodyFrame);
    head.translate(0, 0.25, 1.0);
    head.rotate(this.headNodDeg, 1, 0, 0);

    const headDraw = new Matrix4(head);
    headDraw.scale(0.6, 0.6, 0.6);
    this._drawCube(gl, programInfo, cubeMesh, headDraw, this.BODY_COLOR);

    // EARS 
    const drawEar = (parent, side) => {
      
      const flap = Math.sin(this.t * 2.0) * 0.25;

      const ear = new Matrix4(parent);
      ear.translate(0.30 * side, 0.22, 0.05);
      ear.translate(0, -0.11, 0);
      ear.rotate(side * 20.0, 0, 0, 1); // side tilt (z)

      
      const earX = (-0.55 + flap) + this._degToRad(this.earPinDeg);
      ear.rotate(earX * 180 / Math.PI, 1, 0, 0);

      ear.translate(0, 0.11, 0);

      const earDraw = new Matrix4(ear);
      earDraw.scale(0.16, 0.22, 0.10);
      this._drawCube(gl, programInfo, cubeMesh, earDraw, [1, 0.6, 0.7, 1]);
    };

    drawEar(head,  1);
    drawEar(head, -1);

    // SNOUT
    const snout = new Matrix4(head);
    snout.translate(0, -0.08, 0.40);

    const snoutDraw = new Matrix4(snout);
    snoutDraw.scale(0.32, 0.20, 0.22);
    this._drawCube(gl, programInfo, cubeMesh, snoutDraw, [1, 0.6, 0.75, 1]);

    // EYES
    const drawEye = (parent, side) => {
      const eye = new Matrix4(parent);
      eye.translate(0.12 * side, 0.08, 0.31);
      eye.scale(0.05, 0.05, 0.05);
      this._drawCube(gl, programInfo, cubeMesh, eye, [0.05, 0.05, 0.05, 1]);
    };
    drawEye(head,  1);
    drawEye(head, -1);

    // NOSTRILS
    const drawNostril = (parent, side) => {
      const n = new Matrix4(parent);
      n.translate(0.08 * side, 0.0, 0.10);
      n.scale(0.05, 0.05, 0.05);
      this._drawCube(gl, programInfo, cubeMesh, n, [0.1, 0.1, 0.1, 1]);
    };
    drawNostril(snout,  1);
    drawNostril(snout, -1);

    // TAIL 
    const base = new Matrix4(bodyFrame);
    base.translate(0, 0.05, -0.78);

    const wig = (this.animate && !this.pokeActive) ? Math.sin(this.t * 2) * 0.25 : 0;

    for (let i = 0; i < 12; i++) {
      const a = i * 0.6 + wig;
      const r = 0.10 + i * 0.004;

      const seg = new Matrix4(base);
      seg.translate(Math.cos(a) * r, Math.sin(a) * r, -i * 0.012);
      seg.scale(0.07, 0.07, 0.10);
      this._drawCube(gl, programInfo, cubeMesh, seg, [1, 0.5, 0.6, 1]);
    }

    // LEGS
    const LEG_X = 0.38;
    const LEG_Z = 0.58;

    // FRONT legs 
    this._drawLeg(gl, programInfo, cubeMesh, bodyFrame,  LEG_X,  LEG_Z, this.FL_thigh, this.FL_calf, bodyY, -1);
    this._drawLeg(gl, programInfo, cubeMesh, bodyFrame, -LEG_X,  LEG_Z, this.FR_thigh, this.FR_calf, bodyY, -1);

    // BACK legs 
    this._drawLeg(gl, programInfo, cubeMesh, bodyFrame,  LEG_X, -LEG_Z, this.BL_thigh, this.BL_calf, bodyY, +1);
    this._drawLeg(gl, programInfo, cubeMesh, bodyFrame, -LEG_X, -LEG_Z, this.BR_thigh, this.BR_calf, bodyY, +1);
  }
}
