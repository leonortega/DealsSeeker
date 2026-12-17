const NAV = [
  { icon: 'attach_money', label: 'Offers' },
  { icon: 'favorite', label: 'Favorites' },
  { icon: 'search', label: 'Search' },
  { icon: 'lightbulb', label: 'Suggestions' },
  { icon: 'person', label: 'Account' },
];

const THEME = { dark: false, bothModes: true, contrast: 'standard', shape: 'rounded', font: 'robotoFlex', emphasized: true, motion: 'expressive' };

const GUTTER = 16;
const NAV_H = 80;
const BAR_H = 56;
const CONTENT_W = 380;

function layout(s, w, h, x0) {
  const bodyX = s.bodyX || GUTTER;
  const cw = Math.min(w - 2 * GUTTER, CONTENT_W);
  const out = [];
  let y = 100;
  // The footer is drawn with the system inset above it, so its visible top is h - NAV_H - 24.
  const hasNav = s.parts.some((p) => p[0] === 'nav');
  const FOOTER_TOP = h - NAV_H - 24;
  const SNACK_H = 48;

  const push = (x, yy, axis, items) => {
    const gi = out.length;
    out.push({
      id: `${s.id}:g${gi}`,
      x: x + x0,
      y: yy,
      axis,
      items: items.map((it, i) => ({ id: `${s.id}:i${gi}_${i}`, ...it })),
    });
  };
  const P = (o) => ({ label: '', icon: null, variant: 'filled', ...o });
  const at = (x, yy, item) => push(x, yy, 'x', [item]);
  const here = (item) => at(bodyX, y, item);
  const buttons = (list, width) =>
    list.map((bt) => P({ kind: 'button', label: bt[0], icon: bt[1] || null, variant: bt[2] || 'filled', size: bt[3] || width }));

  // One segment per step: completed steps carry the accent, the running step the
  // reference mint, and the steps still ahead the divider track.
  const segments = (total, current) => {
    const count = Math.max(1, total || 3);
    const done = Math.min(count - 1, Math.max(0, current || 0));
    const gap = 8;
    const segW = Math.round((cw - (count - 1) * gap) / count);
    return Array.from({ length: count }, (_, index) =>
      P({
        kind: 'box',
        size: segW,
        size2: 8,
        radiusTop: 4,
        radiusBottom: 4,
        fill: index < done ? 'accent' : index === done ? 'mint' : 'track',
      }));
  };

  for (const [tag, a, b, c, d, e, f] of s.parts) {
    switch (tag) {
      // Header: title is announced, not drawn as header text; icons are optional.
      case 'bar':
        // The header sits 18 dp below the window top so its back and action
        // controls clear the status bar with breathing room. A screen may pin
        // barY back to 10 when its header chrome was designed at the old line
        // (the Add Offer frames, whose help extra aligns to the back chip).
        at(0, s.barY ?? 18, P({ kind: 'topAppBar', label: e === true ? (a || '') : '', icon: b || null, icon2: c || null }));
        break;
      case 'rail': at(0, 100, P({ kind: 'navRail', tabs: NAV, selected: a || 0, railExpanded: true, size2: h - 100 })); break;
      case 'nav':
        at(0, h - NAV_H, P({
          kind: 'bottomNav',
          tabs: (b || NAV).map((t) => (Array.isArray(t) ? { icon: t[0], label: t[1] } : t)),
          selected: a || 0,
          hideOnScroll: false,
        }));
        break;
      case 'search': here(P({ kind: 'searchBar', label: a || '', icon: 'search', icon2: b || null })); y += 68; break;
      case 'btn': here(P({ kind: 'button', label: a, icon: b || null, variant: c || 'filled', size: d || CONTENT_W })); y += 68; break;
      case 'card': here(P({ kind: 'card', label: a, supporting: (b || '').slice(0, 56), icon: c || 'restaurant' })); y += 237; break;
      // A helper line is drawn below the 56 dp field box, so it needs its own room.
      case 'field': here(P({ kind: 'textField', label: a, supporting: b || '', icon: c || null, variant: d || 'outlined' })); y += b ? 88 : 68; break;
      // Bounded free-text area: a filled multi-line field with the counter inside its trailing edge.
      case 'area': {
        at(bodyX, y, P({ kind: 'box', size: cw, size2: 112, radiusTop: 16, radiusBottom: 16, fill: 'surfaceContainerHighest' }));
        at(bodyX + 16, y + 10, P({ kind: 'text', label: a, size: 12 }));
        if (d) at(bodyX + 16, y + 34, P({ kind: 'text', label: d, size: 16 }));
        if (c) at(bodyX + cw - 72, y + 84, P({ kind: 'text', label: c, size: 12 }));
        if (b) at(bodyX + 16, y + 116, P({ kind: 'text', label: b, size: 12 }));
        y += 112 + (b ? 24 : 12);
        break;
      }
      case 'prog': here(P({ kind: 'linearProgress', value: a })); y += 40; break;
      // Stepped progress: a segment per step, so the flow reads as steps rather
      // than as a percentage (ADD.OFFER.SEQUENCED.001).
      case 'steps': push(bodyX, y + 12, 'x', segments(a, b)); y += 40; break;

      // Grouped tag suggestions: a toned band with its own title, supporting
      // text, tag chips and an optional trailing glyph
      // (ADD.OFFER.DESCRIPTION.TAGS.001-R18, ADD.OFFER.TAGS.SUGGESTIONS.001-R8).
      case 'panel': {
        const panelH = (typeof f === 'number' && f) || 100;
        at(bodyX, y, P({ kind: 'box', size: cw, size2: panelH, radiusTop: 20, radiusBottom: 20, fill: e || 'mint' }));
        at(bodyX + 16, y + 10, P({ kind: 'text', label: a, size: 14, bold: true }));
        if (b) at(bodyX + 16, y + 32, P({ kind: 'text', label: b, size: 12 }));
        push(bodyX + 16, y + 46, 'x', (c || []).map((ch) =>
          P({ kind: 'chip', label: ch[0], icon: ch[1] || null, variant: ch[2] || 'filled', checked: ch[3] === true })));
        if (d) at(bodyX + cw - 56, y + 26, P({ kind: 'iconButton', icon: d, variant: 'standard' }));
        y += panelH + 8;
        break;
      }
      // Drawn notice band: a pill with a leading glyph and one line of text,
      // or, with d='plain', the same row without its container (the
      // visible-to-others notice of the Details step, APP.M3E.001-R11).
      case 'band': {
        const plain = d === 'plain';
        if (!plain) at(bodyX, y, P({ kind: 'box', size: cw, size2: 44, radiusTop: 22, radiusBottom: 22, fill: c || 'mint' }));
        at(bodyX + (plain ? 8 : 16), y - 2, P({ kind: 'iconButton', icon: b || 'verified_user', variant: 'standard' }));
        at(bodyX + (plain ? 56 : 64), y + 12, P({ kind: 'text', label: a || '', size: 14 }));
        y += plain ? 48 : 56;
        break;
      }
      // Right-aligned field counter parked under a field (the caller parks the
      // cursor with 'at'); the live counter itself is the screen's to draw.
      case 'rcounter':
        at(bodyX + cw - 72, y, P({ kind: 'text', label: a || '', size: 12, align: 'right', width: 72 }));
        break;
      // Reserved free band for a screen-drawn extra (banner, status surface).
      case 'gap': y += a || 0; break;
      case 'sw': here(P({ kind: 'switch', label: a, checked: b === true, size: CONTENT_W })); y += 60; break;
      case 'load': here(P({ kind: 'loadingIndicator', label: a || '' })); y += 62; break;
      case 'snack': at(Math.round((w - 344) / 2), c !== undefined ? c : (hasNav ? FOOTER_TOP : h) - 8 - SNACK_H, P({ kind: 'snackbar', label: a, supporting: b || '' })); break;
      // The extended FAB is text-sized; keep its right edge on the 16 dp margin, clear of the snackbar rail.
      case 'efab': at(w - GUTTER - (66 + Math.round(8.6 * (a || '').length)), c || 668, P({ kind: 'extendedFab', label: a, icon: b || 'add', collapseOnScroll: true })); break;

      // Photo position: one point per photo at a fixed slot, centered like the
      // app's indicator (a dot row), not numbered chips.
      case 'points': {
        const count = a || 1;
        const total = count * 8 + Math.max(0, count - 1) * 8;
        push(Math.round((w - total) / 2), y, 'x', Array.from({ length: count }, (_, index) =>
          P({ kind: 'box', size: 8, size2: 8, radiusTop: 4, radiusBottom: 4, checked: index === (b || 0) })));
        y += 20;
        break;
      }

      case 'tabs':
        here(P({ kind: 'tabs', tabs: (b || []).map((label) => ({ label })), selected: a || 0, size: cw }));
        y += 60;
        break;

      // Immersive feed: the photo is the page. It starts `b` dp below the top
      // edge (the band above it is the immersive chrome) and reaches the bottom.
      case 'bleed': {
        const top = b || 0;
        at(0, top, P({ kind: 'image', label: a || '', size: w, size2: h - top }));
        break;
      }

      // Vertical action rail; availability actions carry their count under the glyph.
      case 'actrail': {
        // A count sits in a badge under its button, so the buttons after it
        // drop by the badge's extra height instead of overlapping it.
        let drop = 0;
        (a || []).forEach(([icon, variant, count], i) => {
          const top = (b ?? 300) + i * 72 + drop;
          at(w - GUTTER - 56, top, P({ kind: 'iconButton', icon, variant: variant || 'tonal' }));
          // The count is centered under its button, in the button's own 48 dp slot.
          if (count !== undefined) {
            at(w - GUTTER - 56, top + 56, P({ kind: 'text', label: String(count), size: 12, align: 'center', width: 48 }));
            drop += 8;
          }
        });
        break;
      }

      // Skeleton preview of the immersive text overlay: three gray bars where
      // the title, subtitle and description lines will appear.
      case 'skellines': {
        const bars = [[280, 18], [236, 14], [196, 14]];
        bars.forEach(([bw, bh], i) => {
          at(bodyX, y + (i === 0 ? 0 : 24 + (i - 1) * 22), P({ kind: 'box', size: bw, size2: bh, radiusTop: bh / 2, radiusBottom: bh / 2, fill: 'skeleton' }));
        });
        break;
      }

      // Skeleton preview of the vertical action rail: a gray circle per rail
      // action (plus a small bar for the availability counts), at the rail's
      // own positions.
      case 'skelrail':
        (a || []).forEach((entry, i) => {
          const top = (b ?? 300) + i * 72;
          const x = w - GUTTER - 56;
          at(x, top, P({ kind: 'box', size: 48, size2: 48, radiusTop: 24, radiusBottom: 24, fill: 'skeleton' }));
          if (entry[2] !== undefined) at(x + 14, top + 54, P({ kind: 'box', size: 20, size2: 8, radiusTop: 4, radiusBottom: 4, fill: 'skeleton' }));
        });
        break;

      // Skeleton placeholder box (loading frames): a gray rounded rectangle of
      // the given size at the content margin, advancing the flow cursor past it.
      case 'skelbox': {
        const [bw, bh, br] = [a, b, c];
        at(bodyX, y, P({ kind: 'box', size: bw, size2: bh, radiusTop: br, radiusBottom: br, fill: 'skeleton' }));
        y += bh + 16;
        break;
      }

      // Park the flow cursor for overlaid content.
      case 'at': y = a; break;

      case 'chips':
        push(bodyX, y, 'x', (a || []).map((ch) =>
          P({ kind: 'chip', label: ch[0], icon: ch[1] || null, variant: ch[2] || 'filled', checked: ch[3] === true })));
        y += 44;
        break;

      // Centered chip row (for example the guest mark in the header row, OFFERS.GUEST.001-R8);
      // widths are estimated from the labels, as for the extended FAB above.
      case 'chipc': {
        const list = a || [];
        const widths = list.map((ch) => 48 + Math.round(6.5 * String(ch[0] || '').length));
        const total = widths.reduce((sum, width) => sum + width, 0) + Math.max(0, list.length - 1) * 8;
        push(Math.round((w - total) / 2), y, 'x', list.map((ch) =>
          P({ kind: 'chip', label: ch[0], icon: ch[1] || null, variant: ch[2] || 'filled', checked: ch[3] === true })));
        y += 44;
        break;
      }

      // Button captions with an icon need about 178 dp each: runs wrap every `cols` items (2 by default).
      case 'btns': {
        const list = a || [];
        const cols = b || 2;
        const rows = [];
        for (let i = 0; i < list.length; i += cols) rows.push(list.slice(i, i + cols));
        rows.forEach((row, ri) => {
          const width = row.length === 1 ? cw : Math.floor((cw - (row.length - 1) * 8) / row.length);
          push(bodyX, y + ri * 68, 'x', buttons(row, width));
        });
        y += rows.length * 68;
        break;
      }

      case 'txt': {
        const size = b || 16;
        here(P({ kind: 'text', label: a, size, bold: c === true }));
        y += Math.round(size * 1.4) + 4;
        break;
      }

      case 'img': {
        const size = a || 340;
        at(Math.round((w - size) / 2), y, P({ kind: 'image', label: b || '', size }));
        y += size + 14;
        break;
      }

      case 'map':
      case 'cam': {
        const size2 = a || (tag === 'map' ? 260 : 300);
        here(P({ kind: tag === 'map' ? 'map' : 'camera', label: b || '', size: CONTENT_W, size2 }));
        y += size2 + 14;
        break;
      }

      case 'grid': {
        const rows = Math.ceil(a.length / 2);
        for (let r = 0; r < rows; r++) {
          a.slice(r * 2, r * 2 + 2).forEach((cell, ci) =>
            at(bodyX + ci * 196, y, P({ kind: 'card', label: cell[0], supporting: cell[1] || '', icon: cell[2] || 'restaurant', size: 182 })));
          y += 237;
        }
        break;
      }

      case 'list':
        push(bodyX, y, 'y', (a || []).map((r) =>
          P({
            kind: 'listItem',
            label: r[0],
            supporting: (r[1] || '').slice(0, 60),
            ...(typeof r[2] === 'number' ? { leadingNumber: r[2] } : { icon: r[2] || null }),
            icon2: r[3] || null,
          })));
        // A row whose supporting text carries a tag line is a three-line item.
        y += (a || []).reduce((total, r) => total + ((r[1] || '').includes('\n') ? 88 : 72), 0) + 14;
        break;

      case 'radios':
        (a || []).forEach((r, i) => at(bodyX, y + i * 40, P({ kind: 'radio', label: r[0], checked: r[1] === true })));
        y += (a || []).length * 40 + 12;
        break;

      case 'sel':
        here(P({ kind: 'select', label: a, tabs: (b || []).map((label) => ({ label })), selected: c, supporting: d || '' }));
        y += d ? 88 : 68;
        break;

      case 'dlg':
        at(Math.round((w - 312) / 2), Math.round((h - 220) / 2), P({ kind: 'dialog', label: a, supporting: (b || '').slice(0, 90), icon: c || null }));
        break;

      case 'sheet': {
        const hh = a || 260;
        const top = c ?? h - hh;
        at(0, top, P({ kind: 'box', checked: true, size: w, size2: hh, radiusTop: b ?? 28 }));
        y = top + GUTTER;
        break;
      }

      default:
        throw new Error(`unknown part in ${s.id}: ${tag}`);
    }
  }
  return out;
}

export function build(screens) {
  const frames = [];
  const groups = [];
  let cursor = 0;

  for (const s of screens) {
    const w = s.w || 412;
    const h = s.h || 892;
    frames.push({ id: s.id, name: s.name, x: cursor, y: 0, w, h, note: s.note });
    groups.push(...layout(s, w, h, cursor));
    cursor += w + 80;
  }

  return {
    title: 'DealsSeeker — Complete spec design',
    brief:
      'Offers, Add Offer, My Account, Suggestions, Reports, Favorites, Shell, all required states and the adaptive presentations, built to the approved DealsSeeker specs. Material 3 Expressive, coral palette, light and dark. The Login frame (ac_login) is the first approved reference view of the desired M3E UI/UX and its true design; the remaining views adopt that design language frame by frame.',
    frame: 'phone',
    platform: 'android',
    paletteKey: 'coral',
    dynamicColor: true,
    theme: THEME,
    frames,
    groups,
  };
}
