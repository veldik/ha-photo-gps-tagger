# HA Photo GPS Tagger

Add GPS coordinates to your photos using location history from Home Assistant.

## Quick Start

1. Copy `.env.example` to `.env` and fill in your Home Assistant details.
2. Install dependencies:
  ```
  pnpm install
  ```
3. Run the tool:
  ```
  pnpm start
  ```

## What it does

- Reads location history from Home Assistant
- Adds GPS data to your photos in the `photos/` folder

## Requirements

- Node.js 18+
- Home Assistant with location history