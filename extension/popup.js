let extractedData = null;

function formatBettingData(data) {
  if (!data || !data.markets || data.markets.length === 0) {
    return 'No betting data found';
  }

  let output = '';

  data.markets.forEach((market, index) => {
    output += `${market.name}\n`;
    output += '─'.repeat(50) + '\n';

    market.bets.forEach(bet => {
      output += `  ${bet.name.padEnd(40)} ${bet.odds.toFixed(2)}\n`;
    });

    if (index < data.markets.length - 1) {
      output += '\n';
    }
  });

  return output;
}

document.addEventListener('DOMContentLoaded', () => {
  const extractBtn = document.getElementById('extractBtn');
  const copyBtn = document.getElementById('copyBtn');
  const output = document.getElementById('output');
  const status = document.getElementById('status');

  extractBtn.addEventListener('click', extractOdds);
  copyBtn.addEventListener('click', copyToClipboard);
});

async function extractOdds() {
  const extractBtn = document.getElementById('extractBtn');
  const copyBtn = document.getElementById('copyBtn');
  const output = document.getElementById('output');
  const status = document.getElementById('status');

  extractBtn.disabled = true;
  extractBtn.textContent = 'Extracting...';

  showStatus('Scrolling through page to load all content...', 'info');

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: scrollToLoadAll,
    });

    await new Promise(resolve => setTimeout(resolve, 1000));

    showStatus('Extracting betting data...', 'info');

    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: extractBettingData,
    });

    if (results && results[0] && results[0].result) {
      extractedData = results[0].result;

      if (extractedData.total_bets && extractedData.total_bets > 0) {
        output.textContent = formatBettingData(extractedData);
        copyBtn.disabled = false;
        showStatus(`Successfully extracted ${extractedData.total_bets} bets from ${extractedData.total_markets} markets!`, 'success');
      } else {
        output.textContent = 'No betting data found on this page';
        showStatus('No betting data found on this page', 'error');
      }
    } else {
      showStatus('Failed to extract data from page', 'error');
      output.textContent = '';
    }
  } catch (error) {
    showStatus('Error: ' + error.message, 'error');
    output.textContent = '';
    console.error('Extraction error:', error);
  } finally {
    extractBtn.disabled = false;
    extractBtn.textContent = 'Extract Odds';
  }
}

function scrollToLoadAll() {
  return new Promise((resolve) => {
    let totalHeight = 0;
    const distance = 500;
    const scrollDelay = 200;

    const timer = setInterval(() => {
      const scrollHeight = document.body.scrollHeight;
      window.scrollBy(0, distance);
      totalHeight += distance;

      if (totalHeight >= scrollHeight) {
        clearInterval(timer);
        window.scrollTo(0, 0);
        setTimeout(resolve, 500);
      }
    }, scrollDelay);
  });
}

function extractBettingData() {
  const markets = [];
  const allBets = [];

  function extractText(element) {
    return element ? element.textContent.trim() : '';
  }

  function isValidOdds(odds) {
    return !isNaN(odds) && odds >= 1.01 && odds <= 50;
  }

  function extractOdds(text) {
    const matches = text.match(/\d+\.\d{2}/g);
    if (!matches) return null;

    for (let i = matches.length - 1; i >= 0; i--) {
      const odds = parseFloat(matches[i]);
      if (isValidOdds(odds)) {
        return odds;
      }
    }
    return null;
  }

  function isVisibleElement(element) {
    if (!element.offsetParent && element.offsetWidth === 0 && element.offsetHeight === 0) {
      return false;
    }
    const style = window.getComputedStyle(element);
    return style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0';
  }

  function isInMainContent(element) {
    const rect = element.getBoundingClientRect();
    const viewportCenter = window.innerWidth / 2;
    return rect.left > 150 && rect.left < viewportCenter + 400;
  }

  function isLikelyNavigationOrSidebar(element) {
    if (!isInMainContent(element)) return true;

    const sidebar = element.closest('aside, nav, [role="navigation"]');
    if (sidebar) return true;

    const text = extractText(element);
    if (text.length === 0) return true;

    if (text.match(/^(Popular|All Sports|Soccer|Basketball|Tennis|Live|Betting|Sports|Casino|ALL SPORTS|NUMBER OF GAMES)$/i)) {
      return true;
    }

    const justNumber = /^\d{1,3}$/.test(text) && !text.includes('.');
    if (justNumber) return true;

    return false;
  }

  function findMarketName(element) {
    let current = element;
    let attempts = 0;

    while (current && attempts < 12) {
      const parent = current.parentElement;
      if (!parent) break;

      const headerElements = parent.querySelectorAll('h2, h3, h4, h5, [class*="title"], [class*="heading"], [class*="market"]');
      for (let header of headerElements) {
        const headerText = extractText(header);
        if (headerText.length > 3 &&
            headerText.length < 120 &&
            !extractOdds(headerText) &&
            headerText.match(/[a-zA-Z]/)) {
          return headerText;
        }
      }

      current = parent;
      attempts++;
    }

    return '';
  }

  function extractBetNameFromContext(element) {
    const parent = element.parentElement;
    if (!parent) return '';

    const siblings = Array.from(parent.children);
    const elementIndex = siblings.indexOf(element);

    for (let i = Math.max(0, elementIndex - 3); i <= Math.min(siblings.length - 1, elementIndex + 3); i++) {
      if (i === elementIndex) continue;

      const sibling = siblings[i];
      const sibText = extractText(sibling);

      if (sibText &&
          sibText.length > 0 &&
          sibText.length < 50 &&
          !extractOdds(sibText) &&
          !isLikelyNavigationOrSidebar(sibling) &&
          sibText.match(/[a-zA-Z]/)) {
        return sibText;
      }
    }

    return '';
  }

  const clickableElements = document.querySelectorAll('button, [role="button"], a[class*="odd"], div[class*="odd"], span[class*="odd"]');

  clickableElements.forEach(element => {
    try {
      if (!isVisibleElement(element)) return;
      if (isLikelyNavigationOrSidebar(element)) return;

      const elementText = extractText(element);
      if (!elementText || elementText.length > 150) return;

      const odds = extractOdds(elementText);

      if (odds && isValidOdds(odds)) {
        let betName = elementText;

        const betNameMatch = betName.match(/^(Over|Under|Yes|No|Home|Draw|Away|Win|Loss|Tie)\s+[\d.]+/i);

        if (betNameMatch) {
          betName = betNameMatch[0];
        } else {
          const oddsRegex = new RegExp('\\s*' + odds.toFixed(2).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*$');
          betName = betName.replace(oddsRegex, '').trim();

          if (!betName || !betName.match(/[a-zA-Z]/)) {
            betName = extractBetNameFromContext(element);
          }
        }

        if (betName && betName.length > 0 && betName.length < 80 && betName.match(/[a-zA-Z]/)) {
          const isDuplicate = allBets.some(bet =>
            Math.abs(bet.odds - odds) < 0.01 &&
            bet.name.toLowerCase().replace(/\s/g, '') === betName.toLowerCase().replace(/\s/g, '')
          );

          if (!isDuplicate) {
            let marketName = findMarketName(element);

            if (!marketName || marketName.length < 3) {
              marketName = 'Betting Market';
            }

            allBets.push({
              market: marketName,
              name: betName,
              odds: odds,
              raw_text: `${betName} ${odds}`
            });
          }
        }
      }
    } catch (e) {
      console.error('Error processing element:', e);
    }
  });

  const marketGroups = {};
  allBets.forEach(bet => {
    if (!marketGroups[bet.market]) {
      marketGroups[bet.market] = [];
    }
    marketGroups[bet.market].push(bet);
  });

  Object.keys(marketGroups).forEach(marketName => {
    markets.push({
      name: marketName,
      bets: marketGroups[marketName]
    });
  });

  return {
    extracted_at: new Date().toISOString(),
    url: window.location.href,
    total_markets: markets.length,
    total_bets: allBets.length,
    markets: markets
  };
}

function copyToClipboard() {
  const copyBtn = document.getElementById('copyBtn');
  const status = document.getElementById('status');

  if (!extractedData) {
    showStatus('No data to copy', 'error');
    return;
  }

  const formattedText = formatBettingData(extractedData);

  navigator.clipboard.writeText(formattedText).then(() => {
    const originalText = copyBtn.textContent;
    copyBtn.textContent = 'Copied!';
    showStatus('Betting data copied to clipboard!', 'success');

    setTimeout(() => {
      copyBtn.textContent = originalText;
    }, 2000);
  }).catch(err => {
    showStatus('Failed to copy: ' + err.message, 'error');
  });
}

function showStatus(message, type) {
  const status = document.getElementById('status');
  status.textContent = message;
  status.className = `status ${type}`;
}
