'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const p2 = n => String(n).padStart(2, '0');
const JOURS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const CAT = { repertoire: 'Répertoire', communique: 'Communiqué', message: 'Encouragement', autre: 'Autre' };
const maj = s => s[0].toUpperCase() + s.slice(1);

/* ---------- Dates ---------- */
const iso = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
const loc = s => { const [a, b] = s.split('T'), [y, m, d] = a.split('-').map(Number), [h, n] = (b || '00:00').split(':').map(Number); return new Date(y, m - 1, d, h, n); };
const dow = d => (d.getDay() + 6) % 7 + 1;
const plus = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const lundi = d => plus(d, 1 - dow(d));
const aPreparer = () => iso(plus(lundi(new Date()), 7));
const heure = d => d.getHours() + '\u00a0h' + (d.getMinutes() ? '\u00a0' + p2(d.getMinutes()) : '');
const hTxt = t => heure(loc('2026-01-01T' + t));
const jm = d => (d.getDate() === 1 ? '1er' : d.getDate()) + ' ' + MOIS[d.getMonth()];
const semaine = k => { const a = loc(k), b = plus(a, 6); return (a.getMonth() === b.getMonth() ? (a.getDate() === 1 ? '1er' : a.getDate()) : jm(a)) + ' au ' + jm(b); };
function quand(d) {
  const n = Math.round((plus(d, 0) - plus(new Date(), 0)) / 864e5);
  const j = n === 0 ? "aujourd'hui" : n === 1 ? 'demain' : n === -1 ? 'hier' : n > 1 && n < 7 ? JOURS[dow(d) - 1] : JOURS[dow(d) - 1] + ' ' + jm(d);
  return j + ' à ' + heure(d);
}
function reste(ms) {
  const m = Math.max(0, Math.floor(ms / 6e4)), h = Math.floor(m / 60);
  return h >= 24 ? Math.floor(h / 24) + ' j ' + h % 24 + '\u00a0h' : h ? h + '\u00a0h\u00a0' + p2(m % 60) : m + ' min';
}

/* ---------- État ---------- */
let S, page = 'accueil', semVue = null, filtre = 'Tous', brouillon = null;
function lire() {
  let s = null;
  try { s = JSON.parse(Native.load()); } catch (e) { }
  if (!s || !s.rules) {
    s = { v: 1, created: Date.now(), group: 'Glad', sign: '', theme: 'auto', rules: REGLES.map(r => ({ on: true, ...r })), coms: [], lists: {}, library: [], done: {}, snoozes: [],
      messages: MESSAGES.map(([cat, text], i) => ({ id: 'm' + i, cat, text })) };
    S = s; sauver();
  }
  S = s;
}
function sauver() { if (!Native.save(JSON.stringify(S))) toast("L'enregistrement a échoué. Vérifie l'espace libre du téléphone."); }
const liste = k => S.lists[k] || { songs: [], note: '' };
const maListe = k => S.lists[k] || (S.lists[k] = { songs: [], note: '' });
const envoyee = k => liste(k).sentAt > 0;
const enCours = () => S.coms.filter(c => !c.doneAt).sort((a, b) => (a.at || '9') < (b.at || '9') ? -1 : 1);
const duJour = () => { const n = new Date(); return S.messages.length ? S.messages[Math.floor((n - n.getTimezoneOffset() * 6e4) / 864e5) % S.messages.length] : null; };
const faitJour = r => r.cat === 'repertoire' ? envoyee(aPreparer()) : S.done[r.id] === iso(new Date());
const tombe = (r, d) => r.on && (r.date ? r.date === iso(d) : r.days.includes(dow(d)));
function eteindre(k) { S.rules.forEach(r => { if (r.cat === 'repertoire' && k === aPreparer()) Native.cancel(r.id); }); }

/* ---------- Icônes ---------- */
const I = {
  accueil: 'M4 11.5 12 5l8 6.5V20h-5.5v-5h-5v5H4z', repertoire: 'M9 18V6l11-2v12M9 18a2.7 2.3 0 1 1-5.4 0A2.7 2.3 0 0 1 9 18zM20 16a2.7 2.3 0 1 1-5.4 0 2.7 2.3 0 0 1 5.4 0z',
  communique: 'M4 10v4h3l8 4.5v-13L7 10zM18.5 9.5a4 4 0 0 1 0 5M8 14l1.5 5H12', message: 'M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7.4 4.2 4.2 0 0 1 19.500 10C19.500 15.400 12 20 12 20z',
  autre: 'M6 17V11a6 6 0 0 1 12 0v6l1.500 1.500h-15zM10 21h4', plus: 'M12 5v14M5 12h14', croix: 'M6 6l12 12M18 6 6 18', ok: 'M5 12.500l4.500 4.500L19 7.500',
  gauche: 'M15 5l-7 7 7 7', droite: 'M9 5l7 7-7 7', haut: 'M6 15l6-6 6 6', bas: 'M6 9l6 6 6-6', reglages: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.500v5M9 14.500v5',
  envoi: 'M4 12 20 4l-5 16-4-6.500zM11 13.500 20 4', copie: 'M9 9h11v11H9zM5 15H4V4h11v1', lien: 'M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.700-5.700l-1 1M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.700 5.700l1-1', crayon: 'M4 20l1-4L16 5l3 3L8 19z'
};
const ic = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${I[n]}"/></svg>`;
const pastille = c => `<span class="past c-${c}">${ic(c)}</span>`;

/* ---------- La semaine en portée : un jour par mesure, une note par rappel, plus haute quand il est plus tard ---------- */
function portee() {
  const W = 360, w = [32, 32, 32, 32, 32, 76, 112], x0 = [6], now = new Date(), l0 = lundi(now), coul = { repertoire: '#F4B63F', communique: '#F0604D', message: '#6FD3BA', autre: '#9DB9F2' };
  w.forEach((v, i) => x0.push(x0[i] + v));
  const X = (i, m) => x0[i] + 7 + (w[i] - 13) * Math.min(1, Math.max(0, (m - 330) / 1110)), Y = m => 92 - 66 * Math.min(1, Math.max(0, (m - 330) / 1110));
  let s = `<svg viewBox="0 0 ${W} 124" role="img" aria-label="Les rappels de la semaine, du lundi au dimanche">`;
  for (let i = 0; i < 5; i++) s += `<path d="M6 ${32 + i * 14}H354" stroke="#fff" stroke-opacity=".17"/>`;
  for (let i = 1; i < 7; i++) s += `<path d="M${x0[i]} 32V88" stroke="#fff" stroke-opacity=".17"/>`;
  s += `<path d="M349.500 32V88" stroke="#F4B63F" stroke-width="1.500"/><path d="M353 32V88" stroke="#F4B63F" stroke-width="3.500"/>`;
  for (let i = 0; i < 7; i++) {
    const d = plus(l0, i), auj = i === dow(now) - 1;
    if (auj) s += `<rect x="${x0[i] + w[i] / 2 - 14}" y="100" width="28" height="20" rx="10" fill="#F4B63F"/>`;
    s += `<text x="${x0[i] + w[i] / 2}" y="114.500" text-anchor="middle" font-size="12" font-weight="${auj ? 750 : 550}" fill="${auj ? '#2A1C00' : '#A9C6BE'}">${maj(JOURS[i]).slice(0, 3)}</text>`;
    const notes = [];
    S.rules.forEach(r => tombe(r, d) && r.times.forEach(t => notes.push([t, r.cat, r.alarm])));
    enCours().forEach(c => c.at && c.at.slice(0, 10) === iso(d) && notes.push([c.at.slice(11), 'communique', c.alarm]));
    notes.sort((a, b) => a[0] < b[0] ? -1 : 1).forEach(([t, c, al]) => {
      const [h, n] = t.split(':').map(Number), m = h * 60 + n, x = X(i, m), y = Y(m), passe = plus(d, 0).getTime() + m * 6e4 < now;
      s += `<g fill="${coul[c]}" stroke="${coul[c]}" opacity="${passe || (c === 'repertoire' && envoyee(aPreparer())) ? .36 : 1}"><ellipse cx="${x}" cy="${y}" rx="4.300" ry="3.200" transform="rotate(-20 ${x} ${y})" stroke="none"/><path d="M${x + 3.700} ${y - 1}v-15${al ? 'q1 4 5 6' : ''}" fill="none" stroke-width="1.400"/></g>`;
    });
  }
  const k = dow(now) - 1, cx = X(k, now.getHours() * 60 + now.getMinutes());
  return s + `<path d="M${cx} 20V96" stroke="#fff" stroke-width="1.500" stroke-dasharray="2 3"/></svg>`;
}

/* ---------- Pages ---------- */
const P = {};
P.accueil = () => {
  const k = aPreparer(), l = liste(k), n = l.songs.length, now = new Date(), fin = loc(k), st = JSON.parse(Native.status()), cette = iso(lundi(now));
  const suite = JSON.parse(Native.next(4));
  let h = `<header><div class="top"><h1>${esc(S.group)}<p>${maj(JOURS[dow(now) - 1])} ${jm(now)}</p></h1><button class="rond" data-a="reglages" aria-label="Réglages">${ic('reglages')}</button></div>
  <div class="portee">${portee()}</div>`;
  if (envoyee(k)) h += `<div class="compte"><b>Liste envoyée</b></div><p class="etat">Marquée ${quand(new Date(l.sentAt))}. Les rappels du répertoire se taisent jusqu'à lundi.</p>
    <div class="rang"><button class="btn sc" data-a="page" data-v="repertoire">Voir la liste</button></div>`;
  else h += `<div class="compte"><b id="reb">${reste(fin - now)}</b><span>avant dimanche 23 h 59</span></div>
    <p class="etat">Chants du ${semaine(k)} : ${n ? n + (n > 1 ? ' chants prêts' : ' chant prêt') + ', liste pas encore envoyée.' : 'la liste est vide.'}</p>
    <div class="rang"><button class="btn or" data-a="page" data-v="repertoire">${n ? 'Vérifier et envoyer' : 'Préparer la liste'}</button></div>`;
  h += '</header><section>';
  if (!st.notifs) h += `<div class="alerte"><b>Les notifications sont bloquées.</b> Sans elles, aucun rappel ne peut s'afficher.<br><button class="btn" data-a="notifs">Autoriser les notifications</button></div>`;
  else if (!st.batterie) h += `<div class="alerte"><b>Une dernière autorisation.</b> Samsung peut endormir l'application et retarder les rappels.<br><button class="btn" data-a="batterie">Empêcher la mise en veille</button></div>`;
  if (!envoyee(cette) && S.created < loc(cette).getTime()) h += `<div class="carte"><div class="ligne">${pastille('repertoire')}<div class="m"><b>Liste de cette semaine en retard</b><small>Elle n'a pas été marquée comme envoyée.</small></div><button class="lien" data-a="semaine" data-v="${cette}">Ouvrir</button></div></div>`;
  const auj = S.rules.filter(r => tombe(r, now)), coms = enCours();
  h += `<h2>Aujourd'hui</h2><div class="carte">`;
  const lignes = [];
  coms.filter(c => c.at && loc(c.at) < plus(now, 1)).forEach(c => lignes.push(`<div class="ligne">${pastille('communique')}<button class="m" data-a="com" data-v="${c.id}"><b>${esc(c.title)}</b><small class="${loc(c.at) < now ? 't-communique' : ''}">${loc(c.at) < now ? 'À lancer depuis ' + quand(loc(c.at)).replace(' à ', ', ') : 'À lancer à ' + heure(loc(c.at))}</small></button><button class="coche" data-a="lance" data-v="${c.id}" aria-label="Marquer comme lancé">${ic('ok')}</button></div>`));
  auj.forEach(r => { const f = faitJour(r);
    lignes.push(`<div class="ligne ${f ? 'fait' : ''}">${pastille(r.cat)}<button class="m" data-a="ouvrir" data-v="${r.cat}"><b>${esc(r.title)}</b><small>${r.times.map(hTxt).join(' · ')}</small></button><button class="coche ${f ? 'ok' : ''}" data-a="fait" data-v="${r.id}" aria-label="${f ? 'Annuler' : 'Marquer comme fait'}">${ic('ok')}</button></div>`); });
  h += (lignes.join('') || '<p class="doux">Rien de prévu. Profites-en pour souffler.</p>') + '</div></section>';
  h += `<section><h2>Prochains rappels</h2><div class="carte">` + (suite.map(e => `<div class="ligne">${pastille(e.cat)}<div class="m"><b>${esc(e.title)}</b><small>${maj(quand(new Date(e.at)))}${e.alarm ? ' · alarme' : ''}</small></div></div>`).join('') || `<p class="doux">Aucun rappel actif. Active-les dans l'onglet Rappels.</p>`) + '</div></section>';
  return h;
};
const chantTxt = s => [s.by, s.key && 'ton ' + s.key, s.lead && 'lead ' + s.lead].filter(Boolean).join(' · ');
P.repertoire = () => {
  const k = semVue || aPreparer(), l = liste(k), prec = iso(plus(loc(k), -7)), dl = new Date(loc(k) - 6e4), futur = k > aPreparer();
  let h = `<header><div class="top"><h1>Répertoire</h1></div><div class="sem"><button class="rond" data-a="semaine" data-v="${prec}" aria-label="Semaine précédente">${ic('gauche')}</button>
  <div><b>${semaine(k)}</b><small>${l.sentAt ? 'Envoyée ' + quand(new Date(l.sentAt)) : dl < new Date() ? 'Non envoyée' : 'À envoyer avant dimanche ' + dl.getDate() + ', 23\u00a0h\u00a059'}</small></div>
  <button class="rond" data-a="semaine" data-v="${iso(plus(loc(k), 7))}" ${futur ? 'disabled style="opacity:.3"' : ''} aria-label="Semaine suivante">${ic('droite')}</button></div></header><section>`;
  if (!l.songs.length) h += `<div class="carte vide"><h3>Aucun chant pour cette semaine</h3><p class="doux">Ajoute les chants que l'équipe doit travailler, puis envoie la liste.</p>
    <button class="btn or" data-a="chant">${ic('plus')}Ajouter un chant</button>${liste(prec).songs.length ? `<br><button class="btn" data-a="reprendre" data-v="${prec}">Reprendre la semaine d'avant</button>` : ''}</div>`;
  else {
    h += l.songs.map((s, i) => `<div class="carte ligne" style="padding:10px 8px 10px 14px"><span class="num">${i + 1}</span><button class="m" data-a="chant" data-v="${s.id}"><b>${esc(s.title)}</b><small>${esc(chantTxt(s)) || 'Touche pour compléter'}</small></button>
    ${s.link ? `<button class="rond doux" data-a="lien" data-v="${esc(s.link)}" aria-label="Ouvrir le lien">${ic('lien')}</button>` : ''}
    <div class="fl"><button data-a="monter" data-v="${i}" ${i ? '' : 'disabled'} aria-label="Monter">${ic('haut')}</button><button data-a="descendre" data-v="${i}" ${i < l.songs.length - 1 ? '' : 'disabled'} aria-label="Descendre">${ic('bas')}</button></div></div>`).join('');
    h += `<div class="rang" style="margin:4px 0 10px"><button class="btn" data-a="chant">${ic('plus')}Chant</button><button class="btn" data-a="consigne">${ic('crayon')}Consigne</button></div>`;
    if (l.note) h += `<button class="carte" style="width:100%" data-a="consigne"><small class="doux">Consigne pour l'équipe</small><p>${esc(l.note)}</p></button>`;
    h += `<button class="btn or" style="width:100%" data-a="envoyerListe">${ic('envoi')}${l.sentAt ? 'Renvoyer la liste' : 'Envoyer la liste'}</button>
    <button class="btn" style="width:100%;margin-top:10px" data-a="marquer">${l.sentAt ? 'Annuler « envoyée »' : 'Déjà envoyée autrement'}</button>`;
  }
  return h + '</section>';
};
P.communiques = () => {
  const a = enCours(), b = S.coms.filter(c => c.doneAt).sort((x, y) => y.doneAt - x.doneAt).slice(0, 30);
  let h = `<header><div class="top"><h1>Communiqués</h1><button class="rond" data-a="com" aria-label="Nouveau communiqué">${ic('plus')}</button></div></header><section>`;
  if (!a.length) h += `<div class="carte vide"><h3>Aucun communiqué à lancer</h3><p class="doux">Écris-le maintenant, choisis l'heure, et l'application te préviendra au bon moment.</p><button class="btn or" data-a="com">${ic('plus')}Nouveau communiqué</button></div>`;
  h += a.map(c => { const t = c.at && loc(c.at), r = t && t < new Date();
    return `<div class="carte"><button class="ligne" data-a="com" data-v="${c.id}">${pastille('communique')}<span class="m"><b>${esc(c.title)}</b><small class="${r ? 't-communique' : ''}">${t ? (r ? 'En retard : ' : '') + maj(quand(t)) : 'Sans date'}</small></span></button>
    ${c.text ? `<p class="doux" style="margin-top:10px;white-space:pre-wrap">${esc(c.text.length > 160 ? c.text.slice(0, 160) + '…' : c.text)}</p>` : ''}
    <div class="rang" style="margin-top:12px"><button class="btn plein" data-a="envoyerCom" data-v="${c.id}">${ic('envoi')}Envoyer</button><button class="btn" data-a="lance" data-v="${c.id}">${ic('ok')}Lancé</button></div></div>`; }).join('');
  if (b.length) h += `<h2 style="margin-top:20px">Déjà lancés</h2><div class="carte">` + b.map(c => `<button class="ligne" data-a="com" data-v="${c.id}"><span class="m"><b>${esc(c.title)}</b><small>Lancé ${quand(new Date(c.doneAt))}</small></span>${ic('droite')}</button>`).join('') + '</div>';
  return h + '</section>';
};
const carteMsg = (m, j) => `<div class="carte msg"><p>${esc(m.text)}</p><div class="bas"><span>${j ? 'Message du jour' : esc(m.cat)}</span><button class="lien" data-a="msg" data-v="${m.id}">Modifier</button><button class="lien" data-a="envoyerMsg" data-v="${m.id}">${ic('envoi')}Envoyer</button></div></div>`;
P.messages = () => {
  const d = duJour(), cats = ['Tous', ...new Set([...CATS_MSG, ...S.messages.map(m => m.cat)])];
  if (!cats.includes(filtre)) filtre = 'Tous';
  const l = S.messages.filter(m => (filtre === 'Tous' ? m !== d : m.cat === filtre));
  return `<header><div class="top"><h1>Messages<p>Pour encourager et rappeler l'équipe</p></h1><button class="rond" data-a="msg" aria-label="Nouveau message">${ic('plus')}</button></div></header><section>
  ${d && filtre === 'Tous' ? carteMsg(d, 1) : ''}<div class="puces defile" style="margin-top:14px">${cats.map(c => `<button class="puce ${c === filtre ? 'ici' : ''}" data-a="filtre" data-v="${esc(c)}">${esc(c)}</button>`).join('')}</div>
  ${l.map(m => carteMsg(m)).join('') || '<div class="carte vide"><h3>Aucun message ici</h3><p class="doux">Ajoute le tien avec le bouton +.</p></div>'}</section>`;
};
const joursTxt = r => r.date ? maj(JOURS[dow(loc(r.date)) - 1]) + ' ' + jm(loc(r.date)) : r.days.length === 7 ? 'Tous les jours' : r.days.slice().sort().map(d => maj(JOURS[d - 1]).slice(0, r.days.length > 2 ? 3 : 9)).join(', ');
P.rappels = () => {
  let h = `<header><div class="top"><h1>Rappels<p>${S.rules.filter(r => r.on).reduce((n, r) => n + r.times.length * (r.date ? 1 : r.days.length), 0)} rappels par semaine</p></h1><button class="rond" data-a="regle" aria-label="Nouveau rappel">${ic('plus')}</button></div></header><section>`;
  for (const c in CAT) {
    const l = S.rules.filter(r => r.cat === c);
    if (!l.length) continue;
    h += `<h2 style="margin-top:6px">${c === 'repertoire' ? 'Répertoire' : c === 'autre' ? 'Autres' : CAT[c] + 's'}</h2>` + l.map(r => `<div class="carte ligne ${r.on ? '' : 'off'}">${pastille(c)}<button class="m" data-a="regle" data-v="${r.id}"><b>${esc(r.title)}</b><small>${joursTxt(r)}<br>${r.times.map(hTxt).join(' · ')}${r.alarm ? ' · alarme' : ''}</small></button><button class="inter ${r.on ? 'oui' : ''}" role="switch" aria-checked="${!!r.on}" data-a="bascule" data-v="${r.id}" aria-label="Activer ${esc(r.title)}"></button></div>`).join('');
  }
  return h + `<button class="btn" style="width:100%;margin-top:4px" data-a="regle">${ic('plus')}Ajouter un rappel</button></section>`;
};
P.reglages = () => {
  const st = JSON.parse(Native.status());
  const et = (ok, t, d, a) => `<div class="ligne"><span class="coche ${ok ? 'ok' : ''}">${ic('ok')}</span><div class="m"><b>${t}</b><small>${ok ? 'En ordre' : d}</small></div>${ok ? '' : `<button class="lien" data-a="${a}">Autoriser</button>`}</div>`;
  return `<header><div class="top"><button class="rond" data-a="page" data-v="accueil" aria-label="Retour">${ic('gauche')}</button><h1>Réglages</h1></div></header>
  <section><h2>Groupe</h2><div class="carte"><label style="margin-top:0" for="g">Nom du groupe</label><input id="g" data-c="group" value="${esc(S.group)}" maxlength="40">
  <label for="sg">Signature des envois <i>(facultatif)</i></label><input id="sg" data-c="sign" value="${esc(S.sign)}" placeholder="Exemple : La coordination" maxlength="60"></div></section>
  <section><h2>Fiabilité des rappels</h2><div class="carte">${et(st.notifs, 'Notifications', "Bloquées : aucun rappel ne s'affiche", 'notifs')}${et(st.batterie, 'Toujours actif', 'Android peut retarder les rappels', 'batterie')}</div>
  <div class="carte"><b>Essayer</b><p class="doux">Touche un bouton, puis verrouille le téléphone. Le rappel arrive en 5 secondes.</p><div class="rang" style="margin-top:12px"><button class="btn" data-a="essai" data-v="0">Rappel</button><button class="btn" data-a="essai" data-v="1">Alarme</button></div>
  <button class="lien" style="padding:0;margin-top:8px" data-a="sons">Changer les sons</button></div></section>
  <section><h2>Apparence</h2><div class="puces">${[['auto', 'Automatique'], ['jour', 'Jour'], ['nuit', 'Nuit']].map(([v, t]) => `<button class="puce ${S.theme === v ? 'ici' : ''}" data-a="theme" data-v="${v}">${t}</button>`).join('')}</div>
  <p class="doux" style="margin:24px 4px 0">Glad Rappels 1.0. Tout reste sur ton téléphone : l'application n'a pas accès à Internet.</p></section>`;
};

/* ---------- Affichage ---------- */
const NAV = [['accueil', 'Accueil', 'accueil'], ['repertoire', 'Répertoire', 'repertoire'], ['communiques', 'Communiqués', 'communique'], ['messages', 'Messages', 'message'], ['rappels', 'Rappels', 'autre']];
function theme() {
  const n = S.theme === 'nuit' || (S.theme === 'auto' && matchMedia('(prefers-color-scheme:dark)').matches);
  document.documentElement.dataset.t = n ? 'nuit' : 'jour';
  Native.bars('#0E3B39', !n, n ? '#102625' : '#FFFFFF');
}
function rendre(haut) {
  const y = haut ? 0 : scrollY;
  $('#page').innerHTML = P[page]();
  $('#nav').innerHTML = NAV.map(([v, t, i]) => `<button data-a="page" data-v="${v}" class="${v === page ? 'ici' : ''}" ${v === page ? 'aria-current="page"' : ''}><span>${ic(i)}</span>${t}</button>`).join('');
  scrollTo(0, y);
}
let tt;
function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('vu'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('vu'), 2800); }
function feuille(titre, corps) {
  const e = $('#sheet'), deja = !e.hidden, y = deja ? e.firstChild.scrollTop : 0;
  e.innerHTML = `<div class="feuille ${deja ? 'fixe' : ''}" role="dialog" aria-modal="true" aria-label="${esc(titre)}"><div class="tete"><h2>${esc(titre)}</h2><button class="rond" data-a="fermer" aria-label="Fermer">${ic('croix')}</button></div>${corps}</div>`;
  e.hidden = false; e.firstChild.scrollTop = y; document.body.style.overflow = 'hidden';
}
function fermer() { $('#sheet').hidden = true; $('#sheet').innerHTML = ''; brouillon = null; document.body.style.overflow = ''; }
const v = id => $('#' + id).value.trim();
function erreur(id, t) { const e = $('#' + id); if (!e.nextElementSibling || !e.nextElementSibling.classList.contains('err')) e.insertAdjacentHTML('afterend', `<p class="err">${t}</p>`); e.scrollIntoView({ block: 'center' }); e.focus(); }

/* ---------- Textes envoyés ---------- */
const net = s => String(s).replace(/\*/g, '').trim();
function texteListe(k) {
  const l = liste(k);
  return `*${net(S.group).toUpperCase()} · Chants à travailler*\nSemaine du ${semaine(k)}\n\n` + l.songs.map((s, i) => `${i + 1}. *${net(s.title)}*` + (chantTxt(s) ? `\n    ${chantTxt(s)}` : '') + (s.note ? `\n    ${s.note}` : '') + (s.link ? `\n    ${s.link}` : '')).join('\n') + (l.note ? `\n\n${l.note}` : '') + (S.sign ? `\n\n${S.sign}` : '');
}
const texteCom = c => `*COMMUNIQUÉ · ${net(S.group).toUpperCase()}*\n*${net(c.title)}*` + (c.text ? `\n\n${c.text}` : '') + (S.sign ? `\n\n${S.sign}` : '');
const texteMsg = m => m.text + (S.sign ? `\n\n${S.sign}` : '');
let envoi = null;
function envoyer(type, id) {
  const t = type === 'liste' ? texteListe(id) : type === 'com' ? texteCom(S.coms.find(c => c.id === id)) : texteMsg(S.messages.find(m => m.id === id));
  envoi = { type, id, t };
  feuille("Envoyer à l'équipe", `<div class="apercu">${esc(t)}</div><div class="rang"><button class="btn or" data-a="partir" data-v="1">${ic('envoi')}WhatsApp</button><button class="btn" data-a="partir" data-v="0">Autre</button><button class="btn" data-a="copier" aria-label="Copier" style="flex:none;padding:10px 14px">${ic('copie')}</button></div>`);
}
function demander() {
  if (envoi.type === 'msg') { fermer(); return; }
  const l = envoi.type === 'liste';
  feuille(l ? 'La liste est bien partie ?' : 'Le communiqué est bien parti ?', `<p class="doux">${l ? "Si oui, les rappels du répertoire s'arrêtent pour cette semaine." : 'Si oui, il passe dans « Déjà lancés » et ne sonnera plus.'}</p><div class="rang"><button class="btn or" data-a="parti">Oui, c'est envoyé</button><button class="btn" data-a="fermer">Pas encore</button></div>`);
}

/* ---------- Formulaires ---------- */
const TONS = ['Do', 'Do♯', 'Ré', 'Mi♭', 'Mi', 'Fa', 'Fa♯', 'Sol', 'La♭', 'La', 'Si♭', 'Si'];
function fChant(id) {
  const k = semVue || aPreparer(), s = liste(k).songs.find(x => x.id === id) || { title: '', by: '', key: '', lead: '', note: '', link: '' };
  brouillon = { type: 'chant', id, k, key: s.key };
  const deja = liste(k).songs.map(x => x.title.toLowerCase()), bib = S.library.filter(b => !deja.includes(b.title.toLowerCase())).slice(0, 30);
  feuille(id ? 'Modifier le chant' : 'Ajouter un chant', (!id && bib.length ? `<div class="lab" style="margin-top:4px">Déjà chantés</div><div class="puces defile" style="margin-bottom:0">${bib.map(b => `<button class="puce" data-a="bib" data-v="${b.id}">${esc(b.title)}</button>`).join('')}</div>` : '') +
    `<label for="t">Titre du chant</label><input id="t" value="${esc(s.title)}" autocapitalize="sentences"><label for="b">Auteur ou recueil <i>(facultatif)</i></label><input id="b" value="${esc(s.by)}">
    <div class="lab">Tonalité <i>(facultatif)</i></div><div class="puces defile" id="tons" style="margin-bottom:0">${tons()}</div>
    <label for="l">Qui dirige le chant <i>(facultatif)</i></label><input id="l" value="${esc(s.lead)}"><label for="n">À travailler <i>(facultatif)</i></label><input id="n" value="${esc(s.note)}" placeholder="Exemple : refrain à 3 voix">
    <label for="u">Lien audio ou vidéo <i>(facultatif)</i></label><input id="u" value="${esc(s.link)}" inputmode="url" autocapitalize="off">
    <div class="rang" style="margin-top:22px">${id ? '<button class="btn rouge" data-a="supprimer">Retirer</button>' : '<button class="btn" data-a="valider" data-v="encore">Ajouter un autre</button>'}<button class="btn or" data-a="valider">${id ? 'Enregistrer' : 'Ajouter'}</button></div>`);
}
const tons = () => TONS.map(t => `<button class="puce ${brouillon.key === t ? 'ici' : ''}" data-a="ton" data-v="${t}">${t}</button>`).join('');
const AVANT = [[1440, 'La veille'], [180, '3 h avant'], [60, '1 h avant'], [15, '15 min avant']];
function fCom(id) {
  const d = new Date(Date.now() + 36e5), c = S.coms.find(x => x.id === id) || { title: '', text: '', at: iso(d) + 'T' + p2(d.getHours()) + ':00', before: [60], alarm: false };
  brouillon = { type: 'com', id, before: [...(c.before || [])], alarm: !!c.alarm };
  feuille(id ? 'Communiqué' : 'Nouveau communiqué', `<label for="t" style="margin-top:4px">Titre</label><input id="t" value="${esc(c.title)}" placeholder="Exemple : Répétition avancée à 15 h"><label for="x">Texte à envoyer</label><textarea id="x">${esc(c.text)}</textarea>
    <div class="deux"><div><label for="d">Jour</label><input id="d" type="date" value="${(c.at || '').slice(0, 10)}"></div><div><label for="h">Heure</label><input id="h" type="time" value="${(c.at || '').slice(11)}"></div></div>
    <div class="lab">Me prévenir aussi</div><div class="puces" id="av">${avant()}</div>
    <div class="ligne" style="margin-top:18px"><div class="m"><b>Sonner comme une alarme</b><small>Sonnerie de 27 secondes à l'heure prévue</small></div>${alarme()}</div>
    <div class="rang" style="margin-top:22px">${id ? '<button class="btn rouge" data-a="supprimer">Supprimer</button>' : ''}<button class="btn or" data-a="valider">${c.doneAt ? 'Reprogrammer' : 'Enregistrer'}</button></div>`);
}
const avant = () => AVANT.map(([m, t]) => `<button class="puce ${brouillon.before.includes(m) ? 'ici' : ''}" data-a="avant" data-v="${m}">${t}</button>`).join('');
const alarme = () => `<button class="inter ${brouillon.alarm ? 'oui' : ''}" role="switch" aria-checked="${brouillon.alarm}" aria-label="Alarme" data-a="alarme"></button>`;
function fMsg(id) {
  const m = S.messages.find(x => x.id === id) || { cat: filtre === 'Tous' ? CATS_MSG[0] : filtre, text: '' };
  brouillon = { type: 'msg', id, cat: m.cat };
  feuille(id ? 'Modifier le message' : 'Nouveau message', `<label for="x" style="margin-top:4px">Message</label><textarea id="x" style="min-height:170px">${esc(m.text)}</textarea><div class="lab">Catégorie</div><div class="puces" id="cm">${catsM()}</div>
  <div class="rang" style="margin-top:22px">${id ? '<button class="btn rouge" data-a="supprimer">Supprimer</button>' : ''}<button class="btn or" data-a="valider">Enregistrer</button></div>`);
}
const catsM = () => CATS_MSG.map(c => `<button class="puce ${brouillon.cat === c ? 'ici' : ''}" data-a="catm" data-v="${esc(c)}">${esc(c)}</button>`).join('');
function fRegle(id) {
  const r = S.rules.find(x => x.id === id) || { cat: 'autre', title: '', text: '', days: [], times: [], alarm: false };
  brouillon = { type: 'regle', id, cat: r.cat, days: [...(r.days || [])], times: [...r.times], alarm: !!r.alarm, une: !!r.date };
  feuille(id ? 'Modifier le rappel' : 'Nouveau rappel', `<label for="t" style="margin-top:4px">Me rappeler de</label><input id="t" value="${esc(r.title)}" placeholder="Exemple : Confirmer la salle de répétition"><div class="lab">Sujet</div><div class="puces" id="cr">${catsR()}</div><p class="doux" id="cd" style="margin:8px 2px 0">${aide()}</p>
  <label for="x">Détail <i>(facultatif)</i></label><input id="x" value="${esc(r.text)}">
  <div class="lab">Quand</div><div class="puces" id="un">${une()}</div><div id="jr" style="margin-top:10px">${jours(r.date)}</div>
  <div class="lab">Heures</div><div class="puces" id="hs">${heures()}</div><div class="rang" style="margin-top:10px"><input id="h" type="time" value="18:00" aria-label="Heure à ajouter"><button class="btn" data-a="heure" style="flex:none">${ic('plus')}Ajouter</button></div>
  <div class="ligne" style="margin-top:18px"><div class="m"><b>Sonner comme une alarme</b><small>Sonnerie de 27 secondes</small></div>${alarme()}</div>
  <div class="rang" style="margin-top:22px">${id ? '<button class="btn rouge" data-a="supprimer">Supprimer</button>' : ''}<button class="btn or" data-a="valider">Enregistrer</button></div>`);
}
const catsR = () => Object.keys(CAT).map(c => `<button class="puce ${brouillon.cat === c ? 'ici' : ''}" data-a="catr" data-v="${c}">${CAT[c]}</button>`).join('');
const aide = () => ({ repertoire: "S'arrête dès que la liste de la semaine est envoyée.", communique: 'Affiche les communiqués qui attendent.', message: 'Propose le message du jour à envoyer.', autre: 'Affiche ton titre et ton détail.' })[brouillon.cat];
const une = () => [[0, 'Chaque semaine'], [1, 'Une seule fois']].map(([u, t]) => `<button class="puce ${+brouillon.une === u ? 'ici' : ''}" data-a="une" data-v="${u}">${t}</button>`).join('');
const jours = date => brouillon.une ? `<input id="d" type="date" value="${date || iso(new Date())}" aria-label="Date">` : `<div class="puces j">${JOURS.map((j, i) => `<button class="puce ${brouillon.days.includes(i + 1) ? 'ici' : ''}" data-a="jour" data-v="${i + 1}" aria-label="${j}" aria-pressed="${brouillon.days.includes(i + 1)}">${maj(j)[0]}</button>`).join('')}</div>`;
const heures = () => brouillon.times.sort().map(t => `<button class="puce" data-a="moins" data-v="${t}" aria-label="Retirer ${hTxt(t)}">${hTxt(t)} ×</button>`).join('') || '<span class="doux">Ajoute au moins une heure.</span>';

function valider(encore) {
  const b = brouillon;
  if (b.type === 'chant') {
    if (!v('t')) return erreur('t', 'Écris le titre du chant.');
    let u = v('u'); if (u && !/^https?:\/\//i.test(u)) u = 'https://' + u;
    const s = { id: b.id || uid(), title: v('t'), by: v('b'), key: b.key, lead: v('l'), note: v('n'), link: u }, l = maListe(b.k), i = l.songs.findIndex(x => x.id === b.id);
    if (i < 0) l.songs.push(s); else l.songs[i] = s;
    S.library = [{ ...s, id: uid(), lead: '', note: '' }, ...S.library.filter(x => x.title.toLowerCase() !== s.title.toLowerCase())].slice(0, 400);
    sauver(); fermer(); rendre();
    if (encore) fChant(); else toast(b.id ? 'Chant modifié' : 'Chant ajouté');
    return;
  }
  if (b.type === 'consigne') { maListe(b.k).note = v('x'); }
  if (b.type === 'com') {
    if (!v('t')) return erreur('t', 'Donne un titre au communiqué.');
    if (!v('d') || !v('h')) return erreur(v('d') ? 'h' : 'd', "Choisis le jour et l'heure.");
    const c = { id: b.id || uid(), title: v('t'), text: v('x'), at: v('d') + 'T' + v('h'), before: b.before, alarm: b.alarm }, anc = S.coms.find(x => x.id === b.id);
    if (loc(c.at) < new Date() && !(anc && anc.at === c.at && !anc.doneAt)) return erreur('h', 'Cette heure est déjà passée.');
    S.coms = S.coms.filter(x => x.id !== b.id).concat(c); Native.cancel(c.id);
    toast('Rappel prévu ' + quand(loc(c.at)));
  }
  if (b.type === 'msg') {
    if (!v('x')) return erreur('x', 'Écris le message.');
    const m = { id: b.id || uid(), cat: b.cat, text: v('x') }, i = S.messages.findIndex(x => x.id === b.id);
    if (i < 0) S.messages.unshift(m); else S.messages[i] = m;
    toast('Message enregistré');
  }
  if (b.type === 'regle') {
    if (!v('t')) return erreur('t', 'Dis ce que je dois te rappeler.');
    if (!b.une && !b.days.length) return toast('Choisis au moins un jour.');
    if (!b.times.length) return toast('Ajoute au moins une heure.');
    if (b.une && !v('d')) return erreur('d', 'Choisis la date.');
    const r = { id: b.id || uid(), cat: b.cat, title: v('t'), text: v('x'), days: b.une ? [] : b.days, times: b.times, alarm: b.alarm, on: true }, i = S.rules.findIndex(x => x.id === b.id);
    if (b.une) { r.date = v('d'); if (!r.times.some(t => loc(r.date + 'T' + t) > new Date())) return erreur('d', 'Cette date et ces heures sont déjà passées.'); }
    if (i < 0) S.rules.push(r); else S.rules[i] = r;
    toast('Rappel enregistré');
  }
  sauver(); fermer(); rendre();
}
function supprimer() {
  const b = brouillon;
  if (!b.sur) { b.sur = true; const e = $('[data-a=supprimer]'); e.textContent = 'Confirmer ?'; return; }
  if (b.type === 'chant') { const l = maListe(b.k); l.songs = l.songs.filter(x => x.id !== b.id); }
  if (b.type === 'com') S.coms = S.coms.filter(x => x.id !== b.id);
  if (b.type === 'msg') S.messages = S.messages.filter(x => x.id !== b.id);
  if (b.type === 'regle') S.rules = S.rules.filter(x => x.id !== b.id);
  if (b.type !== 'chant') S.snoozes = S.snoozes.filter(x => x.id !== b.id);
  Native.cancel(b.id); sauver(); fermer(); rendre(); toast('Supprimé');
}
const aller = (p, k) => { page = p; semVue = k || null; rendre(true); };
const bouger = (i, d) => { const l = maListe(semVue || aPreparer()).songs; [l[i], l[i + d]] = [l[i + d], l[i]]; sauver(); rendre(); };
const alterner = (a, x) => a.includes(x) ? a.filter(y => y !== x) : a.concat(x);
const marque = (k, oui) => { maListe(k).sentAt = oui ? Date.now() : 0; if (oui) eteindre(k); sauver(); };

const A = {
  page: x => aller(x), reglages: () => aller('reglages'), semaine: x => aller('repertoire', x === aPreparer() ? null : x), fermer,
  ouvrir: c => aller({ repertoire: 'repertoire', communique: 'communiques', message: 'messages', autre: 'rappels' }[c]),
  notifs: () => Native.askNotifs(), batterie: () => Native.askBattery(), sons: () => Native.sounds(),
  essai: x => { Native.test(x === '1'); toast('Rappel dans 5 secondes'); },
  theme: x => { S.theme = x; sauver(); theme(); rendre(); },
  fait: id => { const r = S.rules.find(x => x.id === id), f = faitJour(r); if (r.cat === 'repertoire') { if (!f && !liste(aPreparer()).songs.length) { aller('repertoire'); return toast("La liste est vide : ajoute d'abord les chants."); } marque(aPreparer(), !f); } else { if (f) delete S.done[id]; else S.done[id] = iso(new Date()); Native.cancel(id); sauver(); } rendre(); toast(f ? 'Rappels réactivés' : r.cat === 'repertoire' ? 'Liste marquée comme envoyée' : "C'est noté pour aujourd'hui"); },
  chant: fChant, com: fCom, msg: fMsg, regle: fRegle,
  bib: id => { const b = S.library.find(x => x.id === id); $('#t').value = b.title; $('#b').value = b.by; $('#u').value = b.link; brouillon.key = b.key; $('#tons').innerHTML = tons(); },
  ton: x => { brouillon.key = brouillon.key === x ? '' : x; const y = $('#tons').scrollLeft; $('#tons').innerHTML = tons(); $('#tons').scrollLeft = y; },
  lien: x => Native.link(x), monter: i => bouger(+i, -1), descendre: i => bouger(+i, 1),
  consigne: () => { const k = semVue || aPreparer(); brouillon = { type: 'consigne', k }; feuille("Consigne pour l'équipe", `<textarea id="x" aria-label="Consigne" placeholder="Exemple : apprenez les couplets par cœur avant samedi.">${esc(liste(k).note)}</textarea><div class="rang"><button class="btn or" data-a="valider">Enregistrer</button></div>`); },
  reprendre: k => { maListe(semVue || aPreparer()).songs = liste(k).songs.map(s => ({ ...s, id: uid() })); sauver(); rendre(); toast('Chants repris. Ajuste la liste avant de l\'envoyer.'); },
  envoyerListe: () => envoyer('liste', semVue || aPreparer()), envoyerCom: id => envoyer('com', id), envoyerMsg: id => envoyer('msg', id),
  marquer: () => { const k = semVue || aPreparer(), e = envoyee(k); marque(k, !e); rendre(); toast(e ? 'Rappels réactivés' : 'Liste marquée comme envoyée'); },
  partir: x => { Native.share(envoi.t, x === '1'); demander(); }, copier: () => { Native.copy(envoi.t); toast('Texte copié'); demander(); },
  parti: () => { if (envoi.type === 'liste') marque(envoi.id, true); else lancer(envoi.id); fermer(); rendre(); toast(envoi.type === 'liste' ? 'Bravo, la liste est partie.' : 'Communiqué lancé'); },
  lance: id => { lancer(id); rendre(); toast('Communiqué lancé'); },
  filtre: x => { filtre = x; rendre(); }, valider: x => valider(x === 'encore'), supprimer,
  avant: m => { brouillon.before = alterner(brouillon.before, +m); $('#av').innerHTML = avant(); },
  alarme: (x, e) => { brouillon.alarm = !brouillon.alarm; e.outerHTML = alarme(); },
  catm: c => { brouillon.cat = c; $('#cm').innerHTML = catsM(); }, catr: c => { brouillon.cat = c; $('#cr').innerHTML = catsR(); $('#cd').textContent = aide(); },
  une: u => { brouillon.une = u === '1'; $('#un').innerHTML = une(); $('#jr').innerHTML = jours(); }, jour: j => { brouillon.days = alterner(brouillon.days, +j); $('#jr').innerHTML = jours(); },
  heure: () => { const h = v('h'); if (h && !brouillon.times.includes(h)) brouillon.times.push(h); $('#hs').innerHTML = heures(); }, moins: t => { brouillon.times = brouillon.times.filter(x => x !== t); $('#hs').innerHTML = heures(); },
  bascule: id => { const r = S.rules.find(x => x.id === id); r.on = !r.on; if (!r.on) Native.cancel(id); sauver(); rendre(); }
};
function lancer(id) { const c = S.coms.find(x => x.id === id); if (c) c.doneAt = Date.now(); Native.cancel(id); sauver(); }

document.addEventListener('click', e => {
  if (e.target.id === 'sheet') return fermer();
  const b = e.target.closest('[data-a]');
  if (b && !b.disabled) A[b.dataset.a](b.dataset.v, b);
});
document.addEventListener('change', e => { const c = e.target.dataset.c; if (c) { S[c] = e.target.value.trim() || (c === 'group' ? 'Glad' : ''); sauver(); } });
matchMedia('(prefers-color-scheme:dark)').addEventListener('change', theme);

window.App = {
  go(p, id) { fermer(); aller(p); if (id && S.coms.some(c => c.id === id)) envoyer('com', id); else if (p === 'messages' && duJour()) envoyer('msg', duJour().id); },
  // Appelée au retour dans l'application ou après une notification. Un formulaire ouvert n'est pas perdu.
  reload() { lire(); if (page !== 'reglages' || document.activeElement.tagName !== 'INPUT') rendre(); },
  back() { if (!$('#sheet').hidden) { fermer(); return true; } if (page !== 'accueil') { aller('accueil'); return true; } return false; }
};
lire(); theme(); rendre(true);
setInterval(() => { if (page === 'accueil' && $('#sheet').hidden) rendre(); }, 30000);
