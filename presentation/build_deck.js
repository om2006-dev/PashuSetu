// Builds PashuSetu_Ennovators.pptx. Run from this folder: node build_deck.js
const path = require("path");
const pptxgen = require("pptxgenjs");
const SKILL = "C:/Users/Om Shanker/AppData/Roaming/Claude/local-agent-mode-sessions/skills-plugin/686682c1-401d-48cb-aafc-2ba91772dc2e/0850fccd-02ad-46f4-9a36-83ec0239f813/skills/pptx";
const { applyTheme } = require(path.join(SKILL, "scripts/apply_theme.js"));

const THEME = {
  name: "PashuSetu",
  headFontFace: "Cambria",
  bodyFontFace: "Calibri",
  colors: {
    dk1: "1A1B2E", lt1: "FFFFFF", dk2: "292860", lt2: "F2F5EC",
    accent1: "292860", accent2: "D9780F", accent3: "86A82A",
    accent4: "1F7A4A", accent5: "C0392B", accent6: "A86B00",
    hlink: "292860", folHlink: "46594D",
  },
};

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.33 x 7.5 in
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
pres.title = "PashuSetu: faster help for sick livestock";
pres.author = "Team Ennovators";
pres.company = "Team Ennovators";
const C = pres.SchemeColor;

const A = (f) => path.join(__dirname, "assets", f);
const MX = 0.7;             // side margin
const W = 13.33 - 2 * MX;   // content width

// ---------- Layouts ----------
pres.defineSlideMaster({
  title: "CONTENT",
  background: { color: C.background1 },
  margin: [0.5, MX, 0.6, MX],
  objects: [
    { text: { text: "PashuSetu  |  Team Ennovators", options: { x: MX, y: 7.0, w: 6, h: 0.3, fontSize: 11, color: C.text2, margin: 0, isTextBox: true } } },
  ],
  slideNumber: { x: 13.33 - MX - 0.8, y: 7.0, w: 0.8, h: 0.3, fontSize: 11, color: C.text2, align: "right" },
});
pres.defineSlideMaster({
  title: "TITLE",
  background: { color: C.background1 },
  margin: [0.5, MX, 0.5, MX],
});
pres.defineSlideMaster({
  title: "CLOSING",
  background: { color: C.text2 },
  margin: [0.5, MX, 0.5, MX],
});

// ---------- Helpers ----------
function titleText(slide, text, w) {
  slide.addText(text, {
    x: MX, y: 0.5, w: w || W, h: 1.2, fontSize: 36, bold: true, color: C.text2,
    fontFace: THEME.headFontFace, valign: "top", margin: 0, isTextBox: true, objectName: "Title",
  });
}
function bullets(slide, items, opts) {
  const runs = items.map((t, i) => ({ text: t, options: { bullet: true, breakLine: i < items.length - 1 } }));
  slide.addText(runs, Object.assign({
    x: MX, y: 2.0, w: 5.6, h: 3.0, fontSize: 22, color: C.text1, paraSpaceAfter: 14,
    valign: "top", margin: 0, isTextBox: true, objectName: "Bullets",
  }, opts || {}));
}
function box(slide, x, y, w, h, label, sub, o) {
  o = o || {};
  slide.addShape(pres.shapes.RECTANGLE, {
    x, y, w, h, fill: { color: o.fill || C.background2 },
    line: { color: o.line || C.text2, width: o.dash ? 1.5 : 1, dashType: o.dash ? "dash" : "solid" },
    objectName: "Box " + label,
  });
  slide.addText([
    { text: label, options: { bold: true, fontSize: 20, color: o.color || C.text2, breakLine: !!sub } },
    ...(sub ? [{ text: sub, options: { fontSize: 14, color: o.subColor || C.text1 } }] : []),
  ], { x: x + 0.15, y, w: w - 0.3, h, align: "center", valign: "middle", margin: 0, isTextBox: true });
}
function arrow(slide, x, y, w) {
  slide.addShape(pres.shapes.LINE, { x, y, w, h: 0, line: { color: C.text2, width: 2.25, endArrowType: "triangle" } });
}
function notes(slide, text) { slide.addNotes(text); }

// ===== 1 Title =====
{
  const s = pres.addSlide({ masterName: "TITLE" });
  s.addImage({ path: A("logo.png"), x: MX, y: 1.2, w: 4.6, h: 4.6 * 645 / 838, altText: "PashuSetu logo" });
  s.addText("Sick animals in villages get a vet too late", {
    x: 6.0, y: 1.1, w: 6.6, h: 1.9, fontSize: 40, bold: true, color: C.text2, fontFace: THEME.headFontFace,
    valign: "top", margin: 0, isTextBox: true, objectName: "Title",
  });
  bullets(s, [
    "Farmers often wait hours or days for any advice.",
    "Early outbreak signals stay local until they spread.",
    "PashuSetu connects farmer, vet and district office.",
  ], { x: 6.0, y: 3.2, w: 6.6, h: 2.4, fontSize: 20 });
  s.addText("Team Ennovators  |  Agriculture and Healthcare", {
    x: MX, y: 6.6, w: W, h: 0.4, fontSize: 16, color: C.text2, margin: 0, isTextBox: true,
  });
  notes(s, "We're Team Ennovators, working in agriculture and healthcare. When an animal falls sick in a village, the first hours decide the outcome. PashuSetu shortens that gap.");
}

// ===== 2 Problem numbers =====
{
  const s = pres.addSlide({ masterName: "CONTENT" });
  titleText(s, "Outbreaks cost animals and income");
  const gap = 0.5, colW = (W - 2 * gap) / 3;
  [
    ["536.76 million", "livestock in India, 36% of them cattle", "Source: PIB, 20th Livestock Census, 2019"],
    ["1,74,768", "cattle died of lumpy skin disease in 2022, worth about Rs 5,243 crore", "Source: Rajya Sabha reply, 2022"],
    ["Rs 12,000 crore+", "estimated yearly loss from foot and mouth disease (range Rs 12,000-14,000 crore)", "Source: published estimates, 2013-era studies"],
  ].forEach(([big, label, src], i) => {
    const x = MX + i * (colW + gap);
    s.addText(big, { x, y: 2.1, w: colW, h: 1.3, fontSize: 30, bold: true, color: C.accent2, fontFace: THEME.headFontFace, margin: 0, valign: "middle", isTextBox: true });
    s.addText(label, { x, y: 3.5, w: colW, h: 1.3, fontSize: 20, color: C.text1, margin: 0, valign: "top", isTextBox: true });
    s.addText(src, { x, y: 5.0, w: colW, h: 0.7, fontSize: 14, color: C.text2, margin: 0, valign: "top", isTextBox: true });
  });
  s.addText("Official reported figures; real losses are likely higher.", { x: MX, y: 6.2, w: W, h: 0.4, fontSize: 14, italic: true, color: C.text2, margin: 0, isTextBox: true });
  notes(s, "Lumpy skin disease killed 1,74,768 cattle in 2022 by official count. Foot and mouth kills few adults, but costs milk and work, estimated at Rs 12,000-14,000 crore a year. African swine fever killed 76,719 pigs in 2022. Avian influenza forced 7,444 chickens to be culled at Hesaraghatta, Karnataka, in April 2026. These are reported figures, so real losses are likely higher.");
}

// ===== 3 Report in own language =====
{
  const s = pres.addSlide({ masterName: "CONTENT" });
  titleText(s, "A farmer can report in minutes, in their own language", 7.3);
  bullets(s, [
    "Photo, symptoms and a short description in one form.",
    "Works in English, Hindi and Kannada.",
    "Phone-first layout with large touch targets.",
  ], { y: 2.2, w: 6.6 });
  const h = 5.1, w = h * 750 / 1624;
  s.addImage({ path: A("report-form-mobile.jpg"), x: 13.33 - MX - w - 0.8, y: 1.55, w, h, altText: "PashuSetu report form on a phone", shadow: { type: "outer", color: "000000", opacity: 0.2, blur: 8, offset: 3, angle: 90 } });
  notes(s, "The farmer opens the app, adds a photo and describes the problem. They never need to write English.");
}

// ===== 4 First aid flow =====
{
  const s = pres.addSlide({ masterName: "CONTENT" });
  titleText(s, "The farmer gets first-aid advice immediately");
  bullets(s, [
    "AI reads the report against our livestock knowledge base.",
    "Advice is a temporary measure, with a disclaimer.",
    "A vet reviews it later.",
  ], { y: 1.9, w: W, h: 1.9, fontSize: 22 });
  const bw = 3.0, bh = 1.5, y = 4.6, gap = 1.0;
  const x1 = MX + (W - (3 * bw + 2 * gap)) / 2;
  box(s, x1, y, bw, bh, "1. Farmer reports", "photo and symptoms");
  arrow(s, x1 + bw + 0.1, y + bh / 2, gap - 0.2);
  box(s, x1 + bw + gap, y, bw, bh, "2. AI first aid", "from the knowledge base");
  arrow(s, x1 + 2 * bw + gap + 0.1, y + bh / 2, gap - 0.2);
  box(s, x1 + 2 * (bw + gap), y, bw, bh, "3. Vet reviews", "confirms or corrects");
  notes(s, "While the vet is on the way, the farmer already knows what to do and what to avoid. The advice is clearly marked as temporary.");
}

// ===== 5 Vet decides =====
{
  const s = pres.addSlide({ masterName: "CONTENT" });
  titleText(s, "The vet sees the case and has the final say", 6.0);
  bullets(s, [
    "Vet confirms, edits or rejects the AI assessment.",
    "Corrections are stored with the case.",
    "Farmer and district are notified.",
  ], { y: 2.5, w: 5.4 });
  const w = 6.4, h = w * 581 / 800;
  s.addImage({ path: A("incident-review.jpg"), x: 13.33 - MX - w, y: 1.8, w, h, altText: "Vet incident review page", shadow: { type: "outer", color: "000000", opacity: 0.2, blur: 8, offset: 3, angle: 90 } });
  notes(s, "The AI never has the last word. The vet does, and every correction is recorded.");
}

// ===== 6 District and state =====
{
  const s = pres.addSlide({ masterName: "CONTENT" });
  titleText(s, "District and state offices see outbreaks as they form");
  bullets(s, [
    "Cases roll up into district and state dashboards.",
    "Risk zones are shown as red, yellow and green.",
    "Officials can send targeted alerts.",
  ], { y: 1.9, w: W, h: 1.9, fontSize: 22 });
  const bw = 3.0, bh = 1.3, y = 4.3, gap = 1.0, x1 = MX + (W - (3 * bw + 2 * gap)) / 2;
  box(s, x1, y, bw, bh, "Farm cases", "reports and vet reviews");
  arrow(s, x1 + bw + 0.1, y + bh / 2, gap - 0.2);
  box(s, x1 + bw + gap, y, bw, bh, "District office", "active cases, alerts");
  arrow(s, x1 + 2 * bw + gap + 0.1, y + bh / 2, gap - 0.2);
  box(s, x1 + 2 * (bw + gap), y, bw, bh, "State office", "risk map, trends");
  // risk legend: colour plus label
  const lx = x1 + 2 * (bw + gap), ly = 5.95;
  [["Red: high", C.accent5], ["Yellow: moderate", C.accent6], ["Green: low", C.accent4]].forEach(([t, col], i) => {
    const xx = x1 + i * 3.4;
    s.addShape(pres.shapes.OVAL, { x: xx, y: ly + 0.07, w: 0.22, h: 0.22, fill: { color: col }, line: { color: col } });
    s.addText(t, { x: xx + 0.35, y: ly, w: 2.6, h: 0.36, fontSize: 14, color: C.text1, margin: 0, isTextBox: true, valign: "middle" });
  });
  notes(s, "Officials stop waiting for monthly reports. They see where cases are clustering today.");
}

// ===== 7 Knowledge base =====
{
  const s = pres.addSlide({ masterName: "CONTENT" });
  titleText(s, "We would rather say 'see a vet' than guess");
  bullets(s, [
    "42 documents, split into 87 searchable chunks.",
    "Team files, Indian government sources, veterinary manuals.",
    "Answers are limited to the animal type reported.",
  ], { y: 1.9, w: W, h: 1.9, fontSize: 22 });
  const hdr = (t) => ({ text: t, options: { bold: true, color: C.background1, fill: { color: C.text2 }, fontSize: 16 } });
  const cell = (t) => ({ text: t, options: { fontSize: 16, color: C.text1 } });
  s.addTable([
    [hdr("Animal group"), hdr("Example disease guides")],
    [cell("Cattle and buffalo"), cell("FMD, lumpy skin disease, mastitis")],
    [cell("Sheep and goat"), cell("PPR, sheep and goat pox")],
    [cell("Poultry"), cell("Avian influenza, Newcastle disease")],
    [cell("Pig"), cell("African swine fever, classical swine fever")],
  ], { x: MX, y: 4.0, w: W, colW: [4.0, W - 4.0], rowH: 0.5, border: { type: "solid", color: "C9D1C2", pt: 1 }, valign: "middle", margin: [0.05, 0.12, 0.05, 0.12] });
  notes(s, "We'd rather say 'unknown, see a vet' than guess. The knowledge base lists what it doesn't cover.");
}

// ===== 8 Call line =====
{
  const s = pres.addSlide({ masterName: "CONTENT" });
  titleText(s, "A phone call reaches farmers without the app");
  bullets(s, [
    "Farmer calls, speaks any language, AI records the case.",
    "The case lands in the same vet portal.",
    "Built: case-saving endpoints. Next: the phone number.",
  ], { y: 1.9, w: W, h: 1.9, fontSize: 22 });
  const bw = 2.3, bh = 1.45, y = 4.6, gap = 0.9, x1 = MX;
  const labels = [["Phone call", "number: next"], ["Speech to text", "any language"], ["Case saved", "built and tested"], ["Vet portal", "same as app cases"]];
  labels.forEach(([l, sub], i) => {
    const x = x1 + i * (bw + gap);
    box(s, x, y, bw, bh, l, sub, i === 0 ? { dash: true, line: C.accent2, subColor: C.accent6 } : {});
    if (i < labels.length - 1) arrow(s, x + bw + 0.08, y + bh / 2, gap - 0.16);
  });
  notes(s, "The case-saving side is built and tested. Connecting a real phone number is the remaining step.");
}

// ===== 9 Next steps =====
{
  const s = pres.addSlide({ masterName: "CONTENT" });
  titleText(s, "Next steps, in the order we will do them");
  const hdr = (t) => ({ text: t, options: { bold: true, color: C.background1, fill: { color: C.text2 }, fontSize: 18 } });
  const cell = (t, b) => ({ text: t, options: { fontSize: 20, color: C.text1, bold: !!b } });
  s.addTable([
    [hdr("#"), hdr("Step")],
    [cell("1", true), cell("Hosted database, spam limits, AI-set severity")],
    [cell("2", true), cell("Phone number for the call line")],
    [cell("3", true), cell("Payment after the vet visit")],
  ], { x: MX, y: 2.2, w: W, colW: [0.8, W - 0.8], rowH: 0.8, border: { type: "solid", color: "C9D1C2", pt: 1 }, valign: "middle", margin: [0.05, 0.15, 0.05, 0.15] });
  notes(s, "These are the steps in the order we'll do them. We'd welcome your view on what matters most.");
}

// ===== 10 Ask =====
{
  const s = pres.addSlide({ masterName: "CLOSING" });
  s.addText("Thank you", {
    x: MX, y: 0.6, w: W, h: 0.9, fontSize: 36, bold: true, color: C.background1, fontFace: THEME.headFontFace, margin: 0, isTextBox: true, objectName: "Title",
  });
  const team = [["Priyanshu Raj", "Team Leader"], ["Namana J Hadya", "Team member"], ["Arjun Agrawal", "Team member"], ["Harshit Kumar", "Team member"]];
  const cw = (W - 3 * 0.3) / 4;
  team.forEach(([n, r], i) => {
    const x = MX + i * (cw + 0.3);
    s.addText([
      { text: n, options: { bold: true, fontSize: 20, color: C.background1, breakLine: true } },
      { text: r, options: { fontSize: 14, color: C.background2 } },
    ], { x, y: 2.6, w: cw, h: 0.9, margin: 0, valign: "top", isTextBox: true });
  });
  s.addText("Team Ennovators  |  Agriculture and Healthcare", {
    x: MX, y: 4.2, w: W, h: 0.4, fontSize: 14, color: C.background2, margin: 0, isTextBox: true,
  });
  notes(s, "Thank you. I'm Priyanshu Raj, with Namana, Arjun and Harshit. We'd be glad to take your questions.");
}

(async () => {
  const out = path.join(__dirname, "PashuSetu_Ennovators.pptx");
  await pres.writeFile({ fileName: out });
  await applyTheme(out, THEME);
  console.log("written", out);
})();
