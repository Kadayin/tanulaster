'use strict';
const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let state = { scores: {}, notes: {}, favorites: [], settings: {} };
try {
    const saved = JSON.parse(localStorage.getItem('tanulaster-v1'));
    if (saved)
        state = { ...state, ...saved };
}
catch { }
;

function save() {
    try {
        localStorage.setItem('tanulaster-v1', JSON.stringify(state));
    }
    catch {
        $('speechstatus').textContent = 'A helyi mentés nem érhető el.';
    }
}
const nav = [['home', 'Kezdőlap'], ['course', 'Kurzusmodulok'], ['tools', 'Digitális eszköztár'], ['maps', 'Ismerettérképek'], ['progress', 'Előrehaladás'], ['about', 'A kurzusról']];
const completed = () => modules.filter((m, i) => (state.scores[i] || 0) >= 2).length;
const intro = (tag, title, desc) => `<p class="eyebrow">${tag}</p>
                <h1>${title}</h1>
                <p>${desc}</p>`;

function moduleCards() {
    return `<div class="grid">${modules.map((m, i) => `<article class="card"><span class="tag">${String(i + 1).padStart(2, '0')} / ${m[1]} perc</span>
                <h2>${m[0]}</h2>
                <p>${m[2]}</p>
                <p class="muted">${state.scores[i] >= 2 ? '✓ Teszt teljesítve' : 'Még nincs teljesítve'}</p><a href="#m${i}">Modul megnyitása</a>
                </article>`).join('')}</div>`;
}

function quizForm(qs, id) {
    return `<form id="test" data-id="${id}">${qs.map((q, i) => `<fieldset><legend>${i + 1}. ${q[0]}</legend>${q[1].map((a, j) => `<label><input required type="radio" name="q${i}" value="${j}"> ${a}</label>`).join('')}<p id="feedback${i}" hidden>
                </p>
                </fieldset>`).join('')}<button class="primary" type="submit">Válaszok ellenőrzése</button>
                <p id="result" role="status" tabindex="-1">
                </p>
                </form>`;
}

function render() {
    let page = location.hash.slice(1) || 'home';
    if (page === 'main')
        return;
    stopSpeech();
    const isMod = /^m[0-7]$/.test(page);
    if (!isMod && !nav.some(n => n[0] === page))
        page = 'home';
    $('nav').innerHTML = nav.map(([id, t]) => `<a href="#${id}" ${page === id || (isMod && id === 'course') ? 'aria-current="page"' : ''}>${t}</a>`).join('');
    let h = '';
    if (page === 'home')
        h = `<section class="hero">
                <p class="eyebrow">Önálló online kurzus · 10 óra</p>
                <h1>Mesterséges intelligencia az oktatásban</h1>
                <p>A tanulást és tanítást támogató digitális alkalmazások tudatos, kritikus és gyakorlati használata.</p><a class="primary" href="#course">Tanulás megkezdése</a>
                </section>
                <div class="grid">
                <div class="card">
                <h2>8 modul</h2>
                <p>Elmélet, gyakorlati feladat és önellenőrzés.</p>
                </div>
                <div class="card">
                <h2>${tools.length} alkalmazás</h2>
                <p>Kereshető, tematikus könyvjelzőgyűjtemény.</p><a href="#tools">Eszköztár</a>
                </div>
                <div class="card">
                <h2>${completed()}/8</h2>
                <p>Teljesített modulzáró teszt.</p><a href="#progress">Előrehaladás</a>
                </div>
                </div>
                <h2>Kinek szól?</h2>
                <p>Pedagógusoknak, pedagógusjelölteknek és a digitális tanulás iránt érdeklődőknek. Alapvető digitális jártasság szükséges, programozás nem.</p>
                <h2>Hogyan tanulj?</h2>
                <p>Haladj a modulokon sorrendben, próbáld ki az eszközöket, készíts jegyzetet, majd töltsd ki a teszteket. A nyolcadik modul gyakorlati feladatát saját szakterületedhez igazíthatod.</p>`;
    if (page === 'course')
        h = intro('Tanulási útvonal', 'Kurzusmodulok', 'A javasolt időkeret a külső alkalmazásokban végzett gyakorlást is tartalmazza.') + moduleCards();
    if (isMod) {
        const i = +page[1], m = modules[i];
        h = `<a href="#course">← Összes modul</a>` + intro(`${i + 1}. modul · ${m[1]} perc`, m[0], m[2]) + m[3].map(([t, p]) => `<section>
                <h2>${t}</h2>
                <p>${p}</p>
                </section>`).join('') + `<section class="panel">
                <h2>Gyakorlati feladat</h2>
                <p>${m[4]}</p>
                <p>Ajánlott eszközök: ${m[5].map(n => {
            let t = tools.find(x => x[0] === n);
            return t ? `<a href="https://${t[1]}" target="_blank" rel="noopener noreferrer">${n} (új lap)</a>` : n;
        }).join(', ')}</p>
                <label for="note">Saját jegyzet és reflexió (helyben mentve)</label>
                <textarea id="note">${esc(state.notes[i] || '')}</textarea>
                <button id="saveNote">Jegyzet mentése</button><span id="noteStatus" role="status"></span>
                </section>
                <h2>Modulzáró önellenőrzés</h2>
                <p>Legalább 2 helyes válasz szükséges a teljesítéshez. A teszt ismételhető.</p>${quizForm(m[6], i)}<div class="actions">${i ? `<a href="#m${i - 1}">← Előző modul</a>` : ''}<a href="#${i < 7 ? 'm' + (i + 1) : 'progress'}">${i < 7 ? 'Következő modul' : 'Előrehaladás'} →</a>
                </div>`;
    }
    if (page === 'tools')
        h = intro('Web 2.0', 'Digitális eszköztár', 'Válassz pedagógiai cél szerint. A külső szolgáltatások regisztrációt vagy előfizetést igényelhetnek.') + `<div class="filters">
                <label>Keresés <input id="search" type="search" placeholder="Név, cél vagy kulcsszó">
                </label>
                <label>Kategória <select id="category"><option value="">Mindegyik</option>${[...new Set(tools.map(t => t[2]))].map(c => `<option>${c}</option>`).join('')}</select>
                </label>
                <label><input type="checkbox" id="favOnly"> Csak kedvencek</label>
                </div>
                <p id="count" role="status">
                </p>
                <div id="toolGrid" class="grid">
                </div>`;
    if (page === 'maps')
        h = `<p class="eyebrow">Vizuális rendszerezés</p>
                <h1>Ismerettérképek</h1>
                <section class="panel">
                <h2>Pedagógiai célok és eszközök</h2>
                <div class="hero">A digitális pedagógiai cél meghatározza az eszközválasztást.</div>
                <div class="grid">${[...new Set(tools.map(t => t[2]))].map(c => `<div class="card">
                <h3>${c}</h3>
                <p>Az alábbi alkalmazások támogatják ezt a pedagógiai célt: ${tools.filter(t => t[2] === c).map(t => t[0]).join(', ')}.</p>
                </div>`).join('')}</div>
                </section>`;
    if (page === 'progress') {
        const ok = completed() === 8;
        h = intro('Saját eredmények', 'Előrehaladás', 'Az adatok csak ebben a böngészőben tárolódnak.') + `<label for="prog">Modulzáró tesztek: ${completed()} / 8</label>
                <progress id="prog" max="8" value="${completed()}">
                </progress>
                <ul>${modules.map((m, i) => `<li><a href="#m${i}">${m[0]}</a> – ${state.scores[i] ?? 0}/3</li>`).join('')}</ul>
                <section class="panel">
                <h2>Nyomtatható önellenőrzési igazolás</h2>
                <p>Nem akkreditált tanúsítvány, hanem saját teljesítési összesítő.</p>${ok ? '<label>Név <input id="certName" autocomplete="name"></label><button id="cert">Igazolás előkészítése</button><div id="certificate"></div>' : '<p>A nyomtatáshoz teljesítsd mind a nyolc modulzáró tesztet.</p>'}</section>
                <button id="export">Eredmények letöltése</button>
                 <button id="clear">Tanulási adatok törlése</button>`;
    }
    if (page === 'about')
        h = intro('Szakmai háttér', 'A kurzusról', 'Célcsoport: pedagógusok és pedagógusjelöltek. Önálló, aszinkron tanulás.') + `<h2>Szakmai váz</h2>
                <p>Cél: a digitális eszközök pedagógiai célú, kritikus alkalmazása. Módszer: rövid elméleti egységek, irányított gyakorlat, önellenőrzés és projekt. Időkeret: 600 perc.</p>
                <ol>${modules.map(m => `<li>${m[0]} (${m[1]} perc): ${m[2]}</li>`).join('')}</ol>
                <h2>Értékelés</h2>
                <p>Javasolt tanári értékelés: önellenőrzés 20%, gyakorlat 30%, projekt 40%, reflexió 10%. A weboldal csak a modulzáró teszteredményeket követi; tanári értékelés nem történik automatikusan.</p>
                <h2>Akadálymentesítési tájékoztató</h2>
                <p>A felület célja a WCAG 2.2 AA elveinek követése. Billentyűzetes navigáció, szemantikus címsorok, kontrasztmódok, szövegnagyítás és felolvasás áll rendelkezésre. A teljes megfelelőség nincs tanúsítva. A felolvasó a böngésző és az operációs rendszer hangjaitól függ. A külső oldalak hozzáférhetősége eltérhet.</p>
                <h2>Adatkezelés</h2>
                <p>Nincs bejelentkezés vagy központi adatbázis. A jegyzetek, eredmények és beállítások helyben tárolódnak. Ne adj meg érzékeny adatokat. A külső szolgáltatások saját feltételekkel működnek.</p>
                <h2>Ajánlott szakmai források</h2>
                <ul>
                <li><a href="https://www.w3.org/TR/WCAG22/">W3C: WCAG 2.2</a>
                </li>
                <li><a href="https://unesdoc.unesco.org/ark:/48223/pf0000386693">UNESCO (2023): Guidance for generative AI in education and research</a>
                </li>
                <li><a href="https://joint-research-centre.ec.europa.eu/digcompedu_en">Európai Bizottság: DigCompEdu</a>
                </li>
                <li><a href="https://eur-lex.europa.eu/eli/reg/2016/679/oj">GDPR – 2016/679 rendelet</a>
                </li>
                </ul>`;
    $('content').innerHTML = h;
    document.title = (document.querySelector('h1')?.textContent || 'Tanulástér') + ' | Tanulástér';
    bindPage();
    $('main').focus({ preventScroll: true });
    window.scrollTo(0, 0);
}

function bindPage() {
    if ($('test'))
        $('test').onsubmit = e => {
            e.preventDefault();
            let id = e.target.dataset.id, qs = modules[+id][6], f = new FormData(e.target), score = 0;
            qs.forEach((q, i) => {
                let right = +f.get('q' + i) === q[2];
                score += right;
                let p = $('feedback' + i);
                p.hidden = false;
                p.textContent = (right ? 'Helyes. ' : 'Hibás. Helyes válasz: ' + q[1][q[2]] + '. ') + q[3];
            });
            state.scores[id] = Math.max(state.scores[id] || 0, score);
            save();
            $('result').textContent = `Eredmény: ${score}/${qs.length}. ${score >= (2) ? 'Sikeres teljesítés.' : 'Próbáld újra!'}`;
            $('result').focus();
        };
    if ($('saveNote'))
        $('saveNote').onclick = () => {
            state.notes[location.hash[2]] = $('note').value;
            save();
            $('noteStatus').textContent = ' Jegyzet mentve.';
        };
    if ($('search')) {
        ['search', 'category', 'favOnly'].forEach(id => $(id).addEventListener(id === 'search' ? 'input' : 'change', drawTools));
        drawTools();
    }
    if ($('cert'))
        $('cert').onclick = () => {
            let n = $('certName').value.trim();
            if (!n) {
                $('certName').focus();
                return;
            }
            $('certificate').innerHTML = `<h2>Teljesítési összesítő</h2>
                <p>${esc(n)}</p>
                <p>Mesterséges intelligencia az oktatásban – 8 modulzáró teszt teljesítése.</p>
                <p>${new Date().toLocaleDateString('hu-HU')}</p>
                <button id="printCert">Nyomtatás</button>`;
            $('printCert').onclick = () => window.print();
        };
    if ($('export'))
        $('export').onclick = () => {
            let url = URL.createObjectURL(new Blob([JSON.stringify({ scores: state.scores, notes: state.notes }, null, 2)], { type: 'application/json' })), a = document.createElement('a');
            a.href = url;
            a.download = 'tanulaster-eredmenyek.json';
            a.click();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
        };
    if ($('clear'))
        $('clear').onclick = () => {
            if (confirm('Biztosan törlöd az eredményeket és jegyzeteket?')) {
                state.scores = {};
                state.notes = {};
                save();
                render();
            }
        };
}

function drawTools() {
    let q = $('search').value.toLocaleLowerCase('hu'), cat = $('category').value, f = $('favOnly').checked, items = tools.filter(t => (!cat || t[2] === cat) && (!f || state.favorites.includes(t[0])) && t.join(' ').toLocaleLowerCase('hu').includes(q));
    $('count').textContent = items.length + ' alkalmazás';
    $('toolGrid').innerHTML = items.map(t => `<article class="card"><span class="tag">${t[2]}</span>
                <h2>${t[0]}</h2>
                <p>${t[3]}</p>
                <p><strong>Példa:</strong> ${t[4]}</p>
                <div class="actions"><a href="https://${t[1]}" target="_blank" rel="noopener noreferrer">Megnyitás (új lap)</a>
                <button data-fav="${t[0]}" aria-pressed="${state.favorites.includes(t[0])}" aria-label="${t[0]} kedvenc">${state.favorites.includes(t[0]) ? '★ Kedvenc' : '☆ Kedvenc'}</button>
                </div>
                </article>`).join('');
    document.querySelectorAll('[data-fav]').forEach(b => b.onclick = () => {
        let n = b.dataset.fav;
        state.favorites = state.favorites.includes(n) ? state.favorites.filter(x => x !== n) : [...state.favorites, n];
        save();
        drawTools();
        [...document.querySelectorAll('[data-fav]')].find(x => x.dataset.fav === n)?.focus();
    });
}

const settingIds = ['size', 'theme', 'spacing', 'readfont', 'links', 'motion', 'rate', 'voice'];

function apply() {
    let s = state.settings;
    document.documentElement.style.fontSize = (s.size || 100) + '%';
    document.documentElement.dataset.theme = s.theme || 'light';
    ['spacing', 'readfont', 'links', 'motion'].forEach(k => document.body.classList.toggle(k, !!s[k]));
    settingIds.forEach(k => {
        let e = $(k);
        if (e.type === 'checkbox')
            e.checked = !!s[k];
        else if (s[k] !== undefined)
            e.value = s[k];
    });
}
settingIds.forEach(k => $(k).onchange = () => {
    state.settings[k] = $(k).type === 'checkbox' ? $(k).checked : $(k).value;
    apply();
    save();
});
$('access').onclick = () => {
    let p = $('settings');
    p.hidden = !p.hidden;
    $('access').setAttribute('aria-expanded', String(!p.hidden));
    if (!p.hidden)
        $('size').focus();
};
$('reset').onclick = () => {
    state.settings = { size: '100', theme: 'light', rate: '1', voice: '' };
    apply();
    save();
};

let speechToken = 0;

function stopSpeech() {
    speechToken++;
    if ('speechSynthesis' in window)
        window.speechSynthesis.cancel();
    $('speechstatus').textContent = '';
}

function voices() {
    if (!('speechSynthesis' in window))
        return;
    let vs = speechSynthesis.getVoices();
    $('voice').replaceChildren(new Option('Alapértelmezett magyar', ''), ...vs.map(v => new Option(v.name + ' (' + v.lang + ')', v.voiceURI)));
    if (state.settings.voice)
        $('voice').value = state.settings.voice;
}
if ('speechSynthesis' in window) {
    voices();
    speechSynthesis.onvoiceschanged = voices;
}
else {
    $('speak').disabled = $('pause').disabled = $('stop').disabled = true;
}
$('speak').onclick = () => {
    if (!('speechSynthesis' in window))
        return;
    let selected = window.getSelection()?.toString().trim(), txt = selected || $('content').innerText;
    stopSpeech();
    let token = speechToken, vs = speechSynthesis.getVoices(), v = vs.find(v => v.voiceURI === state.settings.voice) || vs.find(v => v.lang.toLowerCase().startsWith('hu'));
    let chunks = txt.match(/[^.!?\n]+[.!?]?/g) || [txt], i = 0;
    function next() {
        if (token !== speechToken)
            return;
        if (i >= chunks.length) {
            $('speechstatus').textContent = 'Felolvasás befejezve.';
            return;
        }
        let u = new SpeechSynthesisUtterance(chunks[i++]);
        u.lang = 'hu-HU';
        if (v)
            u.voice = v;
        u.rate = +(state.settings.rate || 1);
        u.onend = next;
        u.onerror = () => {
            if (token === speechToken)
                $('speechstatus').textContent = 'A felolvasás nem sikerült.';
        };
        speechSynthesis.speak(u);
    }
    $('speechstatus').textContent = v ? 'Felolvasás folyamatban.' : 'Magyar hang nem található; a böngésző alapértelmezett hangja működhet.';
    next();
};
$('pause').onclick = () => {
    if (speechSynthesis.paused) {
        speechSynthesis.resume();
        $('speechstatus').textContent = 'Felolvasás folytatva.';
    }
    else if (speechSynthesis.speaking) {
        speechSynthesis.pause();
        $('speechstatus').textContent = 'Felolvasás szünetel.';
    }
};
$('stop').onclick = () => {
    stopSpeech();
    $('speechstatus').textContent = 'Felolvasás leállítva.';
};
document.querySelector('.skip').onclick = e => {
    e.preventDefault();
    $('main').focus();
    $('main').scrollIntoView();
};
window.addEventListener('hashchange', render);
apply();
render();
