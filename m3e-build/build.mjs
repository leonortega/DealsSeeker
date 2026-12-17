import { writeFileSync } from 'node:fs';
import { build } from './engine.mjs';
import { offersScreens } from './screens-offers.mjs';
import { addOfferScreens, accountScreens } from './screens-add-account.mjs';
import { feedbackScreens, adaptiveScreens } from './screens-feedback.mjs';

const doc = build([...offersScreens, ...addOfferScreens, ...accountScreens, ...feedbackScreens, ...adaptiveScreens]);

// Frame ids a button label can jump to. 'back' is a pseudo-target handled by the canvas.
// Icons that open a frame (or 'back').


// Validation: what the canvas build needs to be loadable and navigable.
const problems = [];
const ids = new Set();
const frameIds = new Set();
const addId = (kind, id) => (ids.has(id) ? problems.push(`duplicate ${kind} id ${id}`) : ids.add(id));

for (const f of doc.frames) { addId('frame', f.id); frameIds.add(f.id); }

let itemCount = 0;
for (const g of doc.groups) {
  addId('group', g.id);
  for (const it of g.items) {
    itemCount++;
    addId('item', it.id);
    for (const target of [it.action, ...Object.values(it.actions || {})]) {
      if (target && target.to !== 'back' && !frameIds.has(target.to)) problems.push(`item ${it.id} -> unknown frame ${target.to}`);
    }
  }
  const inside = doc.frames.filter((f) => g.x >= f.x - 2 && g.x <= f.x + f.w + 2 && g.y >= f.y - 2 && g.y <= f.y + f.h + 2);
  if (inside.length !== 1) problems.push(`group ${g.id} sits in ${inside.length} frames (x=${g.x}, y=${g.y})`);
  if (inside.length === 1 && g.y > inside[0].y + inside[0].h - 24) problems.push(`group ${g.id} starts too close to frame bottom (y=${g.y}, frame h=${inside[0].h})`);
}

for (let i = 0; i < doc.frames.length; i++) {
  for (const b of doc.frames.slice(i + 1)) {
    const a = doc.frames[i];
    if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) {
      problems.push(`frames overlap: ${a.id} / ${b.id}`);
    }
  }
}

const json = JSON.stringify(doc);
writeFileSync(new URL('./design.json', import.meta.url), json);

console.log(JSON.stringify({
  ok: problems.length === 0,
  problems: problems.slice(0, 40),
  frameCount: doc.frames.length,
  groupCount: doc.groups.length,
  itemCount,
  bytes: json.length,
}, null, 2));
