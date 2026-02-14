class Cube {
  constructor(gl) {
    this.gl = gl;
    this.modelMatrix = new Matrix4();

    this.vertices = new Float32Array([
      // Front (z+)
      -0.5,-0.5, 0.5,  0,0,   0.5,-0.5, 0.5,  1,0,   0.5, 0.5, 0.5,  1,1,
      -0.5,-0.5, 0.5,  0,0,   0.5, 0.5, 0.5,  1,1,  -0.5, 0.5, 0.5,  0,1,
      // Back (z-)
      -0.5,-0.5,-0.5,  1,0,  -0.5, 0.5,-0.5,  1,1,   0.5, 0.5,-0.5,  0,1,
      -0.5,-0.5,-0.5,  1,0,   0.5, 0.5,-0.5,  0,1,   0.5,-0.5,-0.5,  0,0,
      // Left (x-)
      -0.5,-0.5,-0.5,  0,0,  -0.5,-0.5, 0.5,  1,0,  -0.5, 0.5, 0.5,  1,1,
      -0.5,-0.5,-0.5,  0,0,  -0.5, 0.5, 0.5,  1,1,  -0.5, 0.5,-0.5,  0,1,
      // Right (x+)
       0.5,-0.5,-0.5,  1,0,   0.5, 0.5, 0.5,  0,1,   0.5,-0.5, 0.5,  0,0,
       0.5,-0.5,-0.5,  1,0,   0.5, 0.5,-0.5,  1,1,   0.5, 0.5, 0.5,  0,1,
      // Top (y+)
      -0.5, 0.5,-0.5,  0,0,  -0.5, 0.5, 0.5,  0,1,   0.5, 0.5, 0.5,  1,1,
      -0.5, 0.5,-0.5,  0,0,   0.5, 0.5, 0.5,  1,1,   0.5, 0.5,-0.5,  1,0,
      // Bottom (y-)
      -0.5,-0.5,-0.5,  0,0,   0.5,-0.5, 0.5,  1,1,  -0.5,-0.5, 0.5,  0,1,
      -0.5,-0.5,-0.5,  0,0,   0.5,-0.5,-0.5,  1,0,   0.5,-0.5, 0.5,  1,1,
    ]);

    this.vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
    gl.bufferData(gl.ARRAY_BUFFER, this.vertices, gl.STATIC_DRAW);
  }

  setIdentity() { this.modelMatrix.setIdentity(); return this; }
  translate(x,y,z) { this.modelMatrix.translate(x,y,z); return this; }
  scale(x,y,z) { this.modelMatrix.scale(x,y,z); return this; }
  rotate(a,x,y,z) { this.modelMatrix.rotate(a,x,y,z); return this; }

  draw(programInfo) {
    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);

    const FSIZE = this.vertices.BYTES_PER_ELEMENT;

    gl.vertexAttribPointer(programInfo.a_Position, 3, gl.FLOAT, false, FSIZE * 5, 0);
    gl.enableVertexAttribArray(programInfo.a_Position);

    gl.vertexAttribPointer(programInfo.a_UV, 2, gl.FLOAT, false, FSIZE * 5, FSIZE * 3);
    gl.enableVertexAttribArray(programInfo.a_UV);

    gl.uniformMatrix4fv(programInfo.u_ModelMatrix, false, this.modelMatrix.elements);
    gl.drawArrays(gl.TRIANGLES, 0, 36);
  }
}
