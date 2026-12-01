/**
 * Gabarit e-mail We Are Climbers — SOURCE CANONIQUE.
 *
 * Version validée par Julien le 01/12/2026 d'après la maquette
 * WeAreClimbersClean/docs/UX/emails-tarif-fidelite-maquette.html.
 *
 * Module SANS dépendance, recopié À L'IDENTIQUE dans :
 *   - weareclimbers-coach/lib/email/wacEmail.ts      (routes Next de la webapp coach)
 *   - weareclimbers-website/lib/email/wacEmail.ts    (site)
 * Toute évolution se fait ICI, on monte WAC_EMAIL_VERSION, puis on recopie le
 * fichier dans les deux autres emplacements (un test vérifie la copie coach).
 *
 * Rendu compatible messageries : tableaux, styles en ligne, une seule image
 * (le logo), pas de blanc (DA), Syne avec repli Arial (Gmail ne charge pas
 * les polices web). Chaque bloc produit son HTML ET son texte brut : la
 * version texte de l'e-mail est construite en même temps que le HTML.
 *
 * Sécurité : tout texte passé aux blocs est échappé. Seuls `**gras**`,
 * `[libellé](https://…)` et le retour à la ligne sont interprétés (après
 * échappement). Les URL hors https:, http: et mailto: sont remplacées par
 * « # » (bouton, lien, pied) ou laissées en texte brut (lien en ligne).
 *
 * 1.1.0 (01/12/2026) : raison sociale « WeAreClimbers SAS » dans le pied, lien
 * en ligne `[libellé](url)` dans tous les textes enrichis (donc aussi par
 * élément de liste), retour à la ligne conservé (adresse sur plusieurs lignes
 * dans facts / callout), callout « alerte » (filet orange), `signOff`
 * personnalisable, version texte sans lignes vides en double, `**` dans
 * heading, steps([]) sans rendu.
 */

export const WAC_EMAIL_VERSION = '1.1.0';

export const WAC_COLORS = {
  green: '#265335',
  beige: '#F5ECE5',
  light: '#E6D5C7',
  orange: '#D85A1A',
  muted: '#62806B',
  line: '#CDBBAE',
} as const;

export const WAC_LOGO_URL = 'https://www.weareclimbers.fr/logo-light.png';
export const WAC_CONTACT_EMAIL = 'contact@weareclimbers.fr';
export const WAC_COACH_URL = 'https://coach.weareclimbers.fr';
export const WAC_SITE_URL = 'https://www.weareclimbers.fr';

const C = WAC_COLORS;
const HF = "'Syne', Arial, Helvetica, sans-serif";
const BF = "'Roboto', Arial, Helvetica, sans-serif";

// ── Utilitaires ─────────────────────────────────────────────────────────────

export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/** URL sûre pour un attribut href : https, http ou mailto, sinon « # ». */
export function safeUrl(url: string): string {
  const u = String(url ?? '').trim();
  return /^(https?:\/\/|mailto:)/i.test(u) ? escapeHtml(u) : '#';
}

/**
 * Lien en ligne `[libellé](url)`. Seules les URL https, http et mailto sont
 * reconnues : toute autre forme reste du texte (échappé). Pas de « ) » ni
 * d'espace dans l'URL.
 */
const INLINE_LINK = /\[([^\]\n]+)\]\(((?:https?:\/\/|mailto:)[^)\s]+)\)/gi;

/**
 * Texte enrichi minimal, appliqué APRÈS échappement : [libellé](url) devient un
 * lien, **gras** devient <strong>, un retour à la ligne devient <br>.
 * L'URL capturée est déjà échappée, donc sûre dans l'attribut href.
 * `linkColor` : beige sur les fonds verts (note du bloc code).
 */
function rich(text: string, linkColor: string = C.green): string {
  return escapeHtml(text)
    .replace(INLINE_LINK, `<a href="$2" style="color:${linkColor};font-weight:700;text-decoration:underline;">$1</a>`)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\r?\n/g, '<br>');
}

/** Version texte : [libellé](url) devient « libellé (url) », retire les marqueurs **gras**. */
function plain(text: string): string {
  return String(text ?? '')
    .replace(INLINE_LINK, (_m, label: string, url: string) => {
      const shown = url.replace(/^mailto:/i, '');
      return label === shown ? label : `${label} (${shown})`;
    })
    .replace(/\*\*(.+?)\*\*/g, '$1');
}

/** Version texte d'une valeur sur plusieurs lignes : lignes suivantes indentées. */
function indent(text: string): string {
  return text.replace(/\r?\n/g, '\n  ');
}

// ── Blocs ───────────────────────────────────────────────────────────────────

export interface EmailBlock {
  html: string;
  text: string;
}

/** Paragraphe courant (16 px). Accepte **gras**. */
export function paragraph(text: string): EmailBlock {
  return {
    html: `<p style="margin:0 0 16px;font:400 16px/1.6 ${BF};color:${C.green};">${rich(text)}</p>`,
    text: plain(text),
  };
}

/** Petit texte discret (13 px, vert atténué). Accepte **gras**. */
export function note(text: string): EmailBlock {
  return {
    html: `<p style="margin:0 0 16px;font:400 13px/1.5 ${BF};color:${C.muted};">${rich(text)}</p>`,
    text: plain(text),
  };
}

/** Intertitre dans le corps. Accepte **gras**. */
export function heading(text: string): EmailBlock {
  return {
    html: `<p style="margin:26px 0 10px;font:700 15px/1.3 ${HF};letter-spacing:.02em;text-transform:uppercase;color:${C.green};">${rich(text)}</p>`,
    text: `${plain(text).toUpperCase()}`,
  };
}

/** Liste à puces carrées orange. Accepte **gras** et un [lien](url) par élément. */
export function list(items: string[]): EmailBlock {
  const rows = items
    .map(
      (it) => `<tr><td width="18" valign="top" style="padding:8px 0 0;font-size:0;line-height:0;"><div style="width:7px;height:7px;background:${C.orange};"></div></td>
      <td style="padding:0 0 8px;font:400 15px/1.55 ${BF};color:${C.green};">${rich(it)}</td></tr>`
    )
    .join('');
  return {
    html: `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 16px;">${rows}</table>`,
    text: items.map((it) => `- ${indent(plain(it))}`).join('\n'),
  };
}

/** Bouton principal orange avec le carré vert du site. Un seul par e-mail, de préférence. */
export function button(label: string, url: string, sub?: string): EmailBlock {
  const html = `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:10px 0 ${sub ? '10' : '18'}px;">
    <tr><td style="background:${C.orange};"><a href="${safeUrl(url)}" style="display:inline-block;padding:16px 30px;font:700 15px/14px ${HF};letter-spacing:.03em;text-transform:uppercase;color:${C.beige};text-decoration:none;">${escapeHtml(label)}</a></td>
    <td width="12" valign="top" style="background:${C.orange};font-size:0;line-height:0;"><div style="width:12px;height:12px;background:${C.green};"></div></td></tr>
  </table>${sub ? `<p style="margin:0 0 18px;font:400 13px/1.5 ${BF};color:${C.muted};">${rich(sub)}</p>` : ''}`;
  return { html, text: `${label} : ${url}${sub ? `\n${plain(sub)}` : ''}` };
}

/** Lien secondaire en texte (sous un bouton, par exemple). */
export function link(label: string, url: string): EmailBlock {
  return {
    html: `<p style="margin:0 0 16px;font:700 14px/1.5 ${BF};"><a href="${safeUrl(url)}" style="color:${C.green};">${escapeHtml(label)}</a></p>`,
    text: `${label} : ${url}`,
  };
}

/** Grand chiffre (prix, montant, compteur) avec ancienne valeur barrée facultative. */
export function bigValue(opts: {
  label: string;
  value: string;
  unit?: string;
  before?: string;
  note?: string;
}): EmailBlock {
  const html = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:6px 0 22px;border-left:4px solid ${C.orange};">
    <tr><td style="padding:4px 0 4px 18px;">
      <div style="font:700 11px/1 ${HF};letter-spacing:.14em;text-transform:uppercase;color:${C.muted};">${escapeHtml(opts.label)}</div>
      <div style="margin-top:8px;">
        <span class="wac-big" style="font:700 52px/1 ${HF};letter-spacing:-0.03em;color:${C.green};">${escapeHtml(opts.value)}</span>${
          opts.unit ? `<span style="font:400 15px/1 ${BF};color:${C.green};">&nbsp;${escapeHtml(opts.unit)}</span>` : ''
        }${
          opts.before
            ? `&nbsp;&nbsp;<span style="font:400 18px/1 ${BF};color:${C.muted};text-decoration:line-through;">${escapeHtml(opts.before)}</span>`
            : ''
        }
      </div>
      ${opts.note ? `<div style="margin-top:6px;font:400 13px/1.4 ${BF};color:${C.muted};">${rich(opts.note)}</div>` : ''}
    </td></tr>
  </table>`;
  const text = `${opts.label} : ${opts.value}${opts.unit ? ` ${opts.unit}` : ''}${
    opts.before ? ` (au lieu de ${opts.before})` : ''
  }${opts.note ? `\n${plain(opts.note)}` : ''}`;
  return { html, text };
}

/**
 * Tableau libellé / valeur (récap de commande, faits clés…). `detail` = petite
 * ligne sous le libellé. Une valeur peut tenir sur plusieurs lignes (adresse :
 * séparer les lignes par \n).
 */
export function facts(rows: Array<{ label: string; value: string; detail?: string }>): EmailBlock {
  const html = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 22px;background:${C.light};">
    ${rows
      .map((r, i) => {
        const sep = i ? `border-top:1px solid ${C.beige};` : '';
        return `<tr><td valign="top" style="padding:12px 16px;${sep}font:400 14px/1.4 ${BF};color:${C.green};">${rich(r.label)}${
          r.detail ? `<div style="font:400 12px/1.4 ${BF};color:${C.muted};margin-top:2px;">${rich(r.detail)}</div>` : ''
        }</td>
        <td align="right" valign="top" style="padding:12px 16px;${sep}font:700 15px/1.4 ${HF};color:${C.green};">${rich(r.value)}</td></tr>`;
      })
      .join('')}
  </table>`;
  const text = rows
    .map((r) => `${plain(r.label)}${r.detail ? ` (${plain(r.detail)})` : ''} : ${indent(plain(r.value))}`)
    .join('\n');
  return { html, text };
}

/** Encadré compteur (ex. « 8 jours restants ») à côté d'un texte. */
export function countdown(opts: { value: string; label: string; text: string }): EmailBlock {
  const html = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:6px 0 22px;"><tr>
    <td width="34%" valign="middle" align="center" style="background:${C.green};padding:18px 8px;">
      <div class="wac-big" style="font:700 52px/1 ${HF};color:${C.beige};">${escapeHtml(opts.value)}</div>
      <div style="font:700 11px/1.2 ${HF};letter-spacing:.12em;text-transform:uppercase;color:${C.orange};margin-top:6px;">${escapeHtml(opts.label)}</div>
    </td>
    <td valign="middle" style="background:${C.light};padding:16px 18px;font:400 15px/1.5 ${BF};color:${C.green};">${rich(opts.text)}</td>
  </tr></table>`;
  return { html, text: `${opts.value} ${opts.label}. ${plain(opts.text)}` };
}

/** Deux options côte à côte (empilées sur téléphone) : la bonne mise en avant, l'autre atténuée. */
export function choice(opts: {
  good: { title: string; text: string };
  bad: { title: string; text: string };
}): EmailBlock {
  const html = `<table role="presentation" class="wac-stack" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 22px;"><tr>
    <td width="49%" valign="top" style="border:2px solid ${C.green};padding:14px 16px;font:400 14px/1.5 ${BF};color:${C.green};">
      <div style="font:700 12px/1.2 ${HF};text-transform:uppercase;letter-spacing:.04em;margin-bottom:6px;">${escapeHtml(opts.good.title)}</div>${rich(opts.good.text)}
    </td>
    <td class="wac-gap" width="2%" style="font-size:0;">&nbsp;</td>
    <td width="49%" valign="top" style="border:1px solid ${C.line};padding:14px 16px;font:400 14px/1.5 ${BF};color:${C.muted};">
      <div style="font:700 12px/1.2 ${HF};text-transform:uppercase;letter-spacing:.04em;margin-bottom:6px;">${escapeHtml(opts.bad.title)}</div>${rich(opts.bad.text)}
    </td>
  </tr></table>`;
  const text = `${plain(opts.good.title)} : ${plain(opts.good.text)}\n${plain(opts.bad.title)} : ${plain(opts.bad.text)}`;
  return { html, text };
}

/**
 * Échelle d'étapes (paliers du tarif fidélité, étapes de livraison…).
 * Étapes avant `current` atténuées, `current` pleine (« Ton palier »),
 * la suivante cerclée d'orange (« Prochain »). Jusqu'à 5 étapes.
 */
export function steps(opts: {
  items: Array<{ value: string; bottom?: string }>;
  current: number;
  currentTag?: string;
  nextTag?: string;
  caption?: string;
}): EmailBlock {
  if (opts.items.length === 0) return { html: '', text: '' };
  const currentTag = opts.currentTag ?? 'Ton palier';
  const nextTag = opts.nextTag ?? 'Prochain';
  const width = `${Math.floor(100 / opts.items.length)}%`;
  const cells = opts.items
    .map((it, i) => {
      let bg: string = C.beige;
      let col: string = C.green;
      let border = `1px solid ${C.line}`;
      let tag = '&nbsp;';
      let tagCol: string = col;
      if (i < opts.current) {
        bg = C.light;
        col = C.muted;
        tagCol = col;
        border = `1px solid ${C.light}`;
      }
      if (i === opts.current) {
        bg = C.green;
        col = C.beige;
        tagCol = col;
        border = `1px solid ${C.green}`;
        tag = escapeHtml(currentTag);
      }
      if (i === opts.current + 1) {
        border = `2px solid ${C.orange}`;
        tag = escapeHtml(nextTag);
        tagCol = C.orange;
      }
      return `<td width="${width}" valign="top" style="padding:0 2px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
          <td align="center" style="background:${bg};border:${border};padding:10px 2px 9px;">
            <div style="font:700 9px/1.2 ${BF};letter-spacing:.06em;text-transform:uppercase;color:${tagCol};white-space:nowrap;">${tag}</div>
            <div class="wac-step" style="font:700 22px/1.1 ${HF};letter-spacing:-0.02em;color:${col};margin-top:5px;white-space:nowrap;">${escapeHtml(it.value)}</div>
            ${it.bottom ? `<div style="font:400 11px/1.3 ${BF};color:${col};margin-top:4px;white-space:nowrap;">${escapeHtml(it.bottom)}</div>` : ''}
          </td></tr></table>
      </td>`;
    })
    .join('');
  const html = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 6px;"><tr>${cells}</tr></table>
    ${opts.caption ? `<p style="margin:0 0 22px;font:400 12px/1.4 ${BF};color:${C.muted};">${rich(opts.caption)}</p>` : '<div style="height:16px;line-height:16px;font-size:0;">&nbsp;</div>'}`;
  const text = opts.items
    .map((it, i) => `${i === opts.current ? '> ' : '  '}${it.value}${it.bottom ? ` (${it.bottom})` : ''}${i === opts.current ? ` [${currentTag}]` : ''}`)
    .join('\n') + (opts.caption ? `\n${plain(opts.caption)}` : '');
  return { html, text };
}

/** Code à recopier (invitation élève…), en grand, espacé. */
export function code(opts: { label: string; value: string; note?: string }): EmailBlock {
  const html = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:6px 0 22px;background:${C.green};">
    <tr><td align="center" style="padding:20px 12px;">
      <div style="font:700 11px/1 ${HF};letter-spacing:.16em;text-transform:uppercase;color:${C.orange};">${escapeHtml(opts.label)}</div>
      <div style="margin-top:10px;font:700 36px/1 'Courier New', Courier, monospace;letter-spacing:.3em;color:${C.beige};">${escapeHtml(opts.value)}</div>
      ${opts.note ? `<div style="margin-top:10px;font:400 13px/1.4 ${BF};color:${C.light};">${rich(opts.note, C.beige)}</div>` : ''}
    </td></tr>
  </table>`;
  return { html, text: `${opts.label} : ${opts.value}${opts.note ? `\n${plain(opts.note)}` : ''}` };
}

/**
 * Encadré beige foncé. `tone` 'info' (filet vert, par défaut) ou 'alerte'
 * (filet orange : paiement échoué, colis retourné…). Accepte **gras**, [lien](url)
 * et les retours à la ligne.
 */
export function callout(text: string, title?: string, tone: 'info' | 'alerte' = 'info'): EmailBlock {
  const rule = tone === 'alerte' ? C.orange : C.green;
  const html = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 22px;background:${C.light};border-left:4px solid ${rule};">
    <tr><td style="padding:14px 16px;font:400 14px/1.55 ${BF};color:${C.green};">${
      title ? `<div style="font:700 12px/1.2 ${HF};text-transform:uppercase;letter-spacing:.04em;margin-bottom:6px;">${escapeHtml(title)}</div>` : ''
    }${rich(text)}</td></tr>
  </table>`;
  return { html, text: `${title ? `${plain(title)} : ` : ''}${indent(plain(text))}` };
}

// ── Gabarit complet ─────────────────────────────────────────────────────────

export type Audience = 'coach' | 'grimpeur' | 'parent' | 'acheteur' | 'prospect' | 'interne';

interface FooterLink {
  label: string;
  url: string;
}

const FOOTERS: Record<Audience, { reason: string; links: FooterLink[] }> = {
  coach: {
    reason: 'Tu reçois cet e-mail parce que tu as un compte WAC Coach.',
    links: [
      { label: 'Mon espace coach', url: WAC_COACH_URL },
      { label: 'Nous écrire', url: `mailto:${WAC_CONTACT_EMAIL}` },
    ],
  },
  grimpeur: {
    reason: 'Tu reçois cet e-mail parce que tu as un compte We Are Climbers.',
    links: [{ label: 'Nous écrire', url: `mailto:${WAC_CONTACT_EMAIL}` }],
  },
  parent: {
    reason: 'Vous recevez cet e-mail parce que votre enfant a créé un compte We Are Climbers.',
    links: [{ label: 'Nous écrire', url: `mailto:${WAC_CONTACT_EMAIL}` }],
  },
  acheteur: {
    reason: 'Tu reçois cet e-mail suite à ta commande sur weareclimbers.fr.',
    links: [{ label: 'Nous écrire', url: `mailto:${WAC_CONTACT_EMAIL}` }],
  },
  prospect: {
    reason: 'Tu reçois cet e-mail suite à ta demande sur weareclimbers.fr.',
    links: [{ label: 'weareclimbers.fr', url: WAC_SITE_URL }],
  },
  interne: {
    reason: 'E-mail interne We Are Climbers.',
    links: [],
  },
};

export interface RenderEmailOptions {
  audience: Audience;
  subject: string;
  /** Texte d'aperçu affiché après l'objet dans la boîte de réception. */
  preheader: string;
  /** Petite ligne orange au-dessus du titre (« Tarif fidélité », « Ta commande »…). */
  eyebrow?: string;
  /** Titre en majuscules dans le bandeau vert. Court. */
  title: string;
  blocks: EmailBlock[];
  /** 'julien' par défaut (sauf interne : 'none'). */
  signature?: 'julien' | 'equipe' | 'none';
  /**
   * Formule avant la signature. Par défaut « À bientôt au pied du mur, »
   * (« Bien cordialement, » pour les parents).
   */
  signOff?: string;
  /** Remplace la raison et/ou les liens du pied par défaut du public. */
  footer?: { reason?: string; links?: FooterLink[] };
}

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

export function renderEmail(opts: RenderEmailOptions): RenderedEmail {
  const footer = {
    reason: opts.footer?.reason ?? FOOTERS[opts.audience].reason,
    links: opts.footer?.links ?? FOOTERS[opts.audience].links,
  };
  const signature = opts.signature ?? (opts.audience === 'interne' ? 'none' : 'julien');
  const signOff = opts.signOff ?? (opts.audience === 'parent' ? 'Bien cordialement,' : 'À bientôt au pied du mur,');

  let signatureHtml = '';
  let signatureText = '';
  if (signature === 'julien') {
    signatureHtml = `<p style="margin:28px 0 0;font:400 15px/1.5 ${BF};color:${C.green};">${escapeHtml(signOff)}<br><strong>Julien</strong><br><span style="font-size:13px;color:${C.muted};">Fondateur de We Are Climbers</span></p>`;
    signatureText = `${signOff}\nJulien\nFondateur de We Are Climbers`;
  } else if (signature === 'equipe') {
    signatureHtml = `<p style="margin:28px 0 0;font:400 15px/1.5 ${BF};color:${C.green};">${escapeHtml(signOff)}<br><strong>L'équipe We Are Climbers</strong></p>`;
    signatureText = `${signOff}\nL'équipe We Are Climbers`;
  }

  const linksHtml = footer.links
    .map((l) => `<a href="${safeUrl(l.url)}" style="color:${C.green};font-weight:700;">${escapeHtml(l.label)}</a>`)
    .join(' &nbsp;·&nbsp; ');
  const linksText = footer.links.map((l) => `${l.label} : ${l.url.replace(/^mailto:/, '')}`).join('\n');

  const html = `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light">
<title>${escapeHtml(opts.subject)}</title>
<link href="https://fonts.googleapis.com/css2?family=Roboto:wght@400;700&family=Syne:wght@700&display=swap" rel="stylesheet">
<style>
  body { margin:0; padding:0; }
  @media (max-width: 480px) {
    .wac-px { padding-left: 20px !important; padding-right: 20px !important; }
    .wac-h1 { font-size: 28px !important; }
    .wac-big { font-size: 44px !important; }
    .wac-step { font-size: 18px !important; }
    .wac-stack, .wac-stack tbody, .wac-stack tr, .wac-stack td { display: block !important; width: 100% !important; box-sizing: border-box !important; }
    .wac-stack td.wac-gap { height: 10px !important; }
  }
</style></head>
<body style="margin:0;padding:0;background:${C.light};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(opts.preheader)}&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.light};">
<tr><td align="center" style="padding:28px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;">
  <tr><td class="wac-px" style="background:${C.green};padding:26px 36px 0;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
      <td><img src="${WAC_LOGO_URL}" width="128" alt="We Are Climbers" style="display:block;border:0;width:128px;height:auto;color:${C.beige};font:700 14px ${HF};"></td>
      ${opts.audience === 'coach' ? `<td align="right" style="font:700 11px/1 ${HF};letter-spacing:.18em;text-transform:uppercase;color:${C.orange};">WAC Coach</td>` : ''}
    </tr></table>
  </td></tr>
  <tr><td class="wac-px" style="background:${C.green};padding:34px 36px 30px;">
    ${opts.eyebrow ? `<div style="font:700 12px/1 ${HF};letter-spacing:.2em;text-transform:uppercase;color:${C.orange};">${escapeHtml(opts.eyebrow)}</div>` : ''}
    <h1 class="wac-h1" style="margin:${opts.eyebrow ? '12px' : '0'} 0 0;font:700 34px/1.05 ${HF};letter-spacing:-0.02em;text-transform:uppercase;color:${C.beige};">${escapeHtml(opts.title)}</h1>
  </td></tr>
  <tr><td align="right" style="background:${C.green};padding:0;font-size:0;line-height:0;">
    <div style="display:inline-block;width:16px;height:16px;background:${C.orange};"></div>
  </td></tr>
  <tr><td class="wac-px" style="background:${C.beige};padding:34px 36px 30px;">
    ${opts.blocks.map((b) => b.html).join('\n')}
    ${signatureHtml}
  </td></tr>
  <tr><td class="wac-px" style="padding:22px 36px 8px;font:400 12px/1.6 ${BF};color:${C.muted};">
    ${escapeHtml(footer.reason)}${linksHtml ? `<br>${linksHtml}` : ''}<br>
    WeAreClimbers SAS · 64210 Bidart
  </td></tr>
</table>
</td></tr></table>
</body></html>`;

  // Une ligne vide entre deux blocs, jamais deux (blocs vides, signature 'none'…).
  const text = [
    opts.title.toUpperCase(),
    ...opts.blocks.map((b) => b.text.trim()).filter(Boolean),
    signatureText,
    ['--', footer.reason, linksText, 'WeAreClimbers SAS · 64210 Bidart'].filter(Boolean).join('\n'),
  ]
    .filter(Boolean)
    .join('\n\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return { subject: opts.subject, html, text };
}
