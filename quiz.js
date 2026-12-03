// Shared by every quiz page: the page defines STORE and TOPICS before loading this file.
const QUIZZES = [
	{ href: 'intro.html', file: 'intro.html', title: 'OAuth basics', store: 'oauth-quiz-intro-v1' },
	{ href: 'basics.html', file: 'basics.html', title: 'Token basics', store: 'oauth-quiz-basics-v1' },
	{ href: './', file: 'index.html', title: 'Browser flow', store: 'oauth-quiz-mc-v1' },
	{ href: 'client-auth.html', file: 'client-auth.html', title: 'Client authentication', store: 'oauth-quiz-clientauth-v1' },
	{ href: 'tokens.html', file: 'tokens.html', title: 'Tokens in practice', store: 'oauth-quiz-tokens-v1' }
];
const THEME = 'oauth-quiz-mc-v1-theme';

function renderNav() {
	const nav = document.getElementById('quizzes');
	if (!nav) return;
	const here = location.pathname.split('/').pop() || 'index.html';
	nav.innerHTML = '<span class="lbl">OAuth quizzes:</span>';
	QUIZZES.forEach(q => {
		const a = document.createElement('a');
		a.href = q.href;
		a.textContent = q.title;
		if (q.file === here) a.setAttribute('aria-current', 'page');
		let s = {};
		try { s = JSON.parse(localStorage.getItem(q.store)) || {}; } catch (e) {}
		const n = Object.keys(s.picks || {}).length;
		if (s.total) { const c = document.createElement('span'); c.className = 'cnt'; c.dataset.store = q.store; c.textContent = `${n}/${s.total}`; a.appendChild(c); }
		nav.appendChild(a);
	});
}

function load() { try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch (e) { return {}; } }
function save(s) { try { localStorage.setItem(STORE, JSON.stringify(s)); } catch (e) {} }
let st = load(); st.picks = st.picks || {}; st.own = st.own || {}; st.order = st.order || {};

function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
const CODE = /(client_secret_basic|client_secret_post|client_secret_jwt|private_key_jwt|self_signed_tls_client_auth|tls_client_auth|client_assertion_type|client_assertion|token_endpoint_auth_method|jwks_uri|\bcnf\b|code_verifier|code_challenge|prompt=none|\bstate\b|\bresource\b(?! server| owner)|\bwidgets\.(?:read|write)\b|\baud\b|\biss\b|\bexp\b|\bnbf\b|\bkid\b|\balg\b|\btyp\b|\bjti\b|\bsub\b|\bazp\b|\biat\b|\bnonce\b|auth_time|\bscp\b|event\.origin|event\.source|event\.data|postMessage\([^)]*\)|\/authorize|\/token|\/introspect|\/revoke|sessionStorage|localStorage|HttpOnly|client_id|login_required|consent_required|interaction_required|grant_type=\w+|refresh_token|id_token|access_token|expires_in|invalid_token|insufficient_scope|"active": ?(?:true|false)|at\+jwt|RS256|ES256|HS256|\bnone\b(?= algorithm)|scope=\w+(?:\.\w+)*)/g;
const fmt = (s) => esc(s).replace(CODE, '<code>$1</code>');

function shuffled(n) {
	let a;
	do {
		a = [...Array(n).keys()];
		for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
	} while (a.some((v, i) => v === i || a[i + 1] === v + 1));
	return a;
}

// Steps in the longest increasing run (not necessarily adjacent) are in order relative to each other; the rest were out of place.
function inOrder(a) {
	const len = a.map(() => 1), prev = a.map(() => -1);
	let best = 0;
	for (let i = 0; i < a.length; i++) {
		for (let j = 0; j < i; j++) if (a[j] < a[i] && len[j] + 1 > len[i]) { len[i] = len[j] + 1; prev[i] = j; }
		if (len[i] > len[best]) best = i;
	}
	const keep = new Set();
	for (let i = best; i >= 0; i = prev[i]) keep.add(a[i]);
	return keep;
}

function renderOrder(it, key, div) {
	const n = it.steps.length;
	div.innerHTML = `<p class="stem">${fmt(it.q)}</p><ol class="seq"></ol><div class="seq-ctl"><button type="button" class="ctl">Check order</button><span class="res"></span></div>`;
	const ol = div.querySelector('.seq'), btn = div.querySelector('.seq-ctl button'), res = div.querySelector('.res');
	const valid = (a) => Array.isArray(a) && a.length === n && [...a].sort((x, y) => x - y).every((v, i) => v === i);
	function move(from, to, focus) {
		const a = st.order[key];
		if (to < 0 || to >= n) return;
		a.splice(to, 0, a.splice(from, 1)[0]);
		save(st); show();
		if (focus) { const li = ol.children[to], b = li.querySelector(focus); (b.disabled ? li.querySelector('button:not(:disabled)') : b).focus(); }
	}
	// Pointer-based drag (mouse, touch, pen). Touch starts only from the grip so the page still scrolls.
	function drag(e, li) {
		if (e.button !== 0 || e.target.closest('button')) return;
		if (e.pointerType !== 'mouse' && !e.target.closest('.grip')) return;
		e.preventDefault();
		li.classList.add('dragging');
		const grabY = e.clientY - li.getBoundingClientRect().top;
		// Layout positions (ignore transforms), so rows that are still sliding don't confuse the hit test.
		const top = (r) => ol.getBoundingClientRect().top + r.offsetTop;
		const renumber = () => [...ol.children].forEach((r, i) => { r.querySelector('.n').textContent = (i + 1) + '.'; });
		const slide = (mutate) => {
			const rows = [...ol.children].filter(r => r !== li), was = rows.map(r => r.offsetTop);
			mutate();
			rows.forEach((r, i) => {
				const d = was[i] - r.offsetTop;
				if (!d) return;
				r.style.transition = 'none'; r.style.transform = `translateY(${d}px)`;
				r.offsetHeight;
				r.style.transition = 'transform 150ms ease'; r.style.transform = '';
			});
		};
		const onMove = (ev) => {
			if (ev.clientY < 60) window.scrollBy(0, -12); else if (ev.clientY > innerHeight - 60) window.scrollBy(0, 12);
			const y = ev.clientY, rows = [...ol.children], first = rows[0], last = rows[rows.length - 1];
			const over = rows.find(r => r !== li && y >= top(r) && y <= top(r) + r.offsetHeight);
			let ref;
			if (over) ref = y < top(over) + over.offsetHeight / 2 ? over : over.nextSibling;
			else if (y < top(first)) ref = first;
			else if (y > top(last) + last.offsetHeight) ref = null;
			if (ref !== undefined && ref !== li && ref !== li.nextSibling) { slide(() => ol.insertBefore(li, ref)); renumber(); }
			li.style.transform = `translateY(${y - grabY - top(li)}px)`;
		};
		const onUp = () => {
			document.removeEventListener('pointermove', onMove);
			document.removeEventListener('pointerup', onUp);
			document.removeEventListener('pointercancel', onUp);
			st.order[key] = [...ol.children].map(r => +r.dataset.si);
			save(st); show();
		};
		document.addEventListener('pointermove', onMove);
		document.addEventListener('pointerup', onUp);
		document.addEventListener('pointercancel', onUp);
	}
	function show() {
		ol.innerHTML = '';
		const picked = st.picks[key];
		if (picked === undefined) {
			if (!valid(st.order[key])) { st.order[key] = shuffled(n); save(st); }
			st.order[key].forEach((si, pos) => {
				const li = document.createElement('li');
				li.className = 'mov'; li.dataset.si = si;
				li.innerHTML = `<span class="grip" aria-hidden="true">⠿</span><span class="n">${pos + 1}.</span><span class="txt">${fmt(it.steps[si].t)}</span><span class="mv"><button type="button" class="up" aria-label="Move up"${pos ? '' : ' disabled'}>↑</button><button type="button" class="dn" aria-label="Move down"${pos < n - 1 ? '' : ' disabled'}>↓</button></span>`;
				li.querySelector('.up').addEventListener('click', () => move(pos, pos - 1, '.up'));
				li.querySelector('.dn').addEventListener('click', () => move(pos, pos + 1, '.dn'));
				li.addEventListener('pointerdown', (e) => drag(e, li));
				ol.appendChild(li);
			});
			btn.hidden = false; res.textContent = '';
			return;
		}
		const keep = inOrder(picked);
		it.steps.forEach((s, si) => {
			const had = picked.indexOf(si) + 1, ok = keep.has(si);
			const li = document.createElement('li');
			li.className = ok ? 'right' : 'wrong';
			li.innerHTML = `<span class="n">${si + 1}.</span><span class="txt"><span class="mark">${ok ? '✓' : '✗'}</span> ${fmt(s.t)}<span class="why">${ok ? '' : `You had this at ${had}. `}${fmt(s.why)}</span></span>`;
			ol.appendChild(li);
		});
		btn.hidden = true;
		res.textContent = keep.size === n ? 'All in order.' : `${keep.size} of ${n} steps were in order; ${n - keep.size === 1 ? 'the one marked ✗ was' : `the ${n - keep.size} marked ✗ were`} out of place. This is the correct order.`;
	}
	btn.addEventListener('click', () => { st.picks[key] = st.order[key].slice(); save(st); show(); paint(); });
	return show;
}

const root = document.getElementById('topics');
const total = TOPICS.reduce((n, t) => n + t.items.length, 0);
if (st.total !== total) { st.total = total; save(st); }
renderNav();
const shows = [];
TOPICS.forEach((tp, ti) => {
	const sec = document.createElement('section');
	sec.className = 'topic';
	sec.innerHTML = `<div class="label">${ti + 1} · ${tp.label}</div><h2>${tp.title}</h2>
		<details class="own"><summary>Explain it in your own words first (optional, not graded)</summary>
		<p style="margin:8px 0 0;color:var(--muted);font-size:0.92rem">${fmt(tp.own)}</p><textarea aria-label="Your own explanation"></textarea></details>`;
	const ta = sec.querySelector('textarea');
	ta.value = st.own[ti] || '';
	ta.addEventListener('input', () => { st.own[ti] = ta.value; save(st); });
	tp.items.forEach((it, ii) => {
		const key = ti + '-' + ii;
		const div = document.createElement('div');
		div.className = 'item';
		if (it.steps) { const f = renderOrder(it, key, div); shows.push(f); f(); sec.appendChild(div); return; }
		div.innerHTML = `<p class="stem">${fmt(it.q)}</p><div class="opts" role="group"></div>`;
		const box = div.querySelector('.opts');
		const btns = it.opts.map((o, oi) => {
			const b = document.createElement('button');
			b.type = 'button'; b.className = 'opt';
			b.innerHTML = `<span class="mark"></span>${fmt(o.t)}<span class="why" hidden>${fmt(o.why)}</span>`;
			b.addEventListener('click', () => { if (st.picks[key] === undefined) { st.picks[key] = oi; save(st); show(); paint(); } });
			box.appendChild(b);
			return b;
		});
		function show() {
			const p = st.picks[key];
			btns.forEach((b, oi) => {
				const o = it.opts[oi];
				b.classList.remove('right', 'wrong');
				b.querySelector('.why').hidden = true;
				b.querySelector('.mark').textContent = '';
				b.disabled = p !== undefined;
				if (p === undefined) return;
				if (o.ok) { b.classList.add('right'); b.querySelector('.mark').textContent = '✓'; }
				if (oi === p && !o.ok) { b.classList.add('wrong'); b.querySelector('.mark').textContent = '✗'; }
				if (o.ok || oi === p) b.querySelector('.why').hidden = false;
			});
		}
		shows.push(show); show();
		sec.appendChild(div);
	});
	const more = document.createElement('details');
	more.className = 'more';
	more.innerHTML = `<summary>Read more</summary><div class="more-body">${tp.more}</div>`;
	sec.appendChild(more);
	root.appendChild(sec);
});

function paint() {
	let good = 0, bad = 0;
	TOPICS.forEach((tp, ti) => tp.items.forEach((it, ii) => {
		const p = st.picks[ti + '-' + ii];
		if (p === undefined) return;
		(it.steps ? p.every((v, i) => v === i) : it.opts[p].ok) ? good++ : bad++;
	}));
	document.getElementById('progress').textContent = `${good + bad} / ${total} answered`;
	document.getElementById('b-good').style.width = (good / total * 100) + '%';
	document.getElementById('b-miss').style.width = (bad / total * 100) + '%';
	document.getElementById('n-good').textContent = `${good} right`;
	document.getElementById('n-miss').textContent = `${bad} wrong`;
	const c = document.querySelector(`#quizzes .cnt[data-store="${STORE}"]`);
	if (c) c.textContent = `${good + bad}/${total}`;
}
paint();

document.getElementById('reset').addEventListener('click', () => {
	if (!confirm('Clear all answers?')) return;
	st = { picks: {}, own: {}, order: {}, total }; save(st);
	document.querySelectorAll('textarea').forEach(t => t.value = '');
	shows.forEach(f => f());
	paint();
});

// Theme: auto (follow the system), light or dark. The page's <head> applies a saved choice before first paint.
function applyTheme(t) { if (t === 'light' || t === 'dark') document.documentElement.setAttribute('data-theme', t); else document.documentElement.removeAttribute('data-theme'); }
function renderThemes() {
	const nav = document.getElementById('quizzes');
	if (!nav) return;
	let cur = 'auto';
	try { cur = localStorage.getItem(THEME) || 'auto'; } catch (e) {}
	const g = document.createElement('span');
	g.className = 'themes'; g.setAttribute('role', 'group'); g.setAttribute('aria-label', 'Colour theme');
	[['auto', 'Auto'], ['light', '☀ Light'], ['dark', '☾ Dark']].forEach(([v, label]) => {
		const b = document.createElement('button');
		b.type = 'button'; b.textContent = label; b.dataset.v = v;
		b.setAttribute('aria-pressed', String(v === cur));
		b.addEventListener('click', () => {
			applyTheme(v);
			try { v === 'auto' ? localStorage.removeItem(THEME) : localStorage.setItem(THEME, v); } catch (e) {}
			g.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.v === v)));
		});
		g.appendChild(b);
	});
	nav.appendChild(g);
}
try { applyTheme(localStorage.getItem(THEME)); } catch (e) {}
renderThemes();
