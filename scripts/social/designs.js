/**
 * Full-image designs for the daily Facebook post, 1080×1350 (portrait):
 *
 *   poster   an illustration under a big hook: health and safety
 *   sign     a hand-painted shop sign: anything free or on a fixed schedule
 *   receipt  a bill with a stamp across it: help with money
 *   folder   a checklist in a folder: IDs, permits, certificates, property
 *   street   a street sign: garbage, environment, roads, traffic, animals
 *   notebook a notebook page: school, scholarships, training, jobs
 *
 * build-social.js renders them. Fields are documented in
 * .claude/skills/social-graphics/SKILL.md.
 */

import fs from 'fs';
import path from 'path';
import { rootDir } from '../lib/content.js';
import {
  LOGO_ASPECT,
  SITE_NAME,
  colors,
  h,
  img,
  logo,
  renderPng,
} from '../lib/brand.js';

const W = 1080;
const H = 1350;
const SITE = 'www.betterlapulapu.org';

export const DESIGNS = {
  poster: { required: ['headline', 'body', 'where'] },
  sign: { required: ['headline', 'script', 'banner', 'where'] },
  receipt: { required: ['headline', 'accent', 'items', 'stamp', 'body'] },
  folder: { required: ['headline', 'tab', 'items', 'where'] },
  street: { required: ['headline', 'body', 'where'] },
  notebook: { required: ['headline', 'accent', 'items', 'where'] },
};

const font = (name, pkg, weight) => ({
  name,
  data: fs.readFileSync(
    path.join(
      rootDir,
      `node_modules/@fontsource/${pkg}/files/${pkg}-latin-${weight}-normal.woff`
    )
  ),
  weight,
  style: 'normal',
});

const fonts = [
  font('Bricolage', 'bricolage-grotesque', 400),
  font('Bricolage', 'bricolage-grotesque', 700),
  font('Bricolage', 'bricolage-grotesque', 800),
  font('Archivo', 'archivo', 400),
  font('Archivo', 'archivo', 700),
  font('Archivo Black', 'archivo-black', 400),
  font('Anton', 'anton', 400),
  font('Yellowtail', 'yellowtail', 400),
  font('Courier Prime', 'courier-prime', 700),
  font('Patrick Hand', 'patrick-hand', 400),
];

/** Average character width of each lettering font, as a share of its size */
const CHAR_WIDTH = {
  Bricolage: 0.52,
  Archivo: 0.5,
  'Archivo Black': 0.6,
  Anton: 0.49,
  Yellowtail: 0.38,
  'Courier Prime': 0.6,
  'Patrick Hand': 0.38,
};

const svg = (body, width = W, height = H) =>
  `data:image/svg+xml;base64,${Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">${body}</svg>`
  ).toString('base64')}`;

const at = (style, children) =>
  h('div', { display: 'flex', position: 'absolute', ...style }, children);

const backdrop = body => img(svg(body), W, H, { position: 'absolute' });

/** Text broken only where the spec has a line break, one div per line */
const textLines = (text, style = {}) =>
  String(text)
    .trim()
    .split('\n')
    .map(line => h('div', { whiteSpace: 'nowrap', ...style }, line.trim()));

/**
 * The size, from max down to min, at which the longest line fits the width.
 * Warns if min is still too wide or there are too many lines.
 */
function fit(ctx, field, text, family, { max, min, width, maxLines = 1 }) {
  const all = String(text).trim().split('\n');
  if (all.length > maxLines) {
    ctx.warn(`portrait: "${field}" has more than ${maxLines} line(s)`);
  }
  const longest = Math.max(...all.map(line => line.trim().length));
  const size = Math.floor(width / (longest * CHAR_WIDTH[family]));
  if (size < min) ctx.warn(`portrait: "${field}" has a line that is too long`);
  return Math.max(min, Math.min(max, size));
}

const brandMark = (variant, color, family) =>
  h(
    'div',
    {
      display: 'flex',
      alignItems: 'center',
      gap: 16,
      fontFamily: family,
      fontWeight: 700,
      fontSize: 34,
      color,
    },
    [
      img(logo(variant, 152), Math.round(76 * LOGO_ASPECT), 76),
      h('div', {}, SITE_NAME),
    ]
  );

// ---------------------------------------------------------------------------

function sunburst(cx, cy, count, radius, fill) {
  const half = Math.PI / count / 2;
  const point = a =>
    `${(cx + radius * Math.cos(a)).toFixed(0)} ${(cy + radius * Math.sin(a)).toFixed(0)}`;
  return Array.from({ length: count }, (_, i) => {
    const a = (2 * Math.PI * i) / count;
    return `<path d="M${cx} ${cy}L${point(a - half)}L${point(a + half)}Z" fill="${fill}"/>`;
  }).join('');
}

/** An SVG from social/illustrations, or the post's icon on a round badge */
async function artwork(post, lucideIcon) {
  if (post.illustration) {
    if (!/^[a-z0-9-]+$/.test(post.illustration)) {
      throw new Error(`Bad illustration name "${post.illustration}"`);
    }
    const file = path.join(
      rootDir,
      'scripts/social/illustrations',
      `${post.illustration}.svg`
    );
    if (!fs.existsSync(file)) {
      throw new Error(`No illustration "${post.illustration}"`);
    }
    const data = fs.readFileSync(file).toString('base64');
    return img(`data:image/svg+xml;base64,${data}`, 720, 615, {
      position: 'absolute',
      left: 180,
      top: 470,
    });
  }
  return at(
    {
      left: 290,
      top: 520,
      width: 500,
      height: 500,
      borderRadius: 250,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.white,
      border: `18px solid ${colors.primary900}`,
    },
    img(await lucideIcon(post.icon || 'Heart', colors.alert), 290, 290)
  );
}

async function poster(ctx) {
  const { post } = ctx;
  const size = fit(ctx, 'headline', post.headline, 'Bricolage', {
    max: 132,
    min: 92,
    width: 960,
    maxLines: 2,
  });
  const bodySize = fit(ctx, 'body', post.body, 'Bricolage', {
    max: 56,
    min: 40,
    width: 560,
    maxLines: 2,
  });
  return h(
    'div',
    {
      display: 'flex',
      width: W,
      height: H,
      backgroundColor: colors.sun,
      fontFamily: 'Bricolage',
      color: colors.primary900,
    },
    [
      backdrop(sunburst(540, 830, 18, 1400, '#f7d84c')),
      await artwork(post, ctx.lucideIcon),
      at({ left: 64, top: 52 }, brandMark('colour', colors.primary900)),
      at(
        {
          left: 60,
          top: 160,
          flexDirection: 'column',
          fontSize: size,
          fontWeight: 800,
          lineHeight: 0.95,
          letterSpacing: -4,
        },
        textLines(post.headline)
      ),
      at(
        {
          left: 0,
          top: 1085,
          width: W,
          height: 265,
          backgroundColor: colors.primary600,
        },
        []
      ),
      at(
        {
          left: 64,
          top: 1120,
          flexDirection: 'column',
          color: colors.white,
          fontSize: bodySize,
          fontWeight: 800,
          lineHeight: 1.05,
          letterSpacing: -1,
        },
        textLines(post.body)
      ),
      at({ left: 64, top: 1268, color: colors.white, fontSize: 28 }, SITE),
      at(
        {
          left: 666,
          top: 1114,
          width: 360,
          flexDirection: 'column',
          color: colors.white,
          fontSize: 32,
          lineHeight: 1.25,
        },
        [
          h('div', { color: colors.sun, fontWeight: 700 }, post.where),
          ...(post.hours ? textLines(post.hours) : []),
          post.note ? h('div', { fontSize: 27 }, post.note) : null,
        ].filter(Boolean)
      ),
    ]
  );
}

// ---------------------------------------------------------------------------

const flourish = (x, y, sx, sy) =>
  `<g transform="translate(${x} ${y}) scale(${sx} ${sy})" fill="none" stroke="${colors.primary600}" stroke-width="7" stroke-linecap="round"><path d="M0 150C0 60 60 0 150 0"/><path d="M26 150C30 90 84 86 80 122C76 146 48 138 54 118"/><path d="M150 26C90 30 86 84 122 80C146 76 138 48 118 54"/><circle cx="26" cy="26" r="9" fill="${colors.alert}" stroke="none"/></g>`;

/** Lettering with a solid painted shadow, drawn as stacked copies */
function paintedWord(text, size, top) {
  const layer = (offset, color) =>
    at(
      {
        left: offset,
        top: top + offset,
        width: W,
        justifyContent: 'center',
        fontFamily: 'Anton',
        fontSize: size,
        lineHeight: 1.15,
        letterSpacing: 6,
        color,
      },
      h('div', { whiteSpace: 'nowrap' }, text)
    );
  const layers = [];
  for (let i = 20; i > 14; i--) layers.push(layer(i, colors.primary800));
  for (let i = 14; i > 0; i--) layers.push(layer(i, colors.sun));
  layers.push(layer(0, colors.alert));
  return layers;
}

async function sign(ctx) {
  const { post } = ctx;
  const big = fit(ctx, 'headline', post.headline, 'Anton', {
    max: 380,
    min: 190,
    width: 880,
  });
  const script = fit(ctx, 'script', post.script, 'Yellowtail', {
    max: 124,
    min: 84,
    width: 880,
  });
  const { small = '', large = '' } = post.banner;
  const lead = small ? small.length * 34 + 26 : 0;
  const banner = fit(ctx, 'banner.large', large, 'Anton', {
    max: 150,
    min: 84,
    width: 900 - lead,
  });
  const centred = (top, style, text) =>
    at(
      { left: 0, top, width: W, justifyContent: 'center', ...style },
      h('div', { whiteSpace: 'nowrap' }, text)
    );
  return h(
    'div',
    {
      display: 'flex',
      width: W,
      height: H,
      backgroundColor: '#fdf3d8',
      color: colors.primary800,
      fontFamily: 'Archivo',
    },
    [
      backdrop(
        `<rect x="26" y="26" width="1028" height="1298" fill="none" stroke="${colors.alert}" stroke-width="14"/><rect x="50" y="50" width="980" height="1250" fill="none" stroke="${colors.sun}" stroke-width="7"/>${flourish(76, 76, 1, 1)}${flourish(1004, 76, -1, 1)}${flourish(76, 1274, 1, -1)}${flourish(1004, 1274, -1, -1)}<path d="M50 800L1030 730V1000L50 1070Z" fill="${colors.sun}"/><path d="M50 814L1030 744V986L50 1056Z" fill="${colors.primary600}"/>`
      ),
      at(
        { left: 0, top: 92, width: W, justifyContent: 'center' },
        brandMark('colour', colors.primary800, 'Archivo')
      ),
      // Shorter lettering stays centred on the same line
      ...paintedWord(post.headline, big, 176 + ((380 - big) * 1.15) / 2),
      centred(
        596 + (124 - script) / 2,
        {
          fontFamily: 'Yellowtail',
          fontSize: script,
          lineHeight: 1.2,
          transform: 'rotate(-4deg)',
        },
        post.script
      ),
      at(
        {
          left: 50,
          top: 800,
          width: 980,
          height: 200,
          alignItems: 'center',
          justifyContent: 'center',
          gap: 26,
          transform: 'rotate(-4.1deg)',
          fontFamily: 'Anton',
          color: colors.white,
        },
        [
          small ? h('div', { fontSize: 62, color: colors.sun }, small) : null,
          h('div', { fontSize: banner, letterSpacing: 2 }, large),
        ].filter(Boolean)
      ),
      post.hours
        ? centred(
            1078,
            {
              fontFamily: 'Anton',
              fontSize: 64,
              lineHeight: 1.2,
              color: colors.alert,
            },
            post.hours
          )
        : null,
      centred(1166, { fontSize: 33, fontWeight: 700 }, post.where),
      centred(
        1212,
        { fontSize: 28 },
        post.note ? `${post.note} · ${SITE}` : SITE
      ),
    ].filter(Boolean)
  );
}

// ---------------------------------------------------------------------------

async function receipt(ctx) {
  const { post } = ctx;
  if (post.items.length > 3) ctx.warn('portrait: only 3 items fit');
  const text = `${post.headline.trim()}\n${post.accent.trim()}`;
  const size = fit(ctx, 'headline and accent', text, 'Archivo Black', {
    max: 97,
    min: 64,
    width: 950,
    maxLines: 3,
  });
  const stamp = fit(ctx, 'stamp', post.stamp, 'Archivo Black', {
    max: 52,
    min: 34,
    width: 500,
    maxLines: 2,
  });
  const teeth = Array.from(
    { length: 40 },
    (_, i) => `L${800 - i * 20} ${i % 2 ? 622 : 600}`
  ).join('');
  const rule = h('div', {
    width: 696,
    height: 0,
    borderTop: '5px dashed #9aa3ad',
  });
  return h(
    'div',
    {
      display: 'flex',
      width: W,
      height: H,
      backgroundColor: colors.primary600,
      color: colors.white,
      fontFamily: 'Archivo',
    },
    [
      backdrop(
        `<circle cx="880" cy="900" r="520" fill="${colors.primary700}"/><g transform="translate(130 510) rotate(-4 390 350)"><path d="M34 24H854V624H34Z" fill="${colors.primary900}" opacity=".28"/><path d="M0 0H820V622${teeth}Z" fill="#fffdf6"/></g>`
      ),
      at({ left: 64, top: 52 }, brandMark('white', colors.white, 'Archivo')),
      at(
        {
          left: 60,
          top: 166,
          flexDirection: 'column',
          fontFamily: 'Archivo Black',
          fontSize: size,
          lineHeight: 1,
          letterSpacing: -3,
        },
        [
          ...textLines(post.headline),
          ...textLines(post.accent, { color: colors.sun }),
        ]
      ),
      at(
        {
          left: 130,
          top: 510,
          width: 820,
          height: 700,
          boxSizing: 'border-box',
          transform: 'rotate(-4deg)',
          transformOrigin: '390px 350px',
          flexDirection: 'column',
          padding: '44px 62px',
          color: '#1c2530',
          fontFamily: 'Courier Prime',
          fontWeight: 700,
          fontSize: 50,
        },
        [
          h(
            'div',
            {
              display: 'flex',
              justifyContent: 'center',
              fontSize: 58,
              letterSpacing: 14,
              marginBottom: 18,
            },
            post.title || 'BAYRONON'
          ),
          rule,
          h(
            'div',
            {
              display: 'flex',
              flexDirection: 'column',
              gap: 18,
              margin: '26px 0',
            },
            post.items.slice(0, 3).map(item =>
              h('div', { display: 'flex', alignItems: 'flex-end', gap: 12 }, [
                h('div', {}, item),
                h('div', {
                  flexGrow: 1,
                  height: 0,
                  marginBottom: 16,
                  borderBottom: '5px dotted #9aa3ad',
                }),
                h('div', {}, '???'),
              ])
            )
          ),
          rule,
          at(
            {
              right: -28,
              top: 385,
              transform: 'rotate(-7deg)',
              flexDirection: 'column',
              alignItems: 'center',
              padding: '18px 34px',
              border: `11px solid ${colors.alert}`,
              borderRadius: 18,
              backgroundColor: '#fffdf6',
              color: colors.alert,
              fontFamily: 'Archivo Black',
              fontWeight: 400,
              fontSize: stamp,
              lineHeight: 1.1,
            },
            textLines(post.stamp)
          ),
        ]
      ),
      at(
        {
          left: 64,
          top: 1216,
          width: 700,
          flexDirection: 'column',
          fontSize: 31,
          lineHeight: 1.28,
        },
        [
          h('div', { fontWeight: 700 }, post.body),
          post.note ? h('div', {}, post.note) : null,
        ].filter(Boolean)
      ),
      at({ right: 64, top: 1264, fontSize: 26 }, SITE.replace('www.', '')),
    ]
  );
}

// ---------------------------------------------------------------------------

/** Lines that name the office, the hours and any note, under a design */
const details = (post, color, accent) =>
  [
    h('div', { fontWeight: 700, color: accent }, post.where),
    post.hours ? h('div', { color }, post.hours) : null,
    post.note ? h('div', { color }, post.note) : null,
  ].filter(Boolean);

function checkItems(ctx, max, width, size) {
  const { items } = ctx.post;
  if (items.length > max) ctx.warn(`portrait: only ${max} items fit`);
  return items.slice(0, max).map((item, i) => {
    if (String(item).length * size * 0.5 > width * 1.9) {
      ctx.warn(`portrait: item ${i + 1} is too long for 2 lines`);
    }
    return String(item);
  });
}

async function folder(ctx) {
  const { post } = ctx;
  const size = fit(ctx, 'headline', post.headline, 'Archivo Black', {
    max: 100,
    min: 66,
    width: 950,
    maxLines: 2,
  });
  const tab = fit(ctx, 'tab', post.tab, 'Archivo Black', {
    max: 40,
    min: 26,
    width: 420,
  });
  return h(
    'div',
    {
      display: 'flex',
      width: W,
      height: H,
      backgroundColor: colors.go,
      color: colors.white,
      fontFamily: 'Archivo',
    },
    [
      backdrop(
        `<path d="M96 1160V452Q96 428 120 428H548Q566 428 576 444L600 484H984Q1008 484 1008 508V1160Z" fill="#00142f" opacity=".25" transform="translate(16 18)"/><path d="M72 1160V452Q72 428 96 428H524Q542 428 552 444L576 484H984Q1008 484 1008 508V1160Z" fill="#e0b768"/><g transform="rotate(-1.6 540 800)"><rect x="126" y="522" width="828" height="604" fill="#fffdf6"/></g><path d="M72 1112H1008V1136Q1008 1160 984 1160H96Q72 1160 72 1136Z" fill="#f0cf8a"/><g transform="translate(846 474) rotate(6)" fill="none" stroke="#505a5f" stroke-width="9" stroke-linecap="round"><path d="M0 40V130Q0 156 24 156T48 130V24Q48 0 30 0T12 24V118Q12 130 24 130T36 118V44"/></g>`
      ),
      at({ left: 64, top: 52 }, brandMark('white', colors.white, 'Archivo')),
      at(
        {
          left: 60,
          top: 164,
          flexDirection: 'column',
          fontFamily: 'Archivo Black',
          fontSize: size,
          lineHeight: 1.04,
          letterSpacing: -3,
        },
        textLines(post.headline)
      ),
      at(
        {
          left: 104,
          top: 440,
          height: 60,
          alignItems: 'center',
          fontFamily: 'Archivo Black',
          fontSize: tab,
          color: colors.primary900,
        },
        post.tab
      ),
      at(
        {
          left: 180,
          top: 560,
          width: 720,
          height: 530,
          flexDirection: 'column',
          justifyContent: 'center',
          gap: 38,
          transform: 'rotate(-1.6deg)',
          color: colors.primary900,
          fontSize: 45,
          fontWeight: 700,
          lineHeight: 1.18,
        },
        checkItems(ctx, 4, 620, 45).map(item =>
          h('div', { display: 'flex', alignItems: 'center', gap: 30 }, [
            img(
              svg(
                `<rect x="5" y="17" width="58" height="58" rx="8" fill="none" stroke="${colors.primary900}" stroke-width="8"/><path d="M18 44L34 62L74 10" fill="none" stroke="${colors.go}" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>`,
                82,
                82
              ),
              82,
              82
            ),
            h('div', { width: 600 }, item),
          ])
        )
      ),
      at(
        {
          left: 64,
          top: 1192,
          flexDirection: 'column',
          fontSize: 31,
          lineHeight: 1.28,
        },
        details(post, colors.white, colors.sun)
      ),
      at({ right: 64, top: 1276, fontSize: 26 }, SITE.replace('www.', '')),
    ]
  );
}

// ---------------------------------------------------------------------------

const palm = (x, y, k) =>
  `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-9 0C-4-90 4-170 26-250L42-246C22-165 14-90 15 0Z" fill="#7a4a24"/><g fill="#00703c"><path d="M34-250C-10-300-80-296-116-240C-66-262-10-262 34-250Z"/><path d="M34-250C0-330-60-356-110-336C-50-326 0-300 34-250Z"/><path d="M34-250C44-336 96-370 150-352C96-340 60-306 34-250Z"/><path d="M34-250C80-306 150-300 184-244C136-268 80-266 34-250Z"/><path d="M34-250C-20-250-64-210-70-150C-44-200-6-232 34-250Z"/><path d="M34-250C86-246 130-206 134-146C110-196 74-230 34-250Z"/></g></g>`;

async function street(ctx) {
  const { post } = ctx;
  const size = fit(ctx, 'headline', post.headline, 'Archivo Black', {
    max: 118,
    min: 72,
    width: 850,
    maxLines: 3,
  });
  const bodySize = fit(ctx, 'body', post.body, 'Archivo Black', {
    max: 48,
    min: 34,
    width: 720,
    maxLines: 2,
  });
  return h(
    'div',
    {
      display: 'flex',
      width: W,
      height: H,
      backgroundColor: '#bfe0fb',
      color: colors.primary900,
      fontFamily: 'Archivo',
    },
    [
      backdrop(
        `<circle cx="900" cy="150" r="82" fill="${colors.sun}"/><g fill="#fff"><path d="M560 150Q566 108 610 114Q632 78 672 100Q716 98 716 150Z"/><path d="M-30 610Q-20 560 30 568Q56 530 100 556Q144 556 144 610Z"/></g><path d="M0 1000H1080V1130H0Z" fill="${colors.primary500}"/><path d="M0 1040Q270 1000 540 1040T1080 1036V1150H0Z" fill="#2f9e5f"/>${palm(90, 1080, 1.25)}${palm(960, 1070, 1.05)}<rect x="262" y="700" width="30" height="410" fill="#8b959c"/><rect x="788" y="700" width="30" height="410" fill="#8b959c"/><rect y="1100" width="1080" height="250" fill="${colors.primary900}"/><path d="M0 1114H1080" stroke="${colors.sun}" stroke-width="8" stroke-dasharray="70 44"/>`
      ),
      at(
        { left: 64, top: 52 },
        brandMark('colour', colors.primary900, 'Archivo')
      ),
      at(
        {
          left: 56,
          top: 220,
          width: 968,
          height: 500,
          boxSizing: 'border-box',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: colors.primary600,
          border: '14px solid #ffffff',
          borderRadius: 44,
          boxShadow: '0 14px 0 #00295e',
        },
        h(
          'div',
          {
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            fontFamily: 'Archivo Black',
            fontSize: size,
            lineHeight: 1.06,
            letterSpacing: -3,
            color: colors.white,
          },
          textLines(post.headline)
        )
      ),
      at(
        {
          left: 146,
          top: 770,
          width: 788,
          height: 180,
          boxSizing: 'border-box',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: colors.sun,
          border: `10px solid ${colors.primary900}`,
          borderRadius: 26,
          fontFamily: 'Archivo Black',
          fontSize: bodySize,
          lineHeight: 1.14,
        },
        textLines(post.body)
      ),
      at(
        {
          left: 64,
          top: 1158,
          flexDirection: 'column',
          fontSize: 33,
          lineHeight: 1.32,
        },
        details(post, colors.white, colors.sun)
      ),
      at(
        { right: 64, top: 1276, fontSize: 26, color: colors.white },
        SITE.replace('www.', '')
      ),
    ]
  );
}

// ---------------------------------------------------------------------------

async function notebook(ctx) {
  const { post } = ctx;
  const size = fit(
    ctx,
    'headline and accent',
    `${post.headline.trim()}\n${post.accent.trim()}`,
    'Patrick Hand',
    { max: 156, min: 96, width: 850, maxLines: 4 }
  );
  const ruled = Array.from(
    { length: 17 },
    (_, i) =>
      `<path d="M0 ${186 + i * 72}H1080" stroke="#9cc3ee" stroke-width="3"/>`
  ).join('');
  const holes = [250, 675, 1100]
    .map(y => `<circle cx="62" cy="${y}" r="25" fill="${colors.primary600}"/>`)
    .join('');
  const pencil = `<g transform="translate(1040 640) rotate(28)"><rect x="-38" y="0" width="76" height="400" fill="${colors.sun}"/><rect x="-13" y="0" width="26" height="400" fill="#f9dd5c"/><path d="M-38 400H38L0 500Z" fill="#f3d9b1"/><path d="M-13 466H13L0 500Z" fill="${colors.primary900}"/><rect x="-38" y="-42" width="76" height="42" fill="#b4bcc2"/><path d="M-38-42V-84Q-38-112 0-112T38-84V-42Z" fill="${colors.alert}"/></g>`;
  return h(
    'div',
    {
      display: 'flex',
      width: W,
      height: H,
      backgroundColor: '#fffdf6',
      color: colors.primary800,
      fontFamily: 'Patrick Hand',
    },
    [
      backdrop(
        `${ruled}<path d="M136 0V1350" stroke="${colors.alert}" stroke-width="5"/>${holes}${pencil}`
      ),
      at(
        { left: 176, top: 52 },
        brandMark('colour', colors.primary900, 'Archivo')
      ),
      at(
        {
          left: 176,
          top: 176,
          flexDirection: 'column',
          fontSize: size,
          lineHeight: 1.02,
        },
        [
          ...textLines(post.headline),
          ...String(post.accent)
            .trim()
            .split('\n')
            .map(line =>
              h(
                'div',
                {
                  whiteSpace: 'nowrap',
                  alignSelf: 'flex-start',
                  padding: '0 22px',
                  marginLeft: -18,
                  marginTop: 10,
                  backgroundColor: colors.sun,
                  borderRadius: '26px 10px 22px 12px',
                },
                line.trim()
              )
            ),
        ]
      ),
      at(
        {
          left: 176,
          top: 756,
          width: 640,
          height: 340,
          flexDirection: 'column',
          justifyContent: 'center',
          gap: 18,
          fontSize: 58,
          lineHeight: 1.08,
        },
        checkItems(ctx, 3, 560, 58).map(item =>
          h('div', { display: 'flex', gap: 22, alignItems: 'flex-start' }, [
            img(
              svg(
                `<path d="M8 34L24 52L56 12" fill="none" stroke="${colors.alert}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>`,
                64,
                64
              ),
              64,
              64
            ),
            h('div', { width: 550 }, item),
          ])
        )
      ),
      at(
        {
          left: 176,
          top: 1158,
          flexDirection: 'column',
          fontFamily: 'Archivo',
          fontSize: 32,
          lineHeight: 1.32,
        },
        details(post, colors.primary900, colors.primary600)
      ),
      at(
        {
          right: 64,
          top: 1276,
          fontFamily: 'Archivo',
          fontSize: 26,
          color: colors.primary900,
        },
        SITE.replace('www.', '')
      ),
    ]
  );
}

const designs = { poster, sign, receipt, folder, street, notebook };

export async function renderDesign(post, { lucideIcon, warn }) {
  const element = await designs[post.template]({ post, lucideIcon, warn });
  return renderPng(element, W, H, fonts);
}
