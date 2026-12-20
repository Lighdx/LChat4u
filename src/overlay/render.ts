import { PLATFORM_ICON } from '../shared/icons';
import { el } from '../shared/util';
import { BADGE_ICON } from './badges';
import { findEmote } from './emotes/store';
import { opt } from './options';
import type { ChatMessage, Cheer, Emote, Part, Platform } from './types';

const chat = document.getElementById('chat')!;

const BOTS = new Set([
  'nightbot', 'streamelements', 'streamlabs', 'moobot', 'fossabot', 'wizebot', 'botrix', 'botrixoficial',
  'kickbot', 'sery_bot', 'soundalerts', 'streamlootsbot', 'pokemoncommunitygame', 'own3d', 'kofistreambot',
  'tangiabot', 'blerp', 'frostytoolsdotcom', 'commanderroot', 'creatisbot', 'lumiastream',
  ...opt.botnames.toLowerCase().split(',').map((s) => s.trim()).filter(Boolean)
]);
export const isBot = (login: string) => BOTS.has(login.toLowerCase());

const queue: ChatMessage[] = [];
let scheduled = false;

export function addMessage(m: ChatMessage) {
  if (opt.hidecmd && m.raw.trim().startsWith('!')) return;
  if (!opt.bots && isBot(m.login ?? m.name)) return;
  queue.push(m);
  if (queue.length > opt.max) queue.splice(0, queue.length - opt.max);
  if (!scheduled) {
    scheduled = true;
    requestAnimationFrame(flush);
  }
}

function flush() {
  scheduled = false;
  const frag = document.createDocumentFragment();
  for (const m of queue.splice(0)) frag.append(buildRow(m));
  const before = chat.offsetHeight;
  chat.append(frag);
  prune(smoothPush(chat.offsetHeight - before));
}

let push: Animation | null = null;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

function smoothPush(added: number): number {
  if (!opt.smooth || added <= 0 || reducedMotion.matches) return 0;
  let from = added;
  if (push?.playState === 'running') {
    from += new DOMMatrixReadOnly(getComputedStyle(chat).transform).m42;
    push.cancel();
  }
  from = Math.min(from, window.innerHeight * 0.25);
  push = chat.animate([{ transform: `translateY(${from}px)` }, { transform: 'translateY(0)' }], {
    duration: 180,
    easing: 'cubic-bezier(.2, .7, .3, 1)'
  });
  push.onfinish = () => prune(0);
  return from;
}

function prune(shifted = 0) {
  while (chat.childElementCount > opt.max) chat.firstElementChild!.remove();
  const limit = window.innerHeight * 1.25 + shifted;
  while (chat.childElementCount > 1 && chat.offsetHeight - (chat.firstElementChild as HTMLElement).offsetHeight > limit) {
    chat.firstElementChild!.remove();
  }
}

export function removeWhere(test: (d: DOMStringMap) => boolean) {
  for (const row of [...chat.children] as HTMLElement[]) {
    if (!row.dataset.removing && test(row.dataset)) collapse(row);
  }
}

function collapse(row: HTMLElement) {
  if (!opt.smooth || reducedMotion.matches) return row.remove();
  row.dataset.removing = '1';
  const cs = getComputedStyle(row);
  const content = row.getBoundingClientRect().height - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
  row.style.overflow = 'hidden';
  const anim = row.animate(
    [
      { height: `${content}px`, paddingTop: cs.paddingTop, paddingBottom: cs.paddingBottom, opacity: 1 },
      { height: '0px', paddingTop: '0px', paddingBottom: '0px', opacity: 0 }
    ],
    { duration: 200, easing: 'cubic-bezier(.2, .7, .3, 1)', fill: 'forwards' }
  );
  anim.onfinish = () => row.remove();
}

function img(src: string, cls: string, alt = '') {
  const i = el('img', cls);
  i.src = src;
  i.alt = alt;
  i.decoding = 'async';
  i.onerror = () => i.remove();
  return i;
}

function emoteNode(host: HTMLElement, e: Emote, stackOn: HTMLElement | null): HTMLElement {
  if (e.zw && stackOn) {
    stackOn.append(img(e.url, '', e.name));
    return stackOn;
  }
  const wrap = el('span', 'emote');
  wrap.append(img(e.url, '', e.name));
  host.append(wrap);
  return wrap;
}

function cheerNode(host: HTMLElement, c: Cheer) {
  const wrap = el('span', 'cheer');
  const i = el('img');
  i.src = c.url;
  i.alt = c.raw;
  i.decoding = 'async';
  i.onerror = () => wrap.replaceWith(c.raw);
  const bits = el('span', 'bits', String(c.amount));
  bits.style.color = c.color;
  wrap.append(i, bits);
  host.append(wrap);
}

function appendParts(host: HTMLElement, parts: Part[], platform: Platform) {
  let last: HTMLElement | null = null;
  let buf = '';
  const flushText = () => {
    if (buf) host.append(buf);
    buf = '';
  };
  for (const p of parts) {
    if (p.t === 'emote') {
      flushText();
      last = emoteNode(host, p, null);
      continue;
    }
    if (p.t === 'cheer') {
      flushText();
      last = null;
      cheerNode(host, p);
      continue;
    }
    for (const word of p.v.split(/(\s+)/)) {
      if (!word) continue;
      if (/^\s+$/.test(word)) { buf += word; continue; }
      const e = findEmote(word, platform);
      if (!e) { buf += word; last = null; continue; }
      if (e.zw && last) { buf = ''; emoteNode(host, e, last); }
      else { flushText(); last = emoteNode(host, e, null); }
    }
  }
  flushText();
}

function buildRow(m: ChatMessage): HTMLElement {
  const row = el('div', `msg${opt.anim !== 'none' ? ' anim-' + opt.anim : ''}${m.action ? ' action' : ''}`);
  row.dataset.p = m.platform;
  if (m.id) row.dataset.id = m.id;
  if (m.uid) row.dataset.uid = m.uid;

  const meta = el('span', 'meta');
  meta.append(img(PLATFORM_ICON[m.platform], 'plat', m.platform));
  const icons = BADGE_ICON[m.platform] ?? {};
  for (const b of m.badges) {
    if (b.url) meta.append(img(b.url, 'badge', b.title));
    else if (b.type && icons[b.type]) meta.append(img(icons[b.type], 'badge', b.type));
  }
  const name = el('span', m.owner ? 'name owner' : 'name', m.name);
  if (!m.owner) name.style.color = m.color;
  meta.append(name, m.action ? ' ' : el('span', 'sep', ':'));
  row.append(meta);

  const text = el('span', 'text');
  if (m.action) text.style.color = m.color;
  appendParts(text, m.parts, m.platform);
  row.append(text);

  if (opt.fade > 0) setTimeout(() => fadeOut(row), opt.fade * 1000);
  return row;
}

function fadeOut(row: HTMLElement) {
  if (!row.isConnected || row.classList.contains('out')) return;
  row.classList.add('out');
  setTimeout(() => row.remove(), 650);
}