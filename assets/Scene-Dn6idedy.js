import{a as e,c as t,n,r,t as i}from"./index-D9j_XmcT.js";import{a,d as o,t as s,u as c}from"./react-three-fiber.esm-BZh8eKrP.js";var l=t(e(),1),u=i(),d=`
uniform float uT, uP, uPx; varying float vH; varying float vD;
void main(){
  vec3 p = position;
  float t = uT * .25 + uP * 6.;
  float h = sin(p.x*.42 + t)*.55 + sin(p.z*.55 - t*1.3)*.45 + sin((p.x+p.z)*.23 + t*.7)*.7;
  p.y += h; vH = h;
  vec4 mv = modelViewMatrix * vec4(p,1.);
  vD = -mv.z;
  gl_PointSize = (1.3 + max(h,0.)*1.5) * uPx * (9. / vD);
  gl_Position = projectionMatrix * mv;
}`,f=`
varying float vH; varying float vD;
void main(){
  float d = length(gl_PointCoord - .5); if(d > .5) discard;
  vec3 c = mix(vec3(.42,.43,.46), vec3(.83,1.,.1), smoothstep(.55, 1.5, vH));
  gl_FragColor = vec4(c, .5 * smoothstep(26., 9., vD) * smoothstep(6., 10., vD));
}`;function p({lite:e}){let t=l.useRef(),i=n(),s=l.useMemo(()=>{let t=e?70:130,n=e?40:64,r=new Float32Array(t*n*3),i=0;for(let e=0;e<t;e++)for(let a=0;a<n;a++)r[i++]=(e/(t-1)-.5)*40,r[i++]=0,r[i++]=5-a/(n-1)*27;let a=new o;return a.setAttribute(`position`,new c(r,3)),a},[e]),p=l.useMemo(()=>({uT:{value:0},uP:{value:0},uPx:{value:1}}),[]);return a((e,n)=>{let a=t.current.uniforms;i||(a.uT.value+=Math.min(n,.05),a.uP.value+=(r.progress-a.uP.value)*.05,e.camera.position.x+=(e.pointer.x*.8-e.camera.position.x)*.03),a.uPx.value=e.gl.getPixelRatio()}),u.jsx(`points`,{geometry:s,position:[0,-3.1,0],frustumCulled:!1,children:u.jsx(`shaderMaterial`,{ref:t,vertexShader:d,fragmentShader:f,uniforms:p,transparent:!0,depthWrite:!1})})}function m({lite:e}){return u.jsx(`div`,{className:`scene`,"aria-hidden":`true`,children:u.jsxs(s,{camera:{position:[0,.4,8],fov:50},dpr:e?1:[1,1.5],gl:{antialias:!1},children:[u.jsx(`color`,{attach:`background`,args:[`#080808`]}),u.jsx(p,{lite:e})]})})}export{m as default};