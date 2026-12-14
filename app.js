'use strict';

const $ = (id) => document.getElementById(id);
const PRIORITIES = ['Buy first', 'Buy next', 'Buy later'];
const CATEGORIES = ['seating', 'lighting', 'textiles', 'storage', 'decor', 'paint'];
let designData = null;
let selectedConcept = null;
let conceptList = [];
let acceptedItems = [];
let currentBudget = {};
let budgetSelectionWarning = '';
let photoUploadRevision = 0;
let roomRevision = 0;
let aiInFlight = false;
let activeAiController = null;
const SAMPLE_MODE = new URLSearchParams(window.location.search).get('mode') === 'sample';
const SAMPLE_DESIGN_DATA = JSON.parse(JSON.stringify(window.DESIGN_DATA));
if (SAMPLE_MODE) {
  document.body.classList.add('sample-mode');
  const modeLink = document.querySelector('.header-links a');
  modeLink.href = '/';
  modeLink.textContent = 'Open interactive editor';
  document.querySelector('.demo-banner').textContent =
    'Fictional sample plan. Room details and budget are invented for demonstration; illustrations are local drawings, not photos. No product catalog was provided.';
}

function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined && text !== null) element.textContent = String(text);
  return element;
}

function asText(value, fallback = 'Not provided') {
  if (typeof value === 'string' || typeof value === 'number') {
    const text = String(value).trim();
    return text || fallback;
  }
  if (Array.isArray(value)) {
    const items = value.filter((item) => typeof item === 'string' || typeof item === 'number');
    return items.length ? items.map((item) => String(item).trim()).filter(Boolean).join(', ') : fallback;
  }
  return fallback;
}

function asList(value) {
  if (!Array.isArray(value)) return [];
  return value.filter((item) => typeof item === 'string' || typeof item === 'number')
    .map((item) => String(item).trim())
    .filter(Boolean);
}

function addListItems(list, values, emptyMessage) {
  list.replaceChildren();
  const items = asList(values);
  if (!items.length) {
    list.append(node('li', 'empty-item', emptyMessage));
    return;
  }
  for (const item of items) list.append(node('li', '', item));
}

function addTags(list, values) {
  list.replaceChildren();
  const items = asList(values);
  if (!items.length) {
    list.append(node('li', 'empty-item', 'No keep items were provided.'));
    return;
  }
  for (const item of items) list.append(node('li', '', item));
}

function setNotice(text, isError = false) {
  const notice = $('data-message');
  notice.textContent = text;
  notice.classList.toggle('error', isError);
  notice.classList.remove('hidden');
}

function hidden(element, shouldHide) {
  element.classList.toggle('hidden', shouldHide);
}

function validHex(value) {
  return typeof value === 'string' && /^#[\da-fA-F]{6}$/.test(value);
}

function localImageSource(value) {
  if (typeof value !== 'string') return '';
  if (/^\.\/assets\/[A-Za-z0-9._-]+\.svg$/.test(value)) return value;
  if (/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(value)) return value;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname === 'www.ikea.com'
      && url.pathname.startsWith('/bh/en/images/') ? value : '';
  } catch {
    return '';
  }
}

function addIllustration(container, item, className) {
  const src = localImageSource(item && item.src);
  if (!src) return false;
  const figure = node('figure', className);
  const image = document.createElement('img');
  image.src = src;
  image.alt = asText(item.alt, 'Decorative room illustration');
  image.loading = 'lazy';
  image.addEventListener('error', () => {
    const fallback = localImageSource(item && item.fallback_src);
    if (!fallback || image.dataset.fallbackApplied) return;
    image.dataset.fallbackApplied = 'true';
    image.src = fallback;
    const caption = figure.querySelector('figcaption');
    if (caption) caption.textContent = 'Retailer photo unavailable; local concept illustration shown.';
  });
  figure.append(image);
  const caption = asText(item.caption, '');
  if (caption) figure.append(node('figcaption', '', caption));
  container.append(figure);
  return true;
}

function addPaletteRoomScene(container, concept, index) {
  const palette = Array.isArray(concept.colors)
    ? concept.colors.filter((color) => color && validHex(color.hex)).map((color) => color.hex)
    : [];
  const wallColor = palette[1] || '#eee8dc';
  const sofaColor = palette[0] || '#718070';
  const accentColor = palette[2] || '#b78368';
  const woodColor = palette[3] || '#76533f';
  const svgNamespace = 'http://www.w3.org/2000/svg';
  const figure = node('figure', 'concept-image generated-concept-image');
  const scene = document.createElementNS(svgNamespace, 'svg');
  scene.setAttribute('viewBox', '0 0 640 360');
  scene.setAttribute('role', 'img');
  scene.setAttribute('aria-label', `Palette-based room illustration for ${asText(concept.name, `concept ${index + 1}`)}`);

  const addShape = (tag, attributes) => {
    const shape = document.createElementNS(svgNamespace, tag);
    for (const [name, value] of Object.entries(attributes)) shape.setAttribute(name, String(value));
    scene.append(shape);
  };

  addShape('rect', { x: 0, y: 0, width: 640, height: 260, fill: wallColor });
  addShape('rect', { x: 0, y: 260, width: 640, height: 100, fill: woodColor });
  addShape('rect', { x: 0, y: 255, width: 640, height: 7, fill: '#ffffff', opacity: 0.8 });
  addShape('rect', { x: 430, y: 45, width: 145, height: 118, rx: 3, fill: '#d9e8e9', stroke: '#ffffff', 'stroke-width': 12 });
  addShape('line', { x1: 502, y1: 50, x2: 502, y2: 158, stroke: '#ffffff', 'stroke-width': 7 });
  addShape('line', { x1: 437, y1: 104, x2: 568, y2: 104, stroke: '#ffffff', 'stroke-width': 7 });
  addShape('ellipse', { cx: 300, cy: 291, rx: 230, ry: 45, fill: accentColor, opacity: 0.8 });
  addShape('rect', { x: 115, y: 170, width: 260, height: 88, rx: 22, fill: sofaColor });
  addShape('rect', { x: 97, y: 190, width: 48, height: 78, rx: 15, fill: sofaColor });
  addShape('rect', { x: 345, y: 190, width: 48, height: 78, rx: 15, fill: sofaColor });
  addShape('rect', { x: 135, y: 181, width: 102, height: 45, rx: 12, fill: wallColor, opacity: 0.82 });
  addShape('rect', { x: 250, y: 181, width: 102, height: 45, rx: 12, fill: accentColor, opacity: 0.88 });
  addShape('line', { x1: 142, y1: 254, x2: 137, y2: 278, stroke: '#3e4748', 'stroke-width': 8 });
  addShape('line', { x1: 354, y1: 254, x2: 359, y2: 278, stroke: '#3e4748', 'stroke-width': 8 });
  addShape('rect', { x: 420, y: 222, width: 112, height: 13, rx: 6, fill: woodColor });
  addShape('line', { x1: 434, y1: 235, x2: 430, y2: 267, stroke: woodColor, 'stroke-width': 6 });
  addShape('line', { x1: 518, y1: 235, x2: 522, y2: 267, stroke: woodColor, 'stroke-width': 6 });
  addShape('line', { x1: 72, y1: 112, x2: 72, y2: 232, stroke: '#566b59', 'stroke-width': 6 });
  addShape('ellipse', { cx: 60, cy: 144, rx: 27, ry: 12, fill: '#71866a', transform: 'rotate(-35 60 144)' });
  addShape('ellipse', { cx: 84, cy: 164, rx: 28, ry: 12, fill: '#82947b', transform: 'rotate(35 84 164)' });
  addShape('rect', { x: 48, y: 230, width: 48, height: 35, rx: 5, fill: accentColor });
  addShape('line', { x1: 562, y1: 170, x2: 562, y2: 254, stroke: '#3e4748', 'stroke-width': 6 });
  addShape('path', { d: 'M535 171 Q562 135 589 171 Z', fill: wallColor, stroke: '#3e4748', 'stroke-width': 4 });

  figure.append(scene, node('figcaption', '', 'AI palette illustration; not a photograph or measured room rendering.'));
  container.append(figure);
}

function formatMoney(value, currency) {
  if (!Number.isFinite(value) || typeof currency !== 'string' || !currency.trim()) return 'Price unavailable';
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${value.toFixed(2)} ${currency}`;
  }
}

function renderRoom(data) {
  const room = data.room || {};
  const dimensions = room.dimensions || {};
  const features = room.features || {};
  const household = room.household_needs || {};
  const region = room.region || {};
  const dimensionParts = ['length', 'width', 'height']
    .map((key) => dimensions[key])
    .filter((value) => Number.isFinite(value) && value > 0);
  const dimensionText = dimensionParts.length === 3
    ? `${dimensionParts.join(' × ')} ${asText(dimensions.unit, '')}`.trim()
    : 'Dimensions incomplete';
  const confidence = asText(dimensions.confidence, 'not provided');

  $('room-meta').textContent = [asText(room.room_type, 'Room type not provided'), asText(region.country, '')]
    .filter(Boolean).join(' · ');
  const details = $('room-details');
  details.replaceChildren();
  const facts = [
    ['Estimated size', `${dimensionText} · ${confidence} confidence`],
    ['Walls', asText(features.walls)],
    ['Floor', asText(features.floor)],
    ['Windows', asText(features.windows)],
    ['Lighting', asText(features.lighting)],
    ['Existing furniture', asText(features.existing_furniture)],
    ['Style preferences', asText(data.user_style_profile && data.user_style_profile.styles)],
    ['Avoid', asText(data.user_style_profile && data.user_style_profile.disliked_styles)],
    ['Household needs', householdSummary(household)],
    ['Region / currency', [asText(region.country, ''), asText(region.currency, '')].filter(Boolean).join(' · ') || 'Not provided'],
  ];
  for (const [label, value] of facts) {
    details.append(node('dt', '', label), node('dd', '', value));
  }

  const customized = data.user_customized === true;
  const aiGenerated = data.ai_generated === true;
  $('strength-heading').textContent = aiGenerated ? 'AI-suggested strengths — review' : customized ? 'Assessment unavailable' : 'What is already working';
  $('problem-heading').textContent = aiGenerated ? 'AI-suggested concerns — review' : customized ? 'Assessment unavailable' : 'Opportunities to improve';
  addListItems($('strength-list'), customized && !aiGenerated ? [] : asList(data.analysis && data.analysis.strengths).slice(0, 3),
    customized && !aiGenerated ? 'Apply your details and request AI suggestions to create an assessment.' : 'No strengths were provided in this plan.');
  addListItems($('problem-list'), customized && !aiGenerated ? [] : asList(data.analysis && data.analysis.problems).slice(0, 3),
    customized && !aiGenerated ? 'Apply your details and request AI suggestions to create an assessment.' : 'No concerns were provided in this plan.');
  addTags($('keep-list'), room.keep_list);
  const roomGallery = $('room-gallery');
  roomGallery.replaceChildren();
  const roomImages = Array.isArray(room.photos) ? room.photos : [];
  $('room-images-heading').textContent = roomImages.some((image) =>
    image && typeof image.src === 'string' && image.src.startsWith('data:image/'))
    ? 'Your room image preview' : 'Fictional sample room illustration';
  let roomImageCount = 0;
  for (const image of roomImages) {
    if (addIllustration(roomGallery, image, 'room-image')) roomImageCount += 1;
  }
  if (!roomImageCount) {
    roomGallery.append(node('p', 'empty-item', 'No room images were supplied.'));
  }

  const notes = [];
  if (dimensionText === 'Dimensions incomplete') notes.push('Room dimensions are incomplete. Confirm measurements before relying on fit recommendations.');
  if (!['high', 'medium', 'low'].includes(String(dimensions.confidence || '').toLowerCase())) {
    notes.push('Dimension confidence was not supplied; confirm measurements before purchasing.');
  } else if (String(dimensions.confidence).toLowerCase() !== 'high') {
    notes.push(`Room dimensions have ${String(dimensions.confidence).toLowerCase()} confidence. Please confirm them before purchasing.`);
  }
  $('assumption-note').textContent = notes.join(' ');
  hidden($('assumption-note'), notes.length === 0);
  const aiNotes = asList(data.ai_assumptions);
  addListItems($('ai-assumptions-list'), aiNotes, '');
  hidden($('ai-assumption-panel'), !aiNotes.length);
}

function householdSummary(household) {
  if (!household || typeof household !== 'object') return 'Not provided';
  const entries = [
    ['Kids', household.kids],
    ['Pets', household.pets],
    ['Work from home', household.work_from_home],
    ['Rental restrictions', household.rental_restrictions],
  ].filter(([, value]) => value !== undefined && value !== null && value !== '');
  return entries.length
    ? entries.map(([label, value]) => `${label}: ${displayHouseholdValue(value)}`).join(' · ')
    : 'Not provided';
}

function displayHouseholdValue(value) {
  if (value === true) return 'Yes';
  if (value === false) return 'No';
  return asText(value);
}

function renderConcepts(data) {
  conceptList = Array.isArray(data.concepts)
    ? data.concepts.filter((concept) => concept && typeof concept === 'object')
    : [];
  const concepts = conceptList;
  $('concept-list').replaceChildren();
  $('concept-count').textContent = concepts.length
    ? `${concepts.length} ${concepts.length === 1 ? 'concept' : 'concepts'}`
    : 'No concepts';
  if (!concepts.length) {
    $('concept-list').append(node('p', 'empty-item', 'No design concepts were provided.'));
    hidden($('selected-concept'), true);
    return;
  }

  for (const [index, concept] of concepts.entries()) {
    if (!concept || typeof concept !== 'object') continue;
    const card = node('button', 'concept-card');
    card.type = 'button';
    card.setAttribute('aria-pressed', 'false');
    if (data.ai_generated) addPaletteRoomScene(card, concept, index);
    else addIllustration(card, concept.image, 'concept-image');
    card.append(
      node('h3', '', asText(concept.name, 'Untitled concept')),
      node('p', '', asText(concept.mood, 'Mood description not provided')),
      node('span', 'concept-pick', 'View this direction')
    );
    card.addEventListener('click', () => selectConcept(concept.id, index));
    $('concept-list').append(card);
  }

  const selectedIndex = concepts.findIndex((concept) => concept && concept.id === data.selected_concept_id);
  selectConcept(selectedIndex >= 0 ? concepts[selectedIndex].id : concepts[0].id,
    selectedIndex >= 0 ? selectedIndex : 0);
}

function selectConcept(conceptId, conceptIndex) {
  const concept = conceptList[conceptIndex];
  if (!concept || typeof concept !== 'object') return;
  selectedConcept = concept;

  const cards = $('concept-list').querySelectorAll('.concept-card');
  cards.forEach((card, index) => {
    const selected = index === conceptIndex;
    card.setAttribute('aria-pressed', String(selected));
    const action = card.querySelector('.concept-pick');
    if (action) action.textContent = selected ? 'Selected direction' : 'View this direction';
  });

  $('selected-name').textContent = asText(concept.name, 'Untitled concept');
  $('selected-mood').textContent = asText(concept.mood, 'Mood description not provided');
  const styles = asList(designData.user_style_profile && designData.user_style_profile.styles);
  $('selected-style').textContent = styles.length ? `Style: ${styles.join(', ')}` : 'Style profile not provided';
  renderPalette(concept.colors);
  renderShopping(concept);
  renderLayout(concept);
  hidden($('selected-concept'), false);
}

function renderPalette(colors) {
  const palette = $('palette');
  palette.replaceChildren();
  if (!Array.isArray(colors) || !colors.length) {
    palette.append(node('p', 'empty-item', 'No palette colors were provided.'));
    return;
  }
  for (const color of colors) {
    if (!color || typeof color !== 'object' || !validHex(color.hex)) continue;
    const swatch = node('div', 'swatch');
    const chip = node('span', 'swatch-chip');
    chip.style.setProperty('--swatch-color', color.hex);
    chip.setAttribute('aria-hidden', 'true');
    const label = asText(color.name, color.hex);
    swatch.append(chip, node('span', '', label));
    palette.append(swatch);
  }
  if (!palette.childElementCount) palette.append(node('p', 'empty-item', 'Palette colors were not valid hex values.'));
}

function productCatalog(data) {
  const catalog = Array.isArray(data.product_catalog) ? data.product_catalog : [];
  return new Map(catalog
    .filter((product) => product && typeof product === 'object' && typeof product.id === 'string')
    .map((product) => [product.id, product]));
}

function recommendationFitIsConfirmed(recommendation) {
  const fit = recommendation && recommendation.fit_check;
  return Boolean(fit && fit.status === 'verified'
    && fit.fits_room_dimensions === true
    && Number.isFinite(fit.clearance_cm) && fit.clearance_cm >= 80
    && fit.doors_windows_clear === true);
}

function recommendationStyleIsConfirmed(recommendation) {
  const check = recommendation && recommendation.style_check;
  return Boolean(check && check.status === 'verified'
    && check.matches_user_profile === true
    && check.excluded_disliked_styles === true);
}

function productFitsRoom(product, room) {
  const productDimensions = product && product.dimensions;
  const roomDimensions = room && room.dimensions;
  if (!productDimensions || !roomDimensions
    || String(productDimensions.unit).toLowerCase() !== 'cm') return false;
  const itemWidth = productDimensions.width;
  const itemDepth = productDimensions.depth;
  const conversion = { cm: 1, m: 100, ft: 30.48 }[String(roomDimensions.unit).toLowerCase()];
  const roomLength = roomDimensions.length * conversion;
  const roomWidth = roomDimensions.width * conversion;
  if (![itemWidth, itemDepth, roomLength, roomWidth].every((value) => Number.isFinite(value) && value > 0)) return false;
  return (itemWidth <= roomLength && itemDepth <= roomWidth)
    || (itemDepth <= roomLength && itemWidth <= roomWidth);
}

function catalogRecommendations(data) {
  const room = data.room || {};
  const roomType = asText(room.room_type, '').toLowerCase();
  const isLivingSpace = ['living room', 'family room', 'lounge'].some((type) => roomType.includes(type));
  const region = room.region || {};
  const currency = asText(data.budget && data.budget.currency, '').toUpperCase();
  if (!isLivingSpace || !asText(region.country, '').toLowerCase().includes('bahrain') || currency !== 'BHD') return [];

  const styles = new Set(asList(data.user_style_profile && data.user_style_profile.styles)
    .map((style) => style.toLowerCase()));
  const disliked = new Set(asList(data.user_style_profile && data.user_style_profile.disliked_styles)
    .map((style) => style.toLowerCase()));
  if (!styles.size) return [];

  const dimensions = room.dimensions || {};
  const hasDimensions = ['length', 'width', 'height'].every((key) => Number.isFinite(dimensions[key]) && dimensions[key] > 0);
  return [...productCatalog(data).values()]
    .filter((product) => String(product.currency).toUpperCase() === currency
      && Array.isArray(product.styles) && product.styles.some((style) => styles.has(style.toLowerCase()))
      && !product.styles.some((style) => disliked.has(style.toLowerCase()))
      && (!hasDimensions || productFitsRoom(product, room)))
    .map((product, index) => ({
      product_id: product.id,
      priority: index === 0 ? 'Buy first' : index === 1 ? 'Buy next' : 'Buy later',
      source: 'curated_catalog',
    }));
}

function renderShopping(concept) {
  const budget = designData.budget || {};
  const total = budget.total;
  const currency = asText(budget.currency, '');
  const bufferPercent = budget.buffer_percent;
  const budgetValid = Number.isFinite(total) && total > 0
    && currency.length > 0
    && Number.isFinite(bufferPercent) && bufferPercent >= 5 && bufferPercent <= 10;

  $('budget-note').textContent = budgetValid
    ? `Total budget ${formatMoney(total, currency)} · ${bufferPercent}% held for delivery and tax.${designData.room && designData.room.region && designData.room.region.currency && designData.room.region.currency !== currency ? ` Your selected regional currency is ${designData.room.region.currency}; this budget remains in ${currency} and has not been converted.` : ''}`
    : 'Budget details are incomplete. A reliable total cannot be calculated until the budget, currency, and 5–10% buffer are provided.';
  const catalog = productCatalog(designData);
  const conceptRecommendations = Array.isArray(concept.recommendations) ? concept.recommendations : [];
  const recommendations = conceptRecommendations.length ? conceptRecommendations : catalogRecommendations(designData);
  const unavailable = [];
  acceptedItems = [];
  budgetSelectionWarning = '';

  for (const priority of PRIORITIES) {
    const host = $(`products-${priority.toLowerCase().replace(/^buy /, '')}`);
    host.replaceChildren();
    const matching = recommendations.filter((item) => item && item.priority === priority);
    let count = 0;
    for (const recommendation of matching) {
      const product = catalog.get(recommendation.product_id);
      if (!product || !CATEGORIES.includes(String(product.category || '').toLowerCase())) {
        unavailable.push('A recommendation did not match a provided catalog product and was omitted.');
        continue;
      }
      if (!Number.isFinite(product.price) || product.price < 0
        || String(product.currency || '').toUpperCase() !== currency.toUpperCase()) {
        unavailable.push(`${asText(product.name, 'A catalog item')} has no usable price in ${currency || 'the budget currency'} and was omitted from the cost tracker.`);
        continue;
      }
      if (recommendation.source !== 'curated_catalog' && !recommendationFitIsConfirmed(recommendation)) {
        unavailable.push(`${asText(product.name, 'A catalog item')} lacks confirmed 80 cm clearance and door/window checks, so it was not shown as a recommendation.`);
        continue;
      }
      if (recommendation.source !== 'curated_catalog' && !recommendationStyleIsConfirmed(recommendation)) {
        unavailable.push(`${asText(product.name, 'A catalog item')} lacks a confirmed style-profile and disliked-style check, so it was omitted.`);
        continue;
      }
      if (recommendation.source !== 'curated_catalog' && !productFitsRoom(product, designData.room)) {
        unavailable.push(`${asText(product.name, 'A catalog item')} lacks compatible dimensions or does not fit the provided room measurements, so it was omitted.`);
        continue;
      }
      if (String(product.category).toLowerCase() === 'paint'
        && hasRentalRestrictions(designData.room && designData.room.household_needs)
        && recommendation.rental_compatible !== true) {
        unavailable.push(`${asText(product.name, 'A catalog paint item')} was omitted because rental compatibility was not confirmed.`);
        continue;
      }

      const item = { product, recommendation, priority, included: recommendation.source !== 'curated_catalog' };
      acceptedItems.push(item);
      host.append(productCard(item, acceptedItems.length - 1));
      count += 1;
    }
    if (!count) host.append(node('p', 'empty-item', 'No catalog-backed product recommendations are available.'));
  }

  if (budgetValid) {
    let planned = 0;
    const purchaseLimit = total * (1 - bufferPercent / 100);
    for (const item of acceptedItems) {
      if (item.recommendation.source === 'curated_catalog') {
        item.included = false;
        continue;
      }
      item.included = planned + item.product.price <= purchaseLimit + 0.005;
      if (item.included) planned += item.product.price;
    }
  } else {
    for (const item of acceptedItems) item.included = false;
  }
  for (const [index, item] of acceptedItems.entries()) {
    const checkbox = $(`product-${item.priority.toLowerCase().replace(/^buy /, '').replace(/ /g, '-')}-${index}`);
    if (checkbox) checkbox.checked = item.included;
  }

  const statusNote = $('catalog-note');
  const checkedOn = asText(designData.catalog_checked_on, 'unknown date');
  const catalogNote = `IKEA Bahrain catalog checked ${checkedOn}. Prices and stock can change. Confirm item fit, placement, doors, windows, and walkways before purchase; selecting an item only adds its price to this estimate.`;
  statusNote.textContent = [catalogNote, ...new Set(unavailable)].join(' ');
  hidden(statusNote, !designData.catalog_checked_on && unavailable.length === 0);
  renderBudget(budgetValid, total, currency, bufferPercent);
}

function productCard(item, itemIndex) {
  const { product, recommendation, priority } = item;
  const card = node('article', 'product-card');
  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.checked = item.included;
  checkbox.id = `product-${priority.toLowerCase().replace(/^buy /, '').replace(/ /g, '-')}-${itemIndex}`;
  checkbox.setAttribute('aria-label', `Include ${asText(product.name, 'catalog product')} in the budget`);
  checkbox.addEventListener('change', () => {
    if (checkbox.checked) {
      const state = currentBudget;
      const otherSpend = acceptedItems
        .filter((candidate) => candidate !== item && candidate.included)
        .reduce((sum, candidate) => sum + candidate.product.price, 0);
      const cap = state.budgetValid ? state.total * (1 - state.bufferPercent / 100) : -1;
      if (!state.budgetValid || otherSpend + item.product.price > cap + 0.005) {
        checkbox.checked = false;
        budgetSelectionWarning = state.budgetValid
          ? 'That item would exceed the purchase limit after keeping the delivery and tax reserve. Uncheck another item first.'
          : 'A valid budget is required before selecting products.';
        renderBudgetState();
        return;
      }
    }
    item.included = checkbox.checked;
    budgetSelectionWarning = '';
    renderBudgetState();
  });

  const details = node('div');
  details.append(
    node('h4', '', asText(product.name, 'Unnamed catalog product')),
    node('p', 'product-meta', `${asText(product.category)} · ${asText(product.description, 'Description not provided')}`)
  );
  const dims = product.dimensions || {};
  const dimensionsText = ['width', 'depth', 'height']
    .map((key) => Number.isFinite(dims[key]) && dims[key] > 0 ? `${key} ${dims[key]}` : '')
    .filter(Boolean).join(' · ');
  if (dimensionsText) {
    details.append(node('p', 'product-dimensions', `Catalog dimensions: ${dimensionsText} ${asText(dims.unit, '')}`.trim()));
  }
  if (recommendation.source === 'curated_catalog') {
    const source = node('a', 'product-source', `View at ${asText(product.source_name, 'retailer')}`);
    try {
      const sourceUrl = new URL(product.source_url);
      if (sourceUrl.protocol === 'https:' && sourceUrl.hostname === 'www.ikea.com'
        && sourceUrl.pathname.startsWith('/bh/en/p/')) {
        source.href = sourceUrl.href;
        source.target = '_blank';
        source.rel = 'noopener noreferrer';
        details.append(source);
      }
    } catch {
      details.append(node('p', 'product-dimensions', 'Retailer source link unavailable.'));
    }
    details.append(node('p', 'product-dimensions', 'Measure placement and confirm clearances before purchase.'));
  } else {
    const fit = recommendation.fit_check;
    details.append(node('p', 'product-dimensions',
      `Fit check: ${fit.clearance_cm} cm clearance; doors and windows confirmed clear.`));
  }

  const price = node('strong', 'product-price', formatMoney(product.price, product.currency));
  card.append(checkbox, details, price);
  return card;
}

function renderBudget(budgetValid, total, currency, bufferPercent) {
  currentBudget = { budgetValid, total, currency, bufferPercent };
  renderBudgetState();
}

function renderBudgetState() {
  const state = currentBudget;
  const included = acceptedItems.filter((item) => item.included);
  const spend = included.reduce((sum, item) => sum + item.product.price, 0);
  const total = state.total;
  const currency = state.currency;
  const reserved = state.budgetValid ? total * state.bufferPercent / 100 : null;
  const cap = state.budgetValid ? total - reserved : null;
  const remaining = state.budgetValid ? cap - spend : null;
  const over = state.budgetValid && spend > cap + 0.005;

  $('selected-total').textContent = formatMoney(spend, currency);
  $('budget-remaining-label').textContent = state.budgetValid
    ? `Left after ${state.bufferPercent}% reserve` : 'Available budget';
  $('budget-remaining').textContent = state.budgetValid
    ? formatMoney(remaining, currency) : 'Not available';

  const bar = $('budget-bar');
  const ratio = state.budgetValid && cap > 0 ? Math.max(0, Math.min(100, spend / cap * 100)) : 0;
  bar.style.width = `${ratio}%`;
  bar.classList.toggle('over', over);
  bar.parentElement.setAttribute('aria-label', state.budgetValid
    ? `Selected items ${formatMoney(spend, currency)} of ${formatMoney(cap, currency)} available after reserve`
    : 'Budget information is not available');

  const status = $('budget-status');
  status.classList.toggle('over', over);
  status.classList.toggle('ok', state.budgetValid && !over);
  if (!state.budgetValid) {
    status.textContent = 'No budget total is estimated because the required budget data is missing or invalid.';
  } else if (over) {
    status.textContent = `Over the purchase limit by ${formatMoney(spend - cap, currency)}. Uncheck items or review the provided plan.`;
  } else {
    const unselected = acceptedItems.some((item) => !item.included);
    status.textContent = `${formatMoney(reserved, currency)} remains reserved for delivery and tax.${unselected ? ' Catalog matches start unchecked. Confirm fit, stock, and current price before selecting.' : ''}`;
  }
  if (budgetSelectionWarning) status.textContent += ` ${budgetSelectionWarning}`;

  renderBreakdown(included, spend, currency);
}

function renderBreakdown(items, totalSpend, currency) {
  const host = $('budget-breakdown');
  host.replaceChildren();
  const totals = new Map();
  for (const item of items) {
    const category = String(item.product.category).toLowerCase();
    totals.set(category, (totals.get(category) || 0) + item.product.price);
  }
  if (!totals.size) {
    host.append(node('p', 'empty-item', 'Select a verified catalog item to see the category split.'));
    return;
  }
  for (const category of CATEGORIES) {
    const amount = totals.get(category) || 0;
    if (!amount) continue;
    const row = node('div', 'breakdown-row');
    row.append(node('span', 'breakdown-label', titleCase(category)),
      node('strong', '', formatMoney(amount, currency)));
    const track = node('div', 'breakdown-track');
    track.setAttribute('aria-label', `${titleCase(category)} share of selected product cost`);
    const fill = node('div', 'breakdown-fill');
    fill.style.width = `${totalSpend > 0 ? amount / totalSpend * 100 : 0}%`;
    track.append(fill);
    row.append(track);
    host.append(row);
  }
}

function titleCase(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function hasRentalRestrictions(household) {
  const value = household && household.rental_restrictions;
  return value === true || (typeof value === 'string' && value.trim().length > 0);
}

function renderLayout(concept) {
  const layout = concept.layout || {};
  const clearance = layout.minimum_clearance_cm;
  const clearanceVerified = Number.isFinite(clearance) && clearance >= 80;
  $('focal-point').textContent = asText(layout.focal_point, 'Focal point not provided.');
  addListItems($('layout-list'), layout.notes,
    'No arrangement notes were provided. Confirm clear routes around doors and windows.');

  const household = designData.room && designData.room.household_needs || {};
  const householdNotes = [];
  if (household.kids !== undefined && household.kids !== false && household.kids !== '') {
    householdNotes.push(`Children: ${displayHouseholdValue(household.kids)}.`);
  }
  if (household.pets !== undefined && household.pets !== false && household.pets !== '') {
    householdNotes.push(`Pets: ${displayHouseholdValue(household.pets)}.`);
  }
  if (household.work_from_home !== undefined && household.work_from_home !== false && household.work_from_home !== '') {
    householdNotes.push(`Work from home: ${displayHouseholdValue(household.work_from_home)}.`);
  }
  if (household.rental_restrictions !== undefined && household.rental_restrictions !== false && household.rental_restrictions !== '') {
    householdNotes.push(`Rental restrictions: ${displayHouseholdValue(household.rental_restrictions)}.`);
  }
  addListItems($('household-list'), householdNotes, 'No household or rental requirements were provided.');

  $('walkway-badge').textContent = clearanceVerified
    ? `Verified clearance: ${clearance} cm`
    : 'Clearance not verified';
  $('walkway-badge').classList.toggle('warning', !clearanceVerified);
  const caveats = [];
  if (!clearanceVerified) caveats.push('An 80 cm minimum walkway has not been confirmed in the supplied layout data.');
  if (layout.doors_windows_clear !== true) caveats.push('Door and window clearance has not been confirmed.');
  caveats.push('Confirm every measurement in the room before moving furniture. This plan is not a structural, electrical, or installation assessment.');
  $('layout-caveat').textContent = caveats.join(' ');
}

function csvValues(value) {
  return value.split(',').map((item) => item.trim()).filter(Boolean);
}

function setStyleChoices(groupId, otherId, values) {
  const selected = new Set(asList(values));
  const choices = Array.from($(groupId).querySelectorAll('input[type="checkbox"]'));
  const known = new Set(choices.map((choice) => choice.value));
  choices.forEach((choice) => { choice.checked = selected.has(choice.value); });
  $(otherId).value = Array.from(selected).filter((value) => !known.has(value)).join(', ');
}

function getStyleChoices(groupId, otherId) {
  const choices = Array.from($(groupId).querySelectorAll('input[type="checkbox"]'))
    .filter((choice) => choice.checked)
    .map((choice) => choice.value);
  return Array.from(new Set([...choices, ...csvValues($(otherId).value)]));
}

function setSelectWithOther(selectId, otherId, value) {
  const select = $(selectId);
  const other = $(otherId);
  const knownValues = Array.from(select.options).map((option) => option.value);
  if (knownValues.includes(value)) {
    select.value = value;
    other.value = '';
  } else {
    select.value = 'Other';
    other.value = value || '';
  }
  hidden(other, select.value !== 'Other');
}

function selectWithOtherValue(selectId, otherId) {
  const select = $(selectId);
  return select.value === 'Other' ? $(otherId).value.trim() : select.value;
}

function syncOtherField(selectId, otherId) {
  const other = $(otherId);
  if ($(selectId).value !== 'Other') other.value = '';
  hidden(other, $(selectId).value !== 'Other');
}

function fillRoomForm(data) {
  const room = data.room || {};
  const dimensions = room.dimensions || {};
  const features = room.features || {};
  const household = room.household_needs || {};
  const region = room.region || {};
  setSelectWithOther('input-room-type', 'input-room-type-other', room.room_type || '');
  $('input-length').value = Number.isFinite(dimensions.length) ? dimensions.length : '';
  $('input-width').value = Number.isFinite(dimensions.width) ? dimensions.width : '';
  $('input-height').value = Number.isFinite(dimensions.height) ? dimensions.height : '';
  $('input-unit').value = dimensions.unit || 'cm';
  $('input-confidence').value = dimensions.confidence || 'low';
  setSelectWithOther('input-walls', 'input-walls-other', features.walls || '');
  setSelectWithOther('input-floor', 'input-floor-other', features.floor || '');
  setSelectWithOther('input-windows', 'input-windows-other', features.windows || '');
  setSelectWithOther('input-lighting', 'input-lighting-other', features.lighting || '');
  $('input-furniture').value = features.existing_furniture || '';
  $('input-keep').value = asList(room.keep_list).join(', ');
  setStyleChoices('input-styles', 'input-styles-other', data.user_style_profile && data.user_style_profile.styles);
  setStyleChoices('input-avoid', 'input-avoid-other', data.user_style_profile && data.user_style_profile.disliked_styles);
  $('input-kids').checked = household.kids === true;
  $('input-pets').checked = household.pets === true;
  $('input-work').checked = household.work_from_home === true;
  const rental = household.rental_restrictions;
  $('input-rental').checked = rental === true || (typeof rental === 'string' && rental.trim().length > 0);
  $('input-rental-notes').value = typeof rental === 'string' ? rental : '';
  setSelectWithOther('input-country', 'input-country-other', region.country || 'Bahrain');
  $('input-currency').value = region.currency || 'USD';
  const budget = data.budget || {};
  $('input-budget').value = Number.isFinite(budget.total) ? budget.total : '';
  $('input-buffer').value = Number.isFinite(budget.buffer_percent) ? String(budget.buffer_percent) : '8';
}

function applyRoomForm(event) {
  event.preventDefault();
  if (SAMPLE_MODE) return;
  const wantsAI = event.submitter && event.submitter.id === 'generate-ai';
  const dimensionIds = ['input-length', 'input-width', 'input-height'];
  const rawDimensions = dimensionIds.map((id) => $(id).value.trim());
  const hasAnyDimension = rawDimensions.some(Boolean);
  if (hasAnyDimension && rawDimensions.some((value) => !value || !Number.isFinite(Number(value)) || Number(value) <= 0)) {
    $('form-message').textContent = 'Enter all three positive room dimensions, or leave all three blank.';
    const firstInvalid = dimensionIds.find((id) => !$(id).value.trim() || Number($(id).value) <= 0);
    if (firstInvalid) $(firstInvalid).focus();
    return;
  }

  if (wantsAI && !$('ai-consent').checked) {
    $('form-message').textContent = 'Check the consent box before sending room details to Groq.';
    $('ai-consent').focus();
    return;
  }
  const budgetValue = $('input-budget').value.trim();
  const budgetTotal = budgetValue ? Number(budgetValue) : null;
  if (budgetValue && (!Number.isFinite(budgetTotal) || budgetTotal <= 0)) {
    $('form-message').textContent = 'Enter a positive budget amount or leave the budget blank.';
    $('input-budget').focus();
    return;
  }
  const room = designData.room;
  room.room_type = selectWithOtherValue('input-room-type', 'input-room-type-other') || 'Room type not provided';
  room.dimensions = {
    length: hasAnyDimension ? Number(rawDimensions[0]) : null,
    width: hasAnyDimension ? Number(rawDimensions[1]) : null,
    height: hasAnyDimension ? Number(rawDimensions[2]) : null,
    unit: $('input-unit').value,
    confidence: $('input-confidence').value,
  };
  room.features = {
    walls: selectWithOtherValue('input-walls', 'input-walls-other'),
    floor: selectWithOtherValue('input-floor', 'input-floor-other'),
    windows: selectWithOtherValue('input-windows', 'input-windows-other'),
    lighting: selectWithOtherValue('input-lighting', 'input-lighting-other'),
    existing_furniture: $('input-furniture').value.trim(),
  };
  room.keep_list = csvValues($('input-keep').value);
  room.household_needs = {
    kids: $('input-kids').checked,
    pets: $('input-pets').checked,
    work_from_home: $('input-work').checked,
    rental_restrictions: $('input-rental').checked
      ? ($('input-rental-notes').value.trim() || true) : false,
  };
  room.region = {
    country: selectWithOtherValue('input-country', 'input-country-other'),
    currency: $('input-currency').value,
  };
  designData.user_style_profile = {
    styles: getStyleChoices('input-styles', 'input-styles-other'),
    inspiration_images: [],
    disliked_styles: getStyleChoices('input-avoid', 'input-avoid-other'),
  };
  designData.budget = {
    total: budgetTotal,
    currency: $('input-currency').value,
    buffer_percent: Number($('input-buffer').value),
  };
  designData.analysis = { strengths: [], problems: [] };
  designData.concepts = SAMPLE_DESIGN_DATA.concepts.map((concept) => ({
    ...concept,
    recommendations: [],
  }));
  designData.selected_concept_id = SAMPLE_DESIGN_DATA.selected_concept_id;
  designData.ai_assumptions = [];
  designData.ai_generated = false;
  designData.user_customized = true;
  roomRevision += 1;
  $('form-message').textContent = 'Room details applied. Ask Groq for new suggestions, or keep using the sample concepts.';
  renderDesign();
  if (wantsAI) requestAiDesignSuggestions();
}

function readImageFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener('load', () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('The image could not be read.'));
        return;
      }
      const preview = new Image();
      preview.addEventListener('load', () => {
        if (!preview.naturalWidth || !preview.naturalHeight
          || preview.naturalWidth > 6000 || preview.naturalHeight > 6000) {
          reject(new Error('The image dimensions are not supported.'));
          return;
        }
        resolve(reader.result);
      });
      preview.addEventListener('error', () => reject(new Error('The selected file is not a readable image.')));
      preview.src = reader.result;
    });
    reader.addEventListener('error', () => reject(new Error('The image could not be read.')));
    reader.readAsDataURL(file);
  });
}

function validAiDesign(data) {
  return Boolean(data && typeof data === 'object'
    && data.analysis && Array.isArray(data.analysis.strengths)
    && Array.isArray(data.analysis.problems)
    && Array.isArray(data.concepts) && data.concepts.length === 3
    && Array.isArray(data.assumptions)
    && data.concepts.every((concept) => concept && typeof concept.name === 'string'
      && typeof concept.mood === 'string' && Array.isArray(concept.colors)
      && concept.layout && Array.isArray(concept.layout.notes)));
}

async function requestAiDesignSuggestions() {
  if (aiInFlight || SAMPLE_MODE) return;
  if (!$('ai-consent').checked) {
    $('form-message').textContent = 'Check the consent box before sending room details to Groq.';
    $('ai-consent').focus();
    return;
  }
  aiInFlight = true;
  const revision = roomRevision;
  const button = $('generate-ai');
  button.disabled = true;
  const originalLabel = button.textContent;
  button.textContent = 'Generating suggestions…';
  $('form-message').textContent = 'Sending your room details to Groq. Please wait; this app does not save the request.';
  activeAiController = new AbortController();
  const timeoutId = window.setTimeout(() => activeAiController.abort(), 30000);
  const selectedPhotos = (designData.room.photos || [])
    .filter((photo) => photo && typeof photo.src === 'string'
      && /^data:image\/(?:jpeg|png|webp);base64,/.test(photo.src))
    .map((photo) => photo.src);
  const roomInput = { ...designData.room };
  delete roomInput.photos;
  const payload = {
    room: roomInput,
    user_style_profile: designData.user_style_profile,
    budget: designData.budget,
    photos: selectedPhotos,
    photo_consent: true,
  };
  try {
    const response = await fetch('/api/design', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'RoomPlanner' },
      body: JSON.stringify(payload),
      signal: activeAiController.signal,
      credentials: 'same-origin',
    });
    let result;
    try {
      result = await response.json();
    } catch {
      throw new Error('The local server returned an unreadable response. Your room details remain on this page.');
    }
    if (!response.ok) {
      throw new Error(typeof result.error === 'string' ? result.error : 'AI suggestions are unavailable. Your room details remain on this page.');
    }
    if (revision !== roomRevision) {
      $('form-message').textContent = 'Discarded the late AI result because room details changed. Apply the updated details and try again.';
      return;
    }
    if (!validAiDesign(result.design)) {
      throw new Error('The AI response did not match the required format. Your room details are preserved; you can continue with the sample plan.');
    }
    designData.analysis = result.design.analysis;
    designData.concepts = result.design.concepts.map((concept, index) => ({
      ...concept,
      id: `ai-concept-${index + 1}`,
      recommendations: [],
    }));
    designData.selected_concept_id = designData.concepts[0].id;
    designData.ai_assumptions = result.design.assumptions;
    designData.ai_generated = true;
    designData.user_customized = true;
    $('form-message').textContent = 'AI suggestions are ready. Review all assumptions and verify measurements; no products or prices were generated.';
    setNotice('AI-generated suggestions are drafts for human review, not verified room measurements or professional advice.');
    renderDesign();
  } catch (error) {
    if (revision !== roomRevision) {
      $('form-message').textContent = 'The request ended after room details changed. The previous result was not applied; your inputs remain on this page.';
    } else if (error.name === 'AbortError') {
      $('form-message').textContent = 'The AI request timed out. Your room details remain on this page; use the sample plan or retry.';
    } else {
      $('form-message').textContent = `${error.message} Your room details remain on this page.`;
      setNotice(error.message, true);
    }
  } finally {
    window.clearTimeout(timeoutId);
    aiInFlight = false;
    activeAiController = null;
    button.disabled = false;
    button.textContent = originalLabel;
  }
}

async function previewRoomImages(event) {
  const files = Array.from(event.target.files || []);
  const revision = ++photoUploadRevision;
  event.target.value = '';
  if (!files.length) return;
  roomRevision += 1;
  if (files.length > 3) {
    $('photo-message').textContent = 'Choose no more than 3 images.';
    return;
  }
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
  const tooLarge = files.some((file) => file.size > 4 * 1024 * 1024);
  if (files.some((file) => !allowedTypes.includes(file.type))) {
    $('photo-message').textContent = 'Use JPEG, PNG, or WebP images. SVG and other file types are not accepted.';
    return;
  }
  if (tooLarge) {
    $('photo-message').textContent = 'Each image must be 4 MB or smaller.';
    return;
  }
  try {
    const images = await Promise.all(files.map(async (file) => ({
      src: await readImageFile(file),
      alt: `User-selected room image: ${file.name}`,
      caption: 'Local preview. If you request AI suggestions with consent, this image is sent to Groq; the app does not save it.',
    })));
    if (revision !== photoUploadRevision) return;
    designData.room.photos = images;
    renderRoom(designData);
    setNotice('Image preview added locally. This offline demo does not analyze photos; room details remain as shown.');
    $('photo-message').textContent = `${images.length} image${images.length === 1 ? '' : 's'} previewed locally.`;
  } catch {
    if (revision === photoUploadRevision) {
      $('photo-message').textContent = 'Could not read the selected image. Try another JPEG, PNG, or WebP file.';
    }
  }
}

function renderDesign() {
  const data = SAMPLE_MODE ? SAMPLE_DESIGN_DATA : window.DESIGN_DATA;
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    designData = null;
    setNotice('Room design data has not been provided by the app. No products, prices, or room assumptions are being shown.', true);
    return;
  }
  designData = data;
  fillRoomForm(data);
  setNotice(data.ai_generated
    ? 'AI suggestions are drafts. Review their meaning and uncertainty before relying on them.'
    : data.user_customized
      ? 'Your room details are shown below. Apply them to update the preview or request optional AI suggestions.'
    : 'Plan details are fictional sample data. Confirm uncertain measurements and fit before buying.');
  renderRoom(data);
  renderConcepts(data);
}

window.renderDesign = renderDesign;
window.addEventListener('design-data-ready', renderDesign);
document.getElementById('room-form').addEventListener('submit', applyRoomForm);
document.querySelectorAll('#room-form input, #room-form select, #room-form textarea').forEach((input) => {
  input.addEventListener('input', () => { roomRevision += 1; });
  input.addEventListener('change', () => { roomRevision += 1; });
});
[
  ['input-room-type', 'input-room-type-other'],
  ['input-country', 'input-country-other'],
  ['input-walls', 'input-walls-other'],
  ['input-floor', 'input-floor-other'],
  ['input-windows', 'input-windows-other'],
  ['input-lighting', 'input-lighting-other'],
].forEach(([selectId, otherId]) => {
  $(selectId).addEventListener('change', () => syncOtherField(selectId, otherId));
});
document.getElementById('input-photos').addEventListener('change', previewRoomImages);
document.getElementById('input-rental').addEventListener('change', () => {
  if (!$('input-rental').checked) $('input-rental-notes').value = '';
});
document.getElementById('input-rental-notes').addEventListener('input', () => {
  if ($('input-rental-notes').value.trim()) $('input-rental').checked = true;
});
document.getElementById('reset-room').addEventListener('click', () => {
  photoUploadRevision += 1;
  roomRevision += 1;
  if (activeAiController) activeAiController.abort();
  window.DESIGN_DATA = JSON.parse(JSON.stringify(SAMPLE_DESIGN_DATA));
  $('input-photos').value = '';
  $('photo-message').textContent = '';
  $('form-message').textContent = 'Fictional sample details restored.';
  renderDesign();
});
renderDesign();
