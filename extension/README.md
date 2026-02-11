# Betting Odds Extractor - Chrome Extension

A Chrome extension that extracts betting odds and bet names from betting websites and displays them as JSON for easy copying.

## Features

- Extract all betting odds and bet names from any betting website
- Display data in clean, formatted JSON
- One-click copy to clipboard
- Works on any betting site
- Beautiful, modern UI

## Installation Instructions

### Step 1: Create an Icon

1. Open `create-icon.html` in your browser
2. Right-click on the canvas and select "Save image as..."
3. Save it as `icon.png` in the extension folder

### Step 2: Load the Extension in Chrome

1. Open Chrome and go to `chrome://extensions/`
2. Enable "Developer mode" (toggle in the top right corner)
3. Click "Load unpacked"
4. Select the `extension` folder
5. The extension should now appear in your extensions list

### Step 3: Pin the Extension

1. Click the puzzle piece icon in Chrome's toolbar
2. Find "Betting Odds Extractor" in the list
3. Click the pin icon to pin it to your toolbar

## How to Use

1. Navigate to any betting website
2. Click the extension icon in your Chrome toolbar
3. Click "Extract Odds" button
4. The extension will scan the page and extract all betting odds
5. Click "Copy JSON" to copy the data to your clipboard
6. Paste the JSON wherever you need it

## JSON Output Format

The extension outputs JSON in this format:

```json
{
  "extracted_at": "2024-01-01T12:00:00.000Z",
  "url": "https://betting-site.com/match",
  "total_bets": 15,
  "bets": [
    {
      "name": "Match Winner - Team A",
      "odds": 1.68,
      "raw_text": "Team A 1.68"
    },
    {
      "name": "Total Goals Over 2.5",
      "odds": 1.85,
      "raw_text": "Over 2.5 1.85"
    }
  ]
}
```

## Supported Websites

This extension works on most betting websites. It uses smart algorithms to detect:
- Betting odds (numerical values between 1 and 1000)
- Bet names and descriptions
- Market types

## Troubleshooting

**No data extracted?**
- Make sure the page has fully loaded
- Try scrolling down to load more bets
- Some sites may use dynamic loading - wait a few seconds and try again

**Duplicate bets showing?**
- The extension filters duplicates automatically
- If you see duplicates, they likely have slightly different names or odds

**Extension not appearing?**
- Make sure you've enabled Developer mode
- Check that the icon.png file exists in the extension folder
- Try reloading the extension

## Privacy

This extension:
- Only runs when you click the "Extract Odds" button
- Does NOT send any data to external servers
- Does NOT collect or store any personal information
- Only accesses the current page's betting data

## Support

For issues or feature requests, please check the extension files or modify the code as needed.
