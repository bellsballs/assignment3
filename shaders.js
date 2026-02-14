const VSHADER_SOURCE = `
attribute vec4 a_Position;
attribute vec2 a_UV;

uniform mat4 u_ModelMatrix;
uniform mat4 u_ViewMatrix;
uniform mat4 u_ProjectionMatrix;

varying vec2 v_UV;

void main() {
  gl_Position = u_ProjectionMatrix * u_ViewMatrix * u_ModelMatrix * a_Position;
  v_UV = a_UV;
}
`;

const FSHADER_SOURCE = `
precision mediump float;

varying vec2 v_UV;

uniform vec4 u_BaseColor;
uniform float u_TexColorWeight;   // 0 = base only, 1 = texture only

uniform int u_WhichTex;           // choose texture unit
uniform sampler2D u_Sampler0;
uniform sampler2D u_Sampler1;
uniform sampler2D u_Sampler2;

vec4 sampleTex() {
  if (u_WhichTex == 0) return texture2D(u_Sampler0, v_UV);
  if (u_WhichTex == 1) return texture2D(u_Sampler1, v_UV);
  return texture2D(u_Sampler2, v_UV);
}

void main() {
  vec4 texColor = sampleTex();
  float t = u_TexColorWeight;
  gl_FragColor = (1.0 - t) * u_BaseColor + t * texColor;
}
`;
