// ── State ──
let cardCount = 3;
const MIN = 1, MAX = 10;

// ── DOM ──
const setupSection   = document.getElementById('setup-section');
const readingSection = document.getElementById('reading-section');
const questionInput  = document.getElementById('question');
const countDisplay   = document.getElementById('count-display');
const decBtn         = document.getElementById('dec');
const incBtn         = document.getElementById('inc');
const drawBtn        = document.getElementById('draw-btn');
const questionDisplay= document.getElementById('question-display');
const spreadLabel    = document.getElementById('spread-label');
const cardsArea      = document.getElementById('cards-area');
const interpretation = document.getElementById('interpretation');
const interpText     = document.getElementById('interpretation-text');
const resetBtn       = document.getElementById('reset-btn');

// ── Counter ──
decBtn.addEventListener('click', () => {
  if (cardCount > MIN) { cardCount--; countDisplay.textContent = cardCount; }
});
incBtn.addEventListener('click', () => {
  if (cardCount < MAX) { cardCount++; countDisplay.textContent = cardCount; }
});

// ── Draw ──
drawBtn.addEventListener('click', () => {
  const question = questionInput.value.trim();
  if (!question) {
    questionInput.focus();
    questionInput.style.borderColor = '#c9a84c';
    setTimeout(() => { questionInput.style.borderColor = ''; }, 1200);
    return;
  }
  startReading(question, cardCount);
});

resetBtn.addEventListener('click', () => {
  readingSection.classList.add('hidden');
  setupSection.classList.remove('hidden');
  questionInput.value = '';
  cardsArea.innerHTML = '';
  interpretation.classList.add('hidden');
  interpText.innerHTML = '';
});

// ── Reading ──
function startReading(question, count) {
  setupSection.classList.add('hidden');
  readingSection.classList.remove('hidden');

  const drawn = drawCards(count);
  const spread = SPREAD_NAMES[count];

  questionDisplay.textContent = `"${question}"`;
  spreadLabel.textContent = `✦ ${spread.name} ✦`;

  cardsArea.innerHTML = '';
  interpretation.classList.add('hidden');
  interpText.innerHTML = '';

  drawn.forEach((card, i) => {
    const el = buildCardElement(card, i);
    el.style.animationDelay = `${i * 0.12}s`;
    cardsArea.appendChild(el);
  });

  // Add flip hint
  const hint = document.createElement('p');
  hint.className = 'flip-hint';
  hint.style.width = '100%';
  hint.style.marginTop = '0.5rem';
  hint.textContent = 'Click each card to reveal it';
  cardsArea.appendChild(hint);

  // Flip cards one-by-one automatically, then show interpretation
  flipCardsSequentially(drawn, spread.positions, question, 0.4);
}

function drawCards(count) {
  const shuffled = [...TAROT_DECK].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count).map(card => ({
    ...card,
    isReversed: Math.random() < 0.33
  }));
}

function buildCardElement(card, index) {
  const wrapper = document.createElement('div');
  wrapper.className = 'tarot-card' + (card.isReversed ? ' reversed' : '');
  wrapper.dataset.index = index;

  const back = document.createElement('div');
  back.className = 'card-face card-back';
  back.innerHTML = `<div class="card-back-pattern">✦</div>`;

  const front = document.createElement('div');
  front.className = 'card-face card-front';
  front.innerHTML = `
    <span class="card-arcana">${card.arcana}</span>
    <span class="card-symbol">${card.symbol}</span>
    <span class="card-number">${card.number}</span>
    <span class="card-name">${card.name}</span>
    ${card.isReversed ? '<span class="reversed-tag">Reversed</span>' : ''}
  `;

  wrapper.appendChild(back);
  wrapper.appendChild(front);

  wrapper.addEventListener('click', () => {
    if (!wrapper.classList.contains('flipped')) wrapper.classList.add('flipped');
  });

  return wrapper;
}

function flipCardsSequentially(cards, positions, question, delayPerCard) {
  const cardEls = cardsArea.querySelectorAll('.tarot-card');
  let flipped = 0;

  cardEls.forEach((el, i) => {
    setTimeout(() => {
      el.classList.add('flipped');
      flipped++;
      if (flipped === cardEls.length) {
        setTimeout(() => showInterpretation(cards, positions, question), 600);
      }
    }, (i + 1) * delayPerCard * 1000 + 600);
  });
}

// ── Interpretation ──
function showInterpretation(cards, positions, question) {
  interpText.innerHTML = '';

  cards.forEach((card, i) => {
    const pos = positions[i] || `Card ${i + 1}`;
    const meaning = card.isReversed ? card.reversed : card.upright;
    const questionContext = buildContextSentence(card, pos, question, card.isReversed);

    const div = document.createElement('div');
    div.className = 'interp-card';
    div.innerHTML = `
      <div class="interp-card-position">${pos}</div>
      <div class="interp-card-title">${card.symbol} ${card.name}${card.isReversed ? ' (Reversed)' : ''}</div>
      <div class="interp-card-text">${meaning} ${questionContext}</div>
    `;
    interpText.appendChild(div);
  });

  const summaryDiv = document.createElement('div');
  summaryDiv.className = 'interp-summary';
  summaryDiv.innerHTML = `
    <h3>Overall Message</h3>
    <p>${buildSummary(cards, question)}</p>
  `;
  interpText.appendChild(summaryDiv);

  interpretation.classList.remove('hidden');
  interpretation.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function buildContextSentence(card, position, question, reversed) {
  const q = question.toLowerCase();
  const isLove    = /love|relation|partner|romance|heart|dating|marriage|feelings?/.test(q);
  const isWork    = /work|job|career|business|money|finance|success|profession/.test(q);
  const isHealth  = /health|body|illness|heal|wellness|energy|mind|mental/.test(q);
  const isSpirit  = /spirit|soul|purpose|meaning|path|divine|god|grow|enlighten/.test(q);
  const isDecision= /should i|decide|choice|choose|option|path|direction/.test(q);

  const contexts = {
    love:     reversed
      ? `In relation to your question, this reversed card suggests an emotional pattern that may be blocking the love or connection you seek.`
      : `In matters of the heart, this card speaks directly to your question — the energy of ${card.keywords[0]} is at work in your relationship landscape.`,
    work:     reversed
      ? `Regarding your question about work or finances, this reversed card warns against ${card.keywords[2] || 'stagnation'} and urges a change of approach.`
      : `On the matter of career and material concerns, this card brings the energy of ${card.keywords[0]}, pointing toward ${card.keywords[3] || 'new possibilities'}.`,
    health:   reversed
      ? `Concerning your wellbeing, this reversal asks you to examine where you may be neglecting your ${card.theme || 'inner'} health.`
      : `For your wellbeing, this card highlights ${card.keywords[0]} as a key energy to cultivate in body and mind.`,
    spirit:   reversed
      ? `On your spiritual path, this reversal invites you to examine where resistance or avoidance may be keeping you from growth.`
      : `On your spiritual journey, this card calls you to embrace ${card.keywords[0]} as a guiding principle.`,
    decision: reversed
      ? `As you weigh your options, this reversed card cautions against ${card.keywords[1] || 'impulsive action'} and asks you to look more deeply.`
      : `As you face this decision, this card illuminates the energy of ${card.keywords[0]} — a quality worth considering carefully.`
  };

  if (isLove)     return contexts.love;
  if (isWork)     return contexts.work;
  if (isHealth)   return contexts.health;
  if (isSpirit)   return contexts.spirit;
  if (isDecision) return contexts.decision;

  return reversed
    ? `In the context of your question, this reversal invites deeper reflection before moving forward.`
    : `In the context of your question, this card's energy of ${card.keywords[0]} is especially significant.`;
}

function buildSummary(cards, question) {
  const themes = cards.map(c => c.theme || c.keywords[0]).filter(Boolean);
  const reversedCount = cards.filter(c => c.isReversed).length;
  const majorCount = cards.filter(c => c.arcana === 'Major').length;

  const reversedNote = reversedCount > cards.length / 2
    ? 'The predominance of reversed cards in this reading suggests internal blocks or energies in need of attention before outward progress can be made. '
    : reversedCount > 0
    ? 'A few reversed cards in this spread hint at areas of tension or resistance that deserve honest reflection. '
    : '';

  const majorNote = majorCount >= Math.ceil(cards.length / 2)
    ? 'The strong presence of Major Arcana cards indicates this is a pivotal moment — larger forces and life lessons are at play. '
    : '';

  const themeStr = themes.length > 1
    ? `The central threads weaving through this reading are ${themes.slice(0, -1).join(', ')} and ${themes[themes.length - 1]}.`
    : themes.length === 1
    ? `The central theme of this reading is ${themes[0]}.`
    : '';

  return `${majorNote}${reversedNote}${themeStr} As you sit with what these cards have revealed regarding your question, trust that the wisdom you seek is already within you — the cards simply serve as mirrors. Move forward with intention.`;
}
