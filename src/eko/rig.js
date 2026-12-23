/* Eko character rig, v2.3
   One drawing, driven by numbers. A pose is a small list of numbers, so a new
   pose, mouth or age is a new row of data and never a new illustration.
   Eko.svg(params, {tier}) returns an SVG string. Tiers: full, small, mark. */
(function (root) {
  const C = { amber: '#FFA62B', deep: '#EC7F13', tail: '#DB7110', burnt: '#C4520F', cream: '#FFF6E6', inner: '#FFD79A', cocoa: '#3B1C14', teal: '#17B8AC', listen: '#075F5E' };

  // Neutral stance. Every pose only lists what it changes.
  const REST = {
    lookX: 0, lookY: 0,            // where the face points, -1..1
    tilt: 0, bob: 0, squash: 0,    // head tilt (deg), body lift (px), squash -1..1
    earL: 14, earR: 0,             // extra ear rotation (deg, + is outward). One ear sits lower: that is Eko's resting look
    bendL: -30, bendR: 0,          // ear tip bend
    hear: 0,                       // 0..1, ears light up teal
    open: 1, joy: 0,               // eyelids 0..1, happy closed eyes 0..1
    palm: 0,                       // open paw: hand and thumb show on a raised arm, 0..1
    pupX: 0, pupY: 0, pup: 1,      // gaze and pupil size
    browY: 0, browA: 0,            // brow lift and angle
    mW: 1, mO: 0, mS: 1, mR: 0,    // mouth width, open, smile, roundness
    armL: 0, armR: 0,              // arm raise, 0 down .. 140 up, -125 paw to chin
    tail: 0,                       // tail swing (deg)
    lift: 0,                       // feet off the ground (px)
    grow: 0.5                      // 0 = grades 2-4, .5 = core, 1 = grades 6-8
  };

  const POSES = {
    hello:   { tilt: 6, armL: 128, earL: 6, bendL: 10, lookX: -.15, mO: .6, tail: 8, browY: 4 },
    listen:  { tilt: -5, lookX: -.15, earL: -14, earR: -14, bendL: 0, hear: 1, pup: 1.12, mW: .8, browY: 7, tail: 6 },
    think:   { tilt: 7, lookX: -.4, lookY: -.7, pupX: -.7, pupY: -.8, earL: 14, bendL: -34, mW: .6, mS: .6, browY: 9, tail: 4 },
    talk:    { tilt: -4, lookX: -.1, mO: .75, mW: .95, armL: 62, armR: 34, browY: 3, tail: 3 },
    hint:    { tilt: -13, lookX: -1.35, lookY: .9, pupX: -.75, pupY: .75, armL: 84, palm: 1, mW: .8, earL: 20, earR: -24, bendL: 0, bendR: -20, browY: 5, tail: -4 },
    cheer:   { lift: 58, squash: -.55, joy: 1, armL: 132, armR: 132, mO: 1, mW: 1.25, earL: 10, earR: 10, bendL: 18, bendR: 18, tail: 34, browY: 8 },
    again:   { tilt: 9, lookX: .3, lookY: .4, mW: 1.1, mS: 1.1, armL: 70, armR: 0, earL: 4, bendL: 0, browY: 6 },
    rest:    { tilt: -9, lookY: .3, joy: 1, mW: .6, mS: .8, earL: 14, earR: 18, bendL: -34, bendR: 34, squash: .4, tail: -8, browY: -3 }
  };

  // The same moods, played cooler. A teen Eko blends toward these.
  const TEEN = {
    neutral: { tilt: -3, lookX: .1, mS: .8, mW: .95 },
    hello:   { tilt: 4, armL: 104, earL: 10, bendL: -34, lookX: -.12, mO: 0, mS: .9, mW: 1.05, browY: 4, tail: 2 },
    listen:  { tilt: -3, lookX: -.12, earL: -12, earR: -12, bendL: 0, hear: 1, mW: .8, mS: .8, browY: 4, tail: 2 },
    think:   { tilt: 4, lookX: -.35, lookY: -.7, pupX: -.6, pupY: -.7, earL: 10, bendL: -36, mW: .65, mS: .6, browY: 9 },
    talk:    { tilt: -3, lookX: -.1, mO: .55, mW: .9, armL: 52, earR: 4, browY: 2 },
    hint:    { tilt: -10, lookX: -1.35, lookY: .9, pupX: -.75, pupY: .75, armL: 82, palm: 1, mW: .85, mS: .8, earL: 16, earR: -20, bendL: 0, bendR: -18, browY: 4 },
    cheer:   { tilt: -5, joy: 1, armL: 132, mO: .7, mW: 1.15, earL: 6, earR: 6, tail: 10, browY: 8 },
    again:   { tilt: 0, lookX: 0, lookY: .35, mW: 1, mS: .9, armL: 60, armR: 0, earL: 4, bendL: 0, browY: 5 },
    rest:    { tilt: -5, joy: 1, mW: .7, mS: .6, earL: 14, earR: 16, bendL: -30, bendR: 30, tail: -4 }
  };
  // pose('hello', 0..1): the numbers for a mood at a given age.
  const pose = (name, g = .5) => {
    const a = Object.assign({}, REST, POSES[name]), b = Object.assign({}, REST, TEEN[name] || TEEN.neutral), t = Math.max(0, g * 2 - 1), o = {};
    for (const key in a) o[key] = mix(a[key], b[key], t);
    o.grow = g; return o;
  };

  // Mouth shapes for speech. Same four numbers, so any two can blend.
  const MOUTHS = {
    closed: { mO: 0, mW: 1, mS: 1, mR: 0 },  // M B P
    ah:     { mO: 1, mW: 1, mS: .8, mR: .1 },
    eh:     { mO: .55, mW: 1.1, mS: .8, mR: 0 },
    ee:     { mO: .32, mW: 1.25, mS: 1, mR: 0 },
    oh:     { mO: .85, mW: .7, mS: .3, mR: 1 },
    oo:     { mO: .45, mW: .42, mS: .2, mR: 1 },
    fv:     { mO: .18, mW: .85, mS: .7, mR: 0 },
    ss:     { mO: .24, mW: 1.05, mS: .9, mR: 0 }
  };

  const n = v => Math.round(v * 10) / 10;
  const mix = (a, b, t) => a + (b - a) * t;
  let uid = 0;

  const warp = (d, fn) => d.replace(/(-?[\d.]+),(-?[\d.]+)/g, (_, x, y) => fn(+x, +y).map(n).join(','));
  const at = (x, y, r = 0, sx = 1, sy = sx) => `transform="translate(${n(x)} ${n(y)}) rotate(${n(r)}) scale(${n(sx * 100) / 100} ${n(sy * 100) / 100})"`;

  // The whole character: one body, one face patch, two eyes, nose, smile, feet.
  // Ears, inner ears, arms and tail are all the same petal at different sizes.
  const EAR = 'M-60,30 C-108,-44 -92,-152 -32,-216 C-13,-236 13,-236 32,-216 C92,-152 108,-44 60,30 C36,67 -36,67 -60,30 Z';
  const BODY = 'M0,-300 C96,-300 146,-252 152,-164 C158,-70 146,0 66,0 L-66,0 C-146,0 -158,-70 -152,-164 C-146,-252 -96,-300 0,-300 Z';
  const FACE = 'M0,-172 C62,-172 108,-164 108,-126 C108,-94 62,-78 0,-78 C-62,-78 -108,-94 -108,-126 C-108,-164 -62,-172 0,-172 Z';
  const petal = (bend = 0, w = 1, h = 1) => warp(EAR, (x, y) => [x * w + bend * (y / 230) ** 2, y * h]);

  function svg(params, opt = {}) {
    const p = Object.assign({}, REST, params), tier = opt.tier || 'full', id = 'e' + (++uid);
    const mark = tier === 'mark', small = tier === 'small', k = mark ? (opt.color || C.cocoa) : null, hole = '#fff';
    // Two steps of growing up: 0 to .5 is little to main, .5 to 1 is main to teen (t).
    const g = p.grow, y = Math.min(1, g * 2), t = Math.max(0, g * 2 - 1);
    const grow = (a, b, c) => mix(mix(a, b, y), c, t);
    const tall = grow(.92, 1.03, 1.34), wide = grow(1.03, .98, .82), eyeS = grow(1.1, 1, .8) * (small ? 1.12 : 1), earS = grow(.96, 1.02, 1.04), faceS = grow(1, 1, .84);
    const col = { amber: blend(C.amber, '#F58F1E', t), deep: blend(C.deep, '#D96C0E', t), tail: blend(C.tail, '#C65C0C', t), inner: blend(C.inner, '#FFC98A', t) };
    const Y = y => y * tall, lx = p.lookX, ly = p.lookY, fx = lx * 24, fy = ly * 14;

    const ear = (s, rot, bend) => {
      const tint = p.hear > .02 ? blend(col.inner, C.listen, p.hear) : col.inner;
      const core = p.hear > .02 && !k ? `<path d="${petal(bend * .5, .3 * p.hear, .36 * p.hear)}" transform="translate(0 -72)" fill="${C.teal}"/>` : '';
      return `<g ${at(s * 88 * wide - lx * 5, Y(-250), s * (30 + rot), earS * mix(1, .84, t), earS * mix(1, 1.08, t))}><path d="${petal(bend)}" fill="${k || col.amber}"/><path d="${petal(bend * .5, .5, .56)}" transform="translate(0 -68)" fill="${k ? hole : tint}"/>${core}</g>`;
    };
    const body = `<path d="${warp(BODY, (x, y) => [x * wide, Y(y)])}" fill="${k || col.amber}"/>`;
    const face = mark ? '' : `<path d="${warp(FACE, (x, y) => [x * mix(wide, 1, t) + fx * .8, y + fy])}" fill="${C.cream}"/>`;
    const foot = s => `<ellipse cx="${s * 52}" cy="0" rx="40" ry="17" fill="${k || C.burnt}"/>`;
    const td = warp(EAR, (x, y) => { const t = -y / 230; return [x * .78 - 34 * t * t, y * .98]; });
    const tail = `<g ${at(92, -52, 62 + p.tail, mix(.98, 1.1, g))}><path d="${td}" fill="${k || col.tail}"/>${mark ? '' : `<clipPath id="${id}t"><path d="${td}"/></clipPath><circle clip-path="url(#${id}t)" cx="-50" cy="-262" r="112" fill="${C.cocoa}"/>`}</g>`;
    // The tail-side arm tucks away at rest, so the outline stays clean.
    const arm = (s, a) => s > 0 && a < 12 ? '' : `<g ${at(s * 116 * wide, Y(-116), s * (166 - a * .78), s * .46, (.54 + (s < 0 ? .1 * p.palm : 0)) * (s > 0 ? Math.min(1, a / 50) : 1))}><path d="${EAR}" fill="${k || col.deep}"/>${p.palm > .02 && s < 0 ? `<ellipse cx="0" cy="-222" rx="${n(74 * p.palm)}" ry="${n(58 * p.palm)}" fill="${k || col.deep}"/><ellipse cx="-86" cy="-178" rx="${n(32 * p.palm)}" ry="${n(56 * p.palm)}" transform="rotate(-42 -86 -178)" fill="${k || col.deep}"/>` : ''}</g>`;

    const eye = s => {
      const ex = s * 58 + fx * 1.15, ey = -184 + fy, w = 36 * eyeS * (1 - s * lx * .08), h = 45 * eyeS;
      const o = Math.max(0, Math.min(1.1, p.open)) * (1 - p.joy), c = k ? hole : C.cocoa;
      if (p.joy > .55 || o < .5) {
        const up = p.joy > .5 ? 44 * p.joy : -12;
        return `<path d="M${n(ex - w * .9)},${n(ey + 12)} Q${n(ex)},${n(ey + 12 - up)} ${n(ex + w * .9)},${n(ey + 12)}" fill="none" stroke="${c}" stroke-width="13" stroke-linecap="round"/>`;
      }
      return `<g transform="translate(${n(ex)} ${n(ey)}) scale(1 ${n(o * 100) / 100})"><ellipse rx="${n(w)}" ry="${n(h)}" fill="${c}"/>${mark ? '' : `<circle cx="${n(p.pupX * 14 - w * .28 * (1 - Math.abs(p.pupX)))}" cy="${n(p.pupY * 18 - h * .34 * (1 - Math.abs(p.pupY)))}" r="${n(w * mix(.36, .28, t))}" fill="#fff"/>`}</g>`;
    };

    const brow = s => t < .05 || mark || small ? '' : `<g transform="translate(${n(s * 57 + fx * 1.1)} ${n(-274 + fy - p.browY)}) rotate(${n(s * p.browA)})"><rect x="${n(-24 * t)}" y="-7" width="${n(48 * t)}" height="14" rx="7" fill="${C.cocoa}"/></g>`;
    const nx = fx * 1.5, ny = -146 + fy, nc = k ? hole : C.cocoa;
    const nose = `<ellipse cx="${n(nx)}" cy="${n(ny)}" rx="17" ry="12" fill="${nc}"/>`;
    const mouth = () => {
      const w = 20 * p.mW, my = ny + 22, o = p.mO;
      if (o < .1) return `<path d="M${n(nx - w)},${n(my)} Q${n(nx)},${n(my + 19 * p.mS)} ${n(nx + w)},${n(my)}" fill="none" stroke="${nc}" stroke-width="8" stroke-linecap="round"/>`;
      const h = 10 + 22 * o, r = p.mR, e = mix(0, h * .45, r), t = my - 3;
      return `<path d="M${n(nx - w)},${n(t + e)} C${n(nx - w * mix(.6, 1, r))},${n(t + mix(5, -4, r))} ${n(nx + w * mix(.6, 1, r))},${n(t + mix(5, -4, r))} ${n(nx + w)},${n(t + e)} C${n(nx + w)},${n(t + h * .95)} ${n(nx + w * .5)},${n(t + h)} ${n(nx)},${n(t + h)} C${n(nx - w * .5)},${n(t + h)} ${n(nx - w)},${n(t + h * .95)} ${n(nx - w)},${n(t + e)} Z" fill="${nc}" stroke="${nc}" stroke-width="5" stroke-linejoin="round"/>`;
    };

    const headOnly = opt.crop === 'head';
        const top = `${ear(-1, p.earL, p.bendL)}${ear(1, p.earR, p.bendR)}`;
    const mid = `${body}<g transform="translate(0 ${n(Y(-172) + 172 * faceS - 6 * t)}) scale(${n(faceS * 100) / 100})">${face}${eye(-1)}${eye(1)}${brow(-1)}${brow(1)}${mouth()}${nose}</g>`;
    const sq = p.squash, tf = `translate(0 ${n(-p.bob - p.lift)}) rotate(${n(p.tilt * .7)}) scale(${n((1 + sq * .08) * 100) / 100} ${n((1 - sq * .08) * 100) / 100})`;
    const shadow = opt.shadow === false || mark || small || headOnly ? '' : `<ellipse cx="14" cy="6" rx="${n(150 - p.lift * .7)}" ry="${n(15 - p.lift * .08)}" fill="#3B1C14" opacity="${n((.14 - p.lift * .001) * 100) / 100}"/>`;
    const inner = headOnly ? `<g transform="translate(0 200) rotate(${n(p.tilt * .7)})">${top}${mid}</g>`
      : `${shadow}<g transform="translate(0 ${n(-p.bob - p.lift)})">${foot(-1)}${foot(1)}</g><g transform="${tf}">${tail}${arm(-1, p.armL)}${arm(1, p.armR)}${top}${mid}</g>`;
    const vb = opt.viewBox || (headOnly ? '-270 -330 540 460' : '-350 -650 700 690');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}"${headOnly && !opt.viewBox ? ' style="overflow:hidden"' : ''}${opt.attrs ? ' ' + opt.attrs : ''}>${opt.bg || ''}${inner}</svg>`;
  }

  function blend(a, b, t) {
    const h = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), A = h(a), B = h(b);
    return '#' + A.map((v, i) => Math.round(mix(v, B[i], t)).toString(16).padStart(2, '0')).join('');
  }

  const api = { svg, REST, POSES, TEEN, pose, MOUTHS, C, petal, blend };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Eko = api;
})(typeof window !== 'undefined' ? window : this);
