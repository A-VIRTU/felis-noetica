// Cloudflare Worker pro felisnoetica.cz
// Obsluhuje dynamické API (/api/rezervace, /api/vanoce), povolené přesměrování
// a všechny ostatní požadavky směruje na statické assety v dist/.
// Veškeré objednávky a rezervace ukládá do neveřejné evidence na Teletníku (runarov.cz/teletnik)
// a okamžitě odesílá e-mailem na viktor.lostak@avirtu.net.

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Max-Age': '86400',
};

const TELETNIK_ORDER_ENDPOINT = 'https://runarov.cz/teletnik/wp-content/themes/kreativum-golden/felis-order-notify.php';
const TELETNIK_ORDER_TOKEN = 'fn2026_xmas_8f4c9a2e7b1d603f5e8a9c4b2d7e1f0a';

function jsonResp(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
  });
}

async function parseBody(request) {
  const contentType = request.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    return await request.json();
  }
  if (contentType.includes('application/x-www-form-urlencoded') || contentType.includes('multipart/form-data')) {
    const formData = await request.formData();
    return Object.fromEntries(formData.entries());
  }
  return null;
}

async function ulozAOdesliNaTeletnik(env, { subject, body, authorName, authorEmail, replyTo, userAgent }) {
  const endpoint = (env && env.TELETNIK_ORDER_ENDPOINT) ? env.TELETNIK_ORDER_ENDPOINT : TELETNIK_ORDER_ENDPOINT;
  const token = (env && env.TELETNIK_ORDER_TOKEN) ? env.TELETNIK_ORDER_TOKEN : TELETNIK_ORDER_TOKEN;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Felis-Notify-Token': token,
      'User-Agent': userAgent || 'FelisNoetica/1.0',
    },
    body: JSON.stringify({
      subject,
      body,
      author_name: authorName,
      author_email: authorEmail,
      reply_to: replyTo || '',
      user_agent: userAgent || 'FelisNoetica/1.0',
      save: true,
    }),
  });
  return res;
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    // Automatické přesměrování z www.felisnoetica.cz na https://felisnoetica.cz (301)
    if (url.hostname === 'www.felisnoetica.cz') {
      url.hostname = 'felisnoetica.cz';
      url.protocol = 'https:';
      return Response.redirect(url.toString(), 301);
    }

    // Po Vánocích (od 27. 12. 2026) přesměruj /vanoce/ automaticky na hlavní přehled koťat
    if ((url.pathname === '/vanoce' || url.pathname.startsWith('/vanoce/')) && Date.now() > Date.parse('2026-12-26T23:59:59+01:00')) {
      return Response.redirect('https://felisnoetica.cz/#volna-kotata', 302);
    }

    if (url.pathname === '/api/vanoce') {
      if (request.method === 'OPTIONS') {
        return new Response(null, { status: 204, headers: CORS_HEADERS });
      }
      if (request.method !== 'POST') {
        return jsonResp({ ok: false, error: 'Metoda není povolena.' }, 405);
      }
      try {
        const data = await parseBody(request);
        if (!data) {
          return jsonResp({ ok: false, error: 'Nepodporovaný formát požadavku.' }, 400);
        }

        // Anti-spam: honeypot pole web_url + příliš rychlé automatické odeslání (< 1,2 s)
        const webUrl = String(data.web_url || '').trim();
        const nacteno = Number(data.nacteno || 0);
        if (webUrl !== '' || (Number.isFinite(nacteno) && nacteno > 0 && (Date.now() - nacteno) < 1200)) {
          return jsonResp({ ok: true, id: 0 }, 200);
        }

        const rezim = String(data.rezim || 'objednavka').trim();
        const casZaznamu = new Date().toLocaleString('cs-CZ', { timeZone: 'Europe/Prague' });
        const zdroj = String(data.zdroj || '').trim();

        let authorName = '';
        let authorEmail = 'vanoce@felisnoetica.cz';
        let replyTo = '';
        let mailSubject = '';
        let commentContent = '';

        if (rezim === 'zavolejte') {
          const kontakt = String(data.kontakt || data.telefon || data.email || '').trim();
          if (kontakt.length < 5) {
            return jsonResp({ ok: false, error: 'Zadejte prosím telefon nebo e-mail, na který se máme ozvat.' }, 400);
          }
          const jmeno = String(data.jmeno || '').trim();
          const vzkaz = String(data.poznamka || data.vzkaz || '').trim();
          authorName = jmeno || 'Vánoční rychlý kontakt';
          if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(kontakt)) {
            authorEmail = kontakt;
            replyTo = kontakt;
          }
          mailSubject = `[Felis Noetica] Vánoční rychlý kontakt: ${authorName}`;
          commentContent = [
            'VÁNOČNÍ RYCHLÝ KONTAKT (/vanoce/)',
            `Kontakt: ${kontakt}`,
            `Jméno: ${jmeno || '—'}`,
            `Vzkaz: ${vzkaz || '—'}`,
            zdroj ? `Zdroj: ${zdroj}` : '',
            '---',
            `Přijato: ${casZaznamu}`,
          ].filter(Boolean).join('\n');
        } else {
          const jmeno = String(data.jmeno || '').trim();
          const telefon = String(data.telefon || '').trim();
          const email = String(data.email || '').trim();
          const varianta = String(data.varianta || 'Vánoční all-in-one pod stromek (32 000 Kč)').trim();
          const kote = String(data.kote || 'Nechám si poradit').trim();
          const termin = String(data.termin || 'Štědrý den 24. 12.').trim();
          const adresa = String(data.adresa || '').trim();
          const poznamka = String(data.poznamka || '').trim();

          if (!jmeno || (!telefon && !email)) {
            return jsonResp({ ok: false, error: 'Vyplňte prosím jméno a alespoň telefon nebo e-mail.' }, 400);
          }
          if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return jsonResp({ ok: false, error: 'Zadejte prosím platnou e-mailovou adresu.' }, 400);
          }

          authorName = jmeno;
          if (email) {
            authorEmail = email;
            replyTo = email;
          }
          mailSubject = `[Felis Noetica] Vánoční objednávka kotěte: ${jmeno}`;
          commentContent = [
            'VÁNOČNÍ OBJEDNÁVKA KOTĚTE (/vanoce/)',
            `Zájemce: ${jmeno}`,
            `Telefon: ${telefon || '—'}`,
            `E-mail: ${email || '—'}`,
            `Balíček / cena: ${varianta}`,
            `Vybrané kotě: ${kote}`,
            `Termín předání: ${termin}`,
            `Adresa / město doručení: ${adresa || '—'}`,
            '',
            'Poznámka:',
            poznamka || '—',
            zdroj ? `\nZdroj: ${zdroj}` : '',
            '---',
            `Přijato: ${casZaznamu}`,
          ].filter((x) => x !== undefined).join('\n');
        }

        const res = await ulozAOdesliNaTeletnik(env, {
          subject: mailSubject,
          body: commentContent,
          authorName,
          authorEmail,
          replyTo,
          userAgent: 'FelisNoetica-Vanoce/1.0',
        });

        if (!res.ok) {
          const errText = await res.text();
          console.error('Teletnik /api/vanoce error:', res.status, errText);
          return jsonResp({ ok: false, error: 'Chyba při ukládání do systému. Zavolejte prosím přímo na 604 761 154.' }, 502);
        }

        const resData = await res.json();
        return jsonResp({ ok: true, id: resData.id || 0 }, 200);
      } catch (err) {
        console.error('Vanoce endpoint error:', err);
        return jsonResp({ ok: false, error: 'Neočekávaná chyba serveru při zpracování objednávky.' }, 500);
      }
    }

    if (url.pathname === '/api/rezervace') {
      if (request.method === 'OPTIONS') {
        return new Response(null, { status: 204, headers: CORS_HEADERS });
      }

      if (request.method === 'POST') {
        try {
          const data = await parseBody(request);
          if (!data) {
            return jsonResp({ ok: false, error: 'Nepodporovaný formát požadavku.' }, 400);
          }

          const jmeno = (data.jmeno || '').trim();
          const email = (data.email || '').trim();
          const telefon = (data.telefon || '').trim();
          const preference = (data.preference || '').trim();
          const poznamka = (data.poznamka || '').trim();

          if (!jmeno || !email || !telefon) {
            return jsonResp({ ok: false, error: 'Vyplňte prosím jméno, e-mail i telefon.' }, 400);
          }

          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return jsonResp({ ok: false, error: 'Zadejte prosím platnou e-mailovou adresu.' }, 400);
          }

          const casZaznamu = new Date().toLocaleString('cs-CZ', { timeZone: 'Europe/Prague' });
          const commentContent = [
            'PŘEDBĚŽNÁ REZERVACE KOTĚTE 2027',
            `Zájemce: ${jmeno}`,
            `E-mail: ${email}`,
            `Telefon: ${telefon}`,
            `Preference: ${preference || 'Nerozhoduje / poradím se'}`,
            '',
            'Poznámka / vzkaz:',
            poznamka ? poznamka : '—',
            '',
            '---',
            `Přijato z webu felisnoetica.cz: ${casZaznamu}`,
          ].join('\n');

          const res = await ulozAOdesliNaTeletnik(env, {
            subject: `[Felis Noetica] Předběžná rezervace 2027: ${jmeno}`,
            body: commentContent,
            authorName: jmeno,
            authorEmail: email,
            replyTo: email,
            userAgent: 'FelisNoetica-Rezervace/1.0',
          });

          if (!res.ok) {
            const errText = await res.text();
            console.error('Teletnik /api/rezervace error:', res.status, errText);
            return jsonResp({ ok: false, error: 'Chyba při ukládání do systému.' }, 502);
          }

          const resData = await res.json();
          return jsonResp({ ok: true, id: resData.id || 0 }, 200);
        } catch (err) {
          console.error('Rezervace endpoint error:', err);
          return jsonResp({ ok: false, error: 'Neočekávaná chyba serveru při zpracování rezervace.' }, 500);
        }
      }

      return jsonResp({ ok: false, error: 'Metoda není povolena.' }, 405);
    }

    // Pro všechny ostatní požadavky servírujeme statické soubory z assets (dist/)
    return env.ASSETS.fetch(request);
  }
};
