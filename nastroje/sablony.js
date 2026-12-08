// Pomocné šablony pro sestavení webu.
// Generují čisté HTML z datových objektů.

const SLOVNIK = {
  cs: {
    tvoje: 'Tvoje kočka z Felis Noetica',
    dokumenty: 'Soubory a dokumenty',
    fotky: 'Fotografie a video',
    certifikat: 'Certifikát k nahlédnutí',
    kontakt: 'Chovatel Viktor Lošťák',
    soukrome: 'Stránka je přístupná přes vaše osobní UUID.',
    narozen: 'Narozen', narozena: 'Narozena', matka: 'matka', otec: 'otec',
    neuvedeno: 'neuvedeno',
  },
  en: {
    tvoje: 'Your cat from Felis Noetica',
    dokumenty: 'Files and documents',
    fotky: 'Photographs and video',
    certifikat: 'Certificate view',
    kontakt: 'Breeder Viktor Lošťák',
    soukrome: 'This page is accessible via your personal UUID.',
    narozen: 'Born', narozena: 'Born', matka: 'dam', otec: 'sire',
    neuvedeno: 'not specified',
  },
};

const NAZVY_JAZYKU = { cs: 'Česky', en: 'English', fr: 'Français' };

const MESICE = ['ledna', 'února', 'března', 'dubna', 'května', 'června', 'července', 'srpna', 'září', 'října', 'listopadu', 'prosince'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

// 2026-07-14 -> "14. července 2026" / "14 July 2026" / "14 juillet 2026"
function datum(d, jazyk = 'cs') {
  if (!d) return '';
  const [r, m, den] = String(d).split('-').map(Number);
  if (!r) return String(d);
  if (jazyk === 'fr') return `${den} ${MOIS[m - 1]} ${r}`;
  if (jazyk === 'en') return `${den} ${MONTHS[m - 1]} ${r}`;
  return `${den}. ${MESICE[m - 1]} ${r}`;
}

// české počítané podstatné jméno: 1 kotě, 2–4 koťata, 5+ koťat
function kotat(n) {
  if (n === 1) return '1 kotě';
  if (n >= 2 && n <= 4) return `${n} koťata`;
  return `${n} koťat`;
}

function E(s) {
  if (s == null) return '';
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Vrátí přeložený řetězec z objektu {cs, en, fr} nebo zadaný řetězec
function T(obj, jazyk = 'cs') {
  if (!obj) return '';
  if (typeof obj === 'string') return obj;
  return obj[jazyk] || obj.cs || obj.en || '';
}

// Základní obalová HTML stránka
function rozvrh({ titulek, jazyk = 'cs', telo, meta = '', noindex = false }) {
  const robots = noindex ? '\n<meta name="robots" content="noindex, nofollow">' : '';
  return `<!DOCTYPE html>
<html lang="${jazyk}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${E(titulek)}</title>${robots}
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Newsreader:ital,opsz,wght@0,6..72,300..800;1,6..72,300..800&family=Petrona:ital,wght@0,300..800;1,300..800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/styl.css?v=20260809b">${meta}
</head>
<body>
${telo}
<script src="/skript.js?v=20260809b"></script>
</body>
</html>`;
}

// Vykreslí jeden asset (foto/video/dokument) v HTML
function figura(a, jazyk = 'cs', url) {
  const p = (a.popisky || {})[jazyk] || (a.popisky || {}).cs || {};
  const alt = E(p.text || a.soubor.split('/').pop());
  const navesti = p.navesti || (a.datum ? datum(a.datum, jazyk) : '');
  const captionParts = [
    navesti ? `<span class="datum">${E(navesti)}</span>` : '',
    p.text ? `<em>${E(p.text)}</em>` : '',
  ].filter(Boolean).join('');
  const popis = captionParts ? `<figcaption>${captionParts}</figcaption>` : '';

  if (a.typ === 'video') {
    return `<figure>
  <video controls preload="metadata"><source src="${E(url(a.soubor))}" type="video/mp4"></video>${popis}
</figure>`;
  }
  if (a.typ === 'dokument') {
    return `<div class="polozka"><span><a href="${E(url(a.soubor))}">${E(p.navesti || a.soubor.split('/').pop())}</a>${p.text ? `<br><span class="polozka-popis">${E(p.text)}</span>` : ''}</span><span class="cena">PDF</span></div>`;
  }
  return `<figure>
  <img src="${E(url(a.soubor))}" alt="${alt}" loading="lazy">${popis}
</figure>`;
}

// ---------- privátní stránka majitele ----------

function stranakMajitele({ zvire, assety, j = 'cs', url, majitel, uuid, jazyky = ['cs'], kontakt, zvirata = [], relKoren = '' }) {
  const s = SLOVNIK[j] || SLOVNIK.cs;
  const prvni = jazyky[0];
  const prepinac = jazyky.length > 1
    ? `<p class="prepinac-jazyku">${jazyky.map((x) => {
        if (x === j) return `<strong>${E(NAZVY_JAZYKU[x] || x)}</strong>`;
        const targetUrl = (j === 'cs' || j === jazyky[0])
          ? (x === 'cs' || x === jazyky[0] ? 'index.html' : `${x}/index.html`)
          : (x === 'cs' || x === jazyky[0] ? '../index.html' : `../${x}/index.html`);
        return `<a href="${E(targetUrl)}">${E(NAZVY_JAZYKU[x] || x)}</a>`;
      }).join(' · ')}</p>`
    : '';
  const fotky = assety.filter((a) => a.typ === 'foto' || a.typ === 'video');
  const doks = assety.filter((a) => a.typ === 'dokument');
  const jmenem = (id) => { const z = zvirata.find((x) => x.id === id); return z ? z.jmeno : id; };

  const profily = [zvire].map((z) => `
  <div class="kocka">
    <h3>${E(z.jmeno)}</h3>
    <span class="role">${E(z.pohlavi === 'M' ? s.narozen : s.narozena)} ${E(z.narozeni ? datum(z.narozeni, j) : s.neuvedeno)}${z.matka ? ` · ${E(s.matka)} ${E(jmenem(z.matka))}` : ''}${z.otec ? ` · ${E(s.otec)} ${E(jmenem(z.otec))}` : ''}</span>
    ${T(z.pojmenovan_po, j) ? `<p class="duraz">${E(T(z.pojmenovan_po, j))}</p>` : ''}
    ${T(z.popis, j) ? `<p>${E(T(z.popis, j)).trim().replace(/\n\n+/g, '</p><p>')}</p>` : ''}
  </div>`).join('\n');

  const telo = `
<header class="hlavicka">
  <a href="${relKoren}index.html" class="hlavicka-odkaz">
    <img class="znak" src="${relKoren}assets/images/logo.png" alt="Felis Noetica">
    <h1 class="jmeno-stanice">Felis Noetica</h1>
  </a>
  <p class="podtitul">${E(s.tvoje)}</p>
</header>

<section class="blok obal">
  ${profily}
</section>

${doks.length ? `<section class="prouzek">
  <div class="obal">
    <span class="navesti">${E(s.dokumenty)}</span>
    <div class="cenik">
      ${doks.map((a) => figura(a, j, url)).join('\n      ')}
    </div>
  </div>
</section>` : ''}

${fotky.length ? `<section class="blok obal obal-siroky">
  <span class="navesti">${E(s.fotky)}</span>
  ${fotky.map((a) => figura(a, j, url)).join('\n  ')}
</section>` : ''}

<section class="blok obal">
  <div class="cenik">
    <div class="polozka"><span><a href="certifikat-${E(j)}.html">${E(s.certifikat)}</a></span><span class="cena">HTML</span></div>
  </div>
</section>

<footer class="pata obal">
  ${prepinac}
  <p class="mail"><a href="mailto:${E(kontakt.email)}">${E(kontakt.email)}</a></p>
  <p>${E(s.kontakt)} — ${E(kontakt.telefon)}</p>
  <p class="uredni">${E(s.soukrome)}</p>
</footer>`;

  return rozvrh({ titulek: `${zvire.jmeno} — Felis Noetica`, jazyk: j, telo, noindex: true });
}

// ---------- fragment aktuálních koťat pro index.html ----------

function fragmentKotata({ vrhy, zvirata, assety, jazyk, url, relKoren = '' }) {
  const prefix = !relKoren ? '' : (relKoren.endsWith('/') ? relKoren : relKoren + '/');
  const podleVrhu = {};
  for (const z of zvirata) if (z.vrh) (podleVrhu[z.vrh] ||= []).push(z);

  const jm = (id) => { const z = zvirata.find((x) => x.id === id); return z ? z.jmeno : id; };

  const stavyText = {
    volne: { cs: 'volné', en: 'available' },
    prodano: { cs: 'prodáno', en: 'sold' },
    rezervovano: { cs: 'rezervováno', en: 'reserved' },
  };

  const pohlaviOrder = { M: 1, F: 2 };

  return vrhy.filter((v) => v.verejne && (podleVrhu[v.__slug] || []).some((z) => z.verejne && (z.stav === 'volne' || z.stav === 'rezervovano'))).map((v) => {
    const kotata = (podleVrhu[v.__slug] || []).filter((z) => z.verejne);
    kotata.sort((a, b) => {
      const pA = pohlaviOrder[a.pohlavi] || 9;
      const pB = pohlaviOrder[b.pohlavi] || 9;
      if (pA !== pB) return pA - pB;
      return a.id.localeCompare(b.id);
    });

    const kotataIds = kotata.map((k) => k.id);
    const fotoVrhu = assety.find((x) => (x.tagy || []).includes('skupina') && (x.zvirata || []).some((id) => kotataIds.includes(id)) && x.typ === 'foto' && x.viditelnost === 'verejne');

    let vrhFotoHtml = '';
    if (fotoVrhu) {
      const p = (fotoVrhu.popisky || {})[jazyk] || (fotoVrhu.popisky || {}).cs || {};
      const navestiText = p.navesti || datum(fotoVrhu.datum || v.narozeni, jazyk);
      const emText = p.text || '';
      vrhFotoHtml = `\n  <figure class="vrh-foto" data-full="${E(url(fotoVrhu.soubor))}" data-gallery="${E(v.__slug.toLowerCase())}-skupina">
    <img src="${E(url(fotoVrhu.soubor))}" alt="${E(v.id)}">
    <figcaption><span class="datum">${E(navestiText)}</span><em>${E(emText)}</em></figcaption>
  </figure>`;
    }

    const pocet = jazyk === 'en' ? `${kotata.length} kittens` : kotat(kotata.length);
    return `<div class="vrh">
  <p class="vrh-hlava">${jazyk === 'en' ? `${E(jm(v.matka))}'s litter` : `Vrh ${E(jm(v.matka))}`} <span class="vrh-datum">· ${E(datum(v.narozeni, jazyk))}</span></p>${vrhFotoHtml}
${kotata.map((z) => {
  const vsechnyFotky = assety.filter((x) => x.zvirata && x.zvirata.includes(z.id) && x.typ === 'foto' && x.viditelnost === 'verejne');
  const a = assety.find((x) => x.hlavni === z.id && x.typ === 'foto' && x.viditelnost === 'verejne')
         || assety.find((x) => x.zvirata && x.zvirata.includes(z.id) && x.typ === 'foto' && x.viditelnost === 'verejne' && x.soubor.includes('detail'))
         || vsechnyFotky[0];

  const src = a ? url(a.soubor) : null;
  const slug = z.jmeno.toLowerCase();
  const captionText = T(z.pojmenovan_po, jazyk) || z.jmeno;
  const pohlaviText = z.pohlavi === 'M' ? (jazyk === 'en' ? 'male' : 'kocour') : (jazyk === 'en' ? 'female' : 'kočka');

  const fotkaDalsi = vsechnyFotky.filter((x) => x !== a);
  let galerieHtml = '';
  if (fotkaDalsi.length) {
    galerieHtml = `\n        <div class="galerie-polozky" hidden>\n` +
      fotkaDalsi.map((f) => {
        const p = (f.popisky || {})[jazyk] || (f.popisky || {}).cs || {};
        const navestiText = p.navesti || (f.datum ? datum(f.datum, jazyk) : '');
        const emText = p.text || '';
        const cap = [navestiText ? `<span class="datum">${E(navestiText)}</span>` : '', emText ? `<em>${E(emText)}</em>` : ''].filter(Boolean).join('');
        return `          <div data-src="${E(url(f.soubor))}" data-alt="${E(p.text || z.jmeno)}">${cap ? `<figcaption>${cap}</figcaption>` : ''}</div>`;
      }).join('\n') + `\n        </div>`;
  }

  const figureHtml = src
    ? `<figure class="kote-foto" data-full="${E(src)}" data-gallery="${E(slug)}">
        <img src="${E(src)}" alt="Kotě ${E(z.jmeno)}">
        <figcaption><span class="datum">${E(datum(v.narozeni, jazyk))}</span><em>${E(z.jmeno)}, ${E(pohlaviText)} — ${E(captionText)}</em></figcaption>${galerieHtml}
      </figure>`
    : `<figure class="kote-foto">
        <div class="misto"><span>FOTO</span></div>
      </figure>`;

  const stavObj = stavyText[z.stav] || stavyText.volne;
  const stavLabel = T(stavObj, jazyk).toUpperCase();
  const bezDia = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const slugJmena = (s) => bezDia(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const datumNar = z.narozeni || v.narozeni || '';
  const rok = (datumNar || '').slice(0, 4);
  const langSuffix = (jazyk && jazyk !== 'cs') ? `${jazyk}/index.html` : 'index.html';
  const verejnaUrl = (z.verejne !== false && rok)
    ? `${prefix}kotata/${rok}/${slugJmena(z.jmeno)}/${langSuffix}`
    : (z.uuid ? `${prefix}${z.uuid}/${langSuffix}` : null);

  let textOdkazu = z.jmeno.toUpperCase();
  if (z.stav === 'volne') {
    const volneSlovo = jazyk === 'en'
      ? 'AVAILABLE'
      : (z.pohlavi === 'M' ? 'VOLNÝ' : 'VOLNÁ');
    textOdkazu += ` · ${volneSlovo}`;
  } else if (z.stav === 'rezervovano') {
    const rezSlovo = jazyk === 'en'
      ? 'RESERVED'
      : (z.pohlavi === 'M' ? 'REZERVOVANÝ' : 'REZERVOVANÁ');
    textOdkazu += ` · ${rezSlovo}`;
  } else if (z.stav === 'prodano') {
    const prodSlovo = jazyk === 'en'
      ? 'AT NEW HOME'
      : (jazyk === 'fr' ? 'ADOPTÉE' : 'U NOVÉHO MAJITELE');
    textOdkazu += ` · ${prodSlovo}`;
  } else if (z.stav === 'chovna' || z.stav === 'chovny') {
    const chovSlovo = jazyk === 'en'
      ? 'STAYS FOR BREEDING'
      : (jazyk === 'fr' ? 'RESTE À L’ÉLEVAGE' : 'ZŮSTÁVÁ V CHOVU');
    textOdkazu += ` · ${chovSlovo}`;
  }

  const stavClass = z.stav === 'volne' ? 'stav-volne' : 'stav-jine';
  const stavHtml = verejnaUrl
    ? `<a href="${E(verejnaUrl)}" class="stav ${stavClass}">${E(textOdkazu)} &rarr;</a>`
    : `<span class="stav ${stavClass}">${E(textOdkazu)}</span>`;

  return `  <div class="kote">
    ${figureHtml}
    <div class="kote-text">
      <p class="kote-jmeno">${E(z.jmeno)}</p>
      ${T(z.pojmenovan_po, jazyk) ? `<p class="kote-po">${E(pohlaviText)} — ${E(T(z.pojmenovan_po, jazyk))}</p>` : ''}
      ${stavHtml}
    </div>
  </div>`;
}).join('\n')}
</div>`;
  }).join('\n\n');
}

// ---------- fragment volných koťat pro vánoční stránku /vanoce/ ----------

function fragmentVanoceKotata({ vrhy, zvirata, assety, url }) {
  const jm = (id) => { const z = zvirata.find((x) => x.id === id); return z ? z.jmeno : id; };
  const bezDia = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const slugJmena = (s) => bezDia(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const pohlaviOrder = { M: 1, F: 2 };

  const volna = [];
  for (const v of vrhy) {
    if (!v.verejne) continue;
    const matkaJmeno = jm(v.matka);
    const zVrhu = zvirata
      .filter((z) => z.vrh === v.__slug && z.verejne !== false && z.stav === 'volne')
      .sort((a, b) => {
        const pA = pohlaviOrder[a.pohlavi] || 9;
        const pB = pohlaviOrder[b.pohlavi] || 9;
        return pA !== pB ? pA - pB : a.id.localeCompare(b.id);
      });
    for (const z of zVrhu) {
      volna.push({ z, v, matkaJmeno });
    }
  }

  const volbaPoradit = `<label class="fnm-kitten-any">
    <input type="radio" name="kote" value="Nechám si poradit podle povahy a prostředí doma" data-short="Dle doporučení chovatele" checked>
    <span class="fnm-kitten-any-title">Nechám si poradit podle povahy a prostředí doma</span>
    <span class="fnm-kitten-any-sub">Doporučíme nejvhodnější z volných koťat obou vrhů.</span>
  </label>`;

  const karty = volna.map(({ z, v, matkaJmeno }) => {
    const vsechnyFotky = assety.filter((x) => x.zvirata && x.zvirata.includes(z.id) && x.typ === 'foto' && x.viditelnost === 'verejne');
    const a = assety.find((x) => x.hlavni === z.id && x.typ === 'foto' && x.viditelnost === 'verejne')
           || assety.find((x) => x.zvirata && x.zvirata.includes(z.id) && x.typ === 'foto' && x.viditelnost === 'verejne' && x.soubor.includes('detail'))
           || vsechnyFotky[0];
    const src = a ? url(a.soubor, '/') : '';
    const zbarveni = T(z.zbarveni, 'cs') || '';
    const pohlaviText = z.pohlavi === 'M' ? 'kocour' : 'kočka';
    const rok = (z.narozeni || v.narozeni || '').slice(0, 4);
    const profilUrl = rok ? `/kotata/${rok}/${slugJmena(z.jmeno)}/index.html` : null;
    const hodnota = `${z.jmeno} (${pohlaviText}, Vrh ${matkaJmeno})`;

    return `<div class="fnm-kitten">
    <label class="fnm-kitten-label">
      <input type="radio" name="kote" value="${E(hodnota)}" data-short="${E(z.jmeno)}">
      ${src ? `<span class="fnm-cameo"><img src="${E(src)}" alt="Kotě ${E(z.jmeno)}" loading="lazy" decoding="async"></span>` : ''}
      <span class="fnm-kitten-name">${E(z.jmeno)}</span>
      <span class="fnm-kitten-meta">${E(pohlaviText.toUpperCase())}${zbarveni ? ` · ${E(zbarveni)}` : ''}</span>
    </label>
    ${profilUrl ? `<a class="fnm-kitten-link" href="${E(profilUrl)}" target="_blank" rel="noopener">profil &rarr;</a>` : ''}
  </div>`;
  }).join('\n  ');

  return `<div class="fnm-kittens">\n  ${volbaPoradit}\n  ${karty}\n</div>`;
}

module.exports = { E, T, datum, kotat, rozvrh, figura, stranakMajitele, fragmentKotata, fragmentVanoceKotata };
