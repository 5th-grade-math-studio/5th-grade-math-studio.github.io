import { describe, expect, it } from 'vitest';
import { GRADE_LIST } from '../src/data/curriculum.ts';
import { MATH_GLOSSARY_ENTRIES } from '../src/data/mathGlossary.ts';
import {
  buildCoverHtml,
  buildFreeSamplerHtml,
  buildFullBundleHtml,
  buildInitialPinterestState,
  buildPinterestPinHtml,
  buildPinterestSundayQueue,
  buildPreviewHtml,
  buildSchoolFlyerHtml,
  buildSchoolGiftEmail,
  buildSku4CoverHtml,
  buildStoreListingFiles,
  buildTptAvatarHtml,
  buildTptBannerHtml,
  buildUploadChecklist,
  type CoverVariant,
  type PinterestPinVariant,
} from './buildProducts.ts';
import { renderSpiralWorkspaceHtml } from './templates/spiralWorkspaces.ts';

const FORBIDDEN_AI_REGEX = /\b(?:ai|gemini|llm|chatgpt|openai)\b|powered by ai/i;
const ALLOWED_URL_PREFIXES = ['http://www.w3.org/2000/svg', 'https://elementarymath.org'];
const G3_TO_G5_GRADE_LIST = GRADE_LIST.filter((g) => g.grade >= 3);
const G3_TO_G5_GLOSSARY_ENTRIES = MATH_GLOSSARY_ENTRIES.filter((entry) =>
  entry.unitRefs.some((ref) => ref.grade >= 3)
);

function extractAllUrls(content: string): string[] {
  const matches = content.match(/https?:\/\/[^\s"'<>)\]]+/gi);
  return matches ?? [];
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function htmlContainsText(html: string, text: string): boolean {
  const escaped = text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
  return html.includes(text) || html.includes(escaped);
}

describe('store-kit printable product pipeline', () => {
  const fullHtml = buildFullBundleHtml();
  const samplerHtml = buildFreeSamplerHtml();
  const previewHtml = buildPreviewHtml();
  const coverVariants: CoverVariant[] = ['bundle', 'sampler', 'thumb-anchors', 'thumb-glossary'];
  const coverHtmls = coverVariants.map((variant) => ({ variant, html: buildCoverHtml(variant) }));
  const pinVariants: PinterestPinVariant[] = [
    'box-division',
    'five-roles',
    'area-model',
    'bilingual-glossary',
    'unlike-fractions',
    'decimals-volume',
    'sku2-box-division-pack',
    'sku3-g3-fractions-line',
    'sku4-g4-multiply-fractions',
    'sku5-g5-geometry-coords',
  ];
  const pinHtmls = pinVariants.map((variant) => ({ variant, html: buildPinterestPinHtml(variant) }));
  const pinterestQueue = buildPinterestSundayQueue();
  const listings = buildStoreListingFiles();

  it('includes all 70 bilingual glossary terms (English and Spanish) in the full bundle', () => {
    expect(G3_TO_G5_GLOSSARY_ENTRIES.length).toBe(70);
    for (const entry of G3_TO_G5_GLOSSARY_ENTRIES) {
      expect(htmlContainsText(fullHtml, entry.termEn), `Missing EN term: ${entry.termEn}`).toBe(true);
      expect(htmlContainsText(fullHtml, entry.termEs), `Missing ES term: ${entry.termEs}`).toBe(true);
    }
  });

  it('includes all 21 units, all 27 studios, and renders valid QR SVG paths', () => {
    let unitCount = 0;
    let studioCount = 0;
    for (const gradeDef of G3_TO_G5_GRADE_LIST) {
      for (const unit of gradeDef.units) {
        unitCount += 1;
        expect(htmlContainsText(fullHtml, unit.title), `Missing unit: ${unit.title}`).toBe(true);
        for (const studio of unit.studios) {
          studioCount += 1;
          expect(htmlContainsText(fullHtml, studio.title), `Missing studio: ${studio.title}`).toBe(true);
        }
      }
    }
    expect(unitCount).toBe(21);
    expect(studioCount).toBe(27);

    const qrPaths = fullHtml.match(/shape-rendering="crispEdges"><rect[^>]+><path d="M/g) ?? [];
    expect(qrPaths.length).toBeGreaterThanOrEqual(70);
  });

  it('keeps watermark strictly inside Preview PDF and absent from Full Bundle and Free Sampler', () => {
    expect(previewHtml).toContain('PREVIEW · ELEMENTARYMATH.ORG');
    expect(fullHtml).not.toContain('PREVIEW · ELEMENTARYMATH.ORG');
    expect(samplerHtml).not.toContain('PREVIEW · ELEMENTARYMATH.ORG');
  });

  it('generates exactly the intended page counts for sampler, preview, and full bundle', () => {
    expect(samplerHtml.match(/<section class="page/g)?.length).toBe(4);
    expect(previewHtml.match(/<section class="page/g)?.length).toBe(6);
    expect(fullHtml.match(/<section class="page/g)?.length).toBe(28);
  });

  it('generates distinct Grade 3, 4, and 5 Spiral Review packets and a 4-problem sampler', () => {
    expect(samplerHtml.match(/class="problem-card"/g)?.length).toBe(4);
    expect(fullHtml).toContain('Grade 3 Spiral Review Packet');
    expect(fullHtml).toContain('Grade 4 Spiral Review Packet');
    expect(fullHtml).toContain('Grade 5 Spiral Review Packet');
    expect(fullHtml).toContain('Seed #202603');
    expect(fullHtml).toContain('Seed #202604');
    expect(fullHtml).toContain('Seed #202605');
  });

  it('contains zero external CDN/font URLs and zero forbidden AI words across all HTML and pins', () => {
    const allHtmlDocuments: { name: string; content: string }[] = [
      { name: 'full-bundle', content: fullHtml },
      { name: 'free-sampler', content: samplerHtml },
      { name: 'preview', content: previewHtml },
      { name: 'tpt-banner', content: buildTptBannerHtml() },
      { name: 'tpt-avatar', content: buildTptAvatarHtml() },
      { name: 'cover-sku4', content: buildSku4CoverHtml() },
      ...coverHtmls.map((c) => ({ name: `cover-${c.variant}`, content: c.html })),
      ...pinHtmls.map((p) => ({ name: `pin-${p.variant}`, content: p.html })),
    ];

    for (const doc of allHtmlDocuments) {
      const urls = extractAllUrls(doc.content);
      for (const url of urls) {
        const isAllowed = ALLOWED_URL_PREFIXES.some((prefix) => url.startsWith(prefix));
        expect(isAllowed, `Disallowed URL in ${doc.name}: ${url}`).toBe(true);
      }

      const stripped = doc.content.replace(/<style>[\s\S]*?<\/style>/g, '');
      expect(stripped, `Forbidden AI wording in ${doc.name}`).not.toMatch(FORBIDDEN_AI_REGEX);
    }
  });

  it('enforces strictly same-store cross-links in listings and validates Pinterest Sunday queue', () => {
    const gumroadAllowed = ['https://elementarymath.org', 'https://elementarymathstudio.gumroad.com/l/'];
    const tptAllowed = ['https://elementarymath.org', 'https://www.teacherspayteachers.com/Product/'];
    const queueAllowed = [
      'https://elementarymath.org',
      'https://elementarymathstudio.gumroad.com/l/',
      'https://www.teacherspayteachers.com/Product/',
    ];

    for (const [name, content] of Object.entries(listings)) {
      const urls = extractAllUrls(content);
      const allowed = name.startsWith('gumroad_') ? gumroadAllowed : tptAllowed;
      for (const url of urls) {
        expect(
          allowed.some((prefix) => url.startsWith(prefix)),
          `Disallowed cross-store or external URL in ${name}: ${url}`
        ).toBe(true);
      }
      if (name.startsWith('gumroad_')) {
        expect(content, `TpT URL leaked into ${name}`).not.toMatch(/teacherspayteachers\.com/i);
      } else {
        expect(content, `Gumroad URL leaked into ${name}`).not.toMatch(/gumroad\.com/i);
      }
      expect(content, `Forbidden AI wording in ${name}`).not.toMatch(FORBIDDEN_AI_REGEX);
    }

    expect(listings['gumroad_free_sampler.md']).toContain('https://elementarymathstudio.gumroad.com/l/ljadkb');
    expect(listings['gumroad_free_sampler.md']).toContain('https://elementarymathstudio.gumroad.com/l/lguitk');
    expect(listings['gumroad_free_sampler.md']).toContain('https://elementarymathstudio.gumroad.com/l/ucyraa');
    expect(listings['gumroad_free_sampler.md']).toContain('https://elementarymathstudio.gumroad.com/l/kondit');
    expect(listings['gumroad_free_sampler.md']).toContain('https://elementarymathstudio.gumroad.com/l/zykac');
    expect(listings['gumroad_paid_bundle.md']).toContain('https://elementarymathstudio.gumroad.com/l/mazlw');
    expect(listings['gumroad_paid_bundle.md']).toContain('https://elementarymathstudio.gumroad.com/l/lguitk');
    expect(listings['gumroad_paid_bundle.md']).toContain('https://elementarymathstudio.gumroad.com/l/ucyraa');
    expect(listings['gumroad_paid_bundle.md']).toContain('https://elementarymathstudio.gumroad.com/l/kondit');
    expect(listings['gumroad_paid_bundle.md']).toContain('https://elementarymathstudio.gumroad.com/l/zykac');
    expect(listings['tpt_free_sampler.md']).toContain('18950095');
    expect(listings['tpt_free_sampler.md']).toContain('18952567');
    expect(listings['tpt_free_sampler.md']).toContain('18950738');
    expect(listings['tpt_free_sampler.md']).toContain('18953410');
    expect(listings['tpt_free_sampler.md']).toContain('18954825');
    expect(listings['tpt_paid_bundle.md']).toContain('18950071');
    expect(listings['tpt_paid_bundle.md']).toContain('18952567');
    expect(listings['tpt_paid_bundle.md']).toContain('18950738');
    expect(listings['tpt_paid_bundle.md']).toContain('18953410');
    expect(listings['tpt_paid_bundle.md']).toContain('18954825');

    const sku4Cover = buildSku4CoverHtml();
    expect(sku4Cover).toContain('3 × 2/5 = 6/5 = 1 1/5');
    expect(sku4Cover).not.toContain('EQUIVALENT FRACTION BARS');
    expect(sku4Cover).not.toContain('1/2 = 2/4 = 4/8');

    const expectedPins = [
      'pin_01_box_division_1000x1500.png',
      'pin_02_five_roles_1000x1500.png',
      'pin_07_sku2_box_division_pack_1000x1500.png',
      'pin_08_sku3_g3_fractions_line_1000x1500.png',
      'pin_09_sku4_g4_multiply_fractions_1000x1500.png',
      'pin_10_sku5_g5_geometry_coords_1000x1500.png',
      'pin_03_area_model_1000x1500.png',
      'pin_04_bilingual_glossary_1000x1500.png',
      'pin_05_unlike_fractions_1000x1500.png',
      'pin_06_decimals_volume_1000x1500.png',
    ];
    for (const filename of expectedPins) {
      expect(pinterestQueue, `Missing pin filename in queue: ${filename}`).toContain(filename);
    }
    const pinState = buildInitialPinterestState();
    expect(pinState.pins.map((p) => p.filename)).toEqual(expectedPins);
    expect(pinState.pins.filter((p) => p.status === 'published').map((p) => p.id)).toEqual([
      'pin_01',
      'pin_02',
    ]);
    expect(pinState.pins.filter((p) => p.status === 'queued').map((p) => p.id)).toEqual([
      'pin_07',
      'pin_08',
      'pin_09',
      'pin_10',
      'pin_03',
      'pin_04',
      'pin_05',
      'pin_06',
    ]);
    for (const pin of pinState.pins) {
      expect(
        queueAllowed.some((prefix) => pin.destinationUrl.startsWith(prefix)),
        `Disallowed destinationUrl in pinState ${pin.id}: ${pin.destinationUrl}`
      ).toBe(true);
      expect(pin.title).not.toMatch(FORBIDDEN_AI_REGEX);
      expect(pin.description).not.toMatch(FORBIDDEN_AI_REGEX);
      expect(pin.title).not.toMatch(/\bamplify\b/i);
      expect(pin.description).not.toMatch(/\bamplify\b/i);
    }
    for (const url of extractAllUrls(pinterestQueue)) {
      expect(
        queueAllowed.some((prefix) => url.startsWith(prefix)),
        `Disallowed URL in Pinterest queue: ${url}`
      ).toBe(true);
    }
    expect(pinterestQueue).not.toMatch(FORBIDDEN_AI_REGEX);
    expect(pinterestQueue).not.toMatch(/\bamplify\b/i);
  });

  it('emits complete copy-paste listing files with zero placeholder tokens', () => {
    const expectedFiles = [
      'gumroad_free_sampler.md',
      'gumroad_paid_bundle.md',
      'tpt_free_sampler.md',
      'tpt_paid_bundle.md',
    ];
    for (const file of expectedFiles) {
      expect(listings[file], `Missing listing: ${file}`).toBeTruthy();
      expect(listings[file]).not.toMatch(/\b(?:TODO|TBD|undefined|NaN)\b/);
      expect(listings[file]).toMatch(new RegExp(escapeRegExp('elementarymath.org')));
    }
  });

  it('omits third-party publisher trademarks, FTC reference prices, and includes the official CCSS copyright notice', () => {
    const ccssNotice =
      '© Copyright 2010. National Governors Association Center for Best Practices and Council of Chief State School Officers. All rights reserved.';
    expect(fullHtml).toContain(ccssNotice);
    expect(samplerHtml).toContain(ccssNotice);
    expect(previewHtml).toContain(ccssNotice);

    const allDocuments: { name: string; content: string }[] = [
      { name: 'full-bundle', content: fullHtml },
      { name: 'free-sampler', content: samplerHtml },
      { name: 'preview', content: previewHtml },
      { name: 'tpt-banner', content: buildTptBannerHtml() },
      { name: 'tpt-avatar', content: buildTptAvatarHtml() },
      { name: 'cover-sku4', content: buildSku4CoverHtml() },
      ...coverHtmls.map((c) => ({ name: `cover-${c.variant}`, content: c.html })),
      ...pinHtmls.map((p) => ({ name: `pin-${p.variant}`, content: p.html })),
      ...Object.entries(listings).map(([name, content]) => ({ name, content })),
    ];

    for (const doc of allDocuments) {
      expect(doc.content, `Trademark mention in ${doc.name}`).not.toMatch(/\bamplify\b/i);
      expect(doc.content, `Reference price wording in ${doc.name}`).not.toMatch(
        /regular price \$25|launch special|launch price/i
      );
    }
  });

  it('builds a clean 1-page New Years Gift school flyer and staff email with zero commercial/store mentions', () => {
    const flyerHtml = buildSchoolFlyerHtml();
    const emailText = buildSchoolGiftEmail();
    const ccssNotice =
      '© Copyright 2010. National Governors Association Center for Best Practices and Council of Chief State School Officers. All rights reserved.';

    expect(flyerHtml.match(/<section class="page/g)?.length).toBe(1);
    expect(flyerHtml).toContain(ccssNotice);

    const commercialPattern =
      /\b(?:gumroad|teacherspayteachers|tpt|bundle|buy|price|purchase|storefront)\b|\$\d+/i;
    for (const [label, content] of [
      ['school-flyer', flyerHtml],
      ['staff-email', emailText],
    ] as const) {
      expect(content, `Commercial reference in ${label}`).not.toMatch(commercialPattern);
      expect(content, `Trademark mention in ${label}`).not.toMatch(/\bamplify\b/i);
      const stripped = content.replace(/<style>[\s\S]*?<\/style>/g, '');
      expect(stripped, `Forbidden AI wording in ${label}`).not.toMatch(FORBIDDEN_AI_REGEX);
      for (const url of extractAllUrls(content)) {
        expect(
          ALLOWED_URL_PREFIXES.some((prefix) => url.startsWith(prefix)),
          `Disallowed URL in ${label}: ${url}`
        ).toBe(true);
      }
    }

    const qrCount = flyerHtml.match(/shape-rendering="crispEdges"><rect[^>]+><path d="M/g)?.length ?? 0;
    expect(qrCount).toBe(5);
  });

  it('uses only valid curriculum/app routes in every rendered elementarymath.org QR link', () => {
    const validRoutes = new Set<string>(['/', '/grade-3', '/grade-4', '/grade-5', '/warm-up', '/exit-ticket', '/review-packet']);
    for (const gradeDef of GRADE_LIST) {
      for (const unit of gradeDef.units) {
        for (const studio of unit.studios) {
          validRoutes.add(studio.path);
        }
      }
    }

    const urlMatches = fullHtml.match(/https:\/\/elementarymath\.org\/#\/[^"<\s?]+/g) ?? [];
    expect(urlMatches.length).toBeGreaterThan(0);
    for (const rawUrl of urlMatches) {
      const route = rawUrl.replace('https://elementarymath.org/#', '');
      expect(validRoutes.has(route), `Invalid route in full bundle: ${route}`).toBe(true);
    }
  });

  it('replaces all generic work-box placeholders with structured, non-spoiling workspaces across SKU 0 and SKU 1', () => {
    for (const [label, html] of [
      ['sampler', samplerHtml],
      ['full-bundle', fullHtml],
      ['preview', previewHtml],
    ] as const) {
      const stripped = html.replace(/<style>[\s\S]*?<\/style>/g, '');
      expect(stripped, `Generic work-box found in ${label}`).not.toContain('class="work-box"');
      expect(stripped, `Fallback workspace found in ${label}`).not.toContain('ws-fallback');
    }

    // SKU 0 Sampler: Prism volume + Box Division
    expect(samplerHtml).toContain('vol-workspace');
    expect(samplerHtml).toContain('box-div-frame');
    expect(samplerHtml).toContain('Base (l × w)');
    expect(samplerHtml).toContain('class="box-div-div-num">13<');
    expect(samplerHtml).toContain('class="box-div-div-num">25<');

    // SKU 1 Full Bundle + Preview: G3/G4/G5 specific workspaces
    expect(fullHtml).toContain('3/4');
    expect(fullHtml).toContain('Draw jumps of 1/4 starting at 0');
    expect(fullHtml).toContain('FACTOR PAIRS (28)');
    expect(fullHtml).toContain('0.4 = ___ / 100');
    expect(fullHtml).toContain('0.38 = ___ / 100');
    expect(fullHtml).toContain('Shade 6/10 + 8/100');
    expect(fullHtml).toContain('skip-strip');
    expect(fullHtml).toContain('data-boxes="4"');
    expect(fullHtml).toContain('area-model-tbl');
    expect(fullHtml).toContain('86');
    expect(previewHtml).toContain('area-model-tbl');
    expect(previewHtml).toContain('vol-workspace');
    expect(previewHtml).toContain('box-div-frame');

    // Non-spoiling check on direct spiral workspace output
    const wsDiv = renderSpiralWorkspaceHtml('sampler', 1, 'Divide: 546 ÷ 13 = ?');
    expect(wsDiv).toContain('box-div-frame');
    expect(wsDiv).not.toContain('42');

    const wsArea = renderSpiralWorkspaceHtml('g5', 4, 'Multiply: 86 × 18 = ?');
    expect(wsArea).toContain('area-model-tbl');
    expect(wsArea).not.toContain('1,548');
    expect(wsArea).not.toContain('1548');

    const wsL = renderSpiralWorkspaceHtml(
      'g3',
      3,
      'An L-shaped patio starts as a 9 × 6 rectangle with a 3 × 1 corner cut out. What is the total area in square units?'
    );
    expect(wsL).toContain('OUTER − CUTOUT');
    expect(wsL).not.toContain('51');

    // Anti-spoiler check for "? × 5 = 20" (g3 Problem #6 on Page 22): must NOT draw 4 boxes labeled "5"
    const wsUnknown = renderSpiralWorkspaceHtml('g3', 5, 'Find the missing number: ? × 5 = 20');
    expect(wsUnknown).toContain('? groups');
    expect(wsUnknown.match(/>5<\/text>/g)?.length ?? 0).toBe(2);
    const g3Problem6Slice = fullHtml.slice(
      fullHtml.indexOf('Find the missing number: ? × 5 = 20'),
      fullHtml.indexOf('Find the missing number: ? × 5 = 20') + 2000
    );
    expect(g3Problem6Slice).toContain('? groups');
    expect(g3Problem6Slice.match(/>5<\/text>/g)?.length ?? 0).toBe(2);
  });

  it('builds a complete upload checklist referencing all PDFs, covers, and listings without forbidden wording', () => {
    const checklist = buildUploadChecklist();
    expect(checklist).toContain('01_ElementaryMath_Free_Sampler_Grades_3-5.pdf');
    expect(checklist).toContain('02_ElementaryMath_Grades_3-5_Bilingual_Companion_Bundle.pdf');
    expect(checklist).toContain('03_ElementaryMath_Bundle_Preview_Watermarked.pdf');
    expect(checklist).toContain('covers/cover_free_sampler_1000x1000.png');
    expect(checklist).toContain('covers/cover_bundle_1000x1000.png');
    expect(checklist).toContain('listings/gumroad_free_sampler.md');
    expect(checklist).toContain('listings/tpt_paid_bundle.md');
    expect(checklist).not.toMatch(FORBIDDEN_AI_REGEX);
    expect(checklist).not.toMatch(/\bamplify\b/i);
  });
});
