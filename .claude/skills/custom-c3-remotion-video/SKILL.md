---
name: custom-c3-remotion-video
description: Create professional sales demo videos for C3 AI applications using Remotion (React-based video creation). Use when the user wants to create a demo video, sales video, or marketing video to showcase their C3 app features visually.
metadata:
  group:
    - custom
---

# C3 AI Sales Video Creation with Remotion

Create professional sales demo videos for C3 AI applications using Remotion (React-based video creation).

## When to Use

- User wants to create a demo/sales video for their C3 app
- User mentions "video", "demo video", "sales video", or "marketing video"
- User wants to showcase their C3 app features visually

## Prerequisites

### Required

- Node.js 18+

### Optional

- Existing C3 React app in `react/` folder (not required - works standalone too)
- `ELEVENLABS_API_KEY` in `.env.local` for voiceovers

## Quick Start

### Option 1: Automated Setup (Recommended)

Use the scaffold script to set up everything automatically:

```bash
# If you have an existing react/ folder:
node .cursor/skills/custom-c3-remotion-video/scripts/scaffold.js --app-name "My App"

# If you don't have react/ (creates standalone video project):
node .cursor/skills/custom-c3-remotion-video/scripts/scaffold.js --app-name "My App" --standalone

# Check if setup is complete:
node .cursor/skills/custom-c3-remotion-video/scripts/scaffold.js --check
```

The scaffold script will:

- Detect if `react/` exists and adapt accordingly
- Copy all reference files (components, scenes, theme)
- Copy assets (C3 logo, background music)
- Install Remotion dependencies
- Add npm scripts to package.json

### Option 2: Manual Setup

#### 1. Install Dependencies

```bash
# If you have react/:
cd react
npm install remotion @remotion/cli @remotion/bundler @remotion/transitions

# If standalone (create video/ folder first):
mkdir video && cd video
npm init -y
npm install react react-dom remotion @remotion/cli @remotion/bundler @remotion/transitions typescript
```

#### 2. Copy Reference Files

```bash
# Create directory structure
mkdir -p src/remotion/{components,scenes/Act1_Intro,scenes/Act2_Features,scenes/Act3_Closing,theme,data}
mkdir -p public/{images,audio}

# Copy from skill references
cp .cursor/skills/custom-c3-remotion-video/references/*.tsx src/remotion/
cp -r .cursor/skills/custom-c3-remotion-video/references/theme/* src/remotion/theme/
cp -r .cursor/skills/custom-c3-remotion-video/references/components/* src/remotion/components/
cp -r .cursor/skills/custom-c3-remotion-video/references/scenes/* src/remotion/scenes/

# Copy assets
cp .cursor/skills/custom-c3-remotion-video/assets/c3-logo.png public/images/
cp .cursor/skills/custom-c3-remotion-video/assets/demo-music.mp3 public/audio/
```

#### 3. Add npm Scripts

Add to `package.json`:

```json
{
  "scripts": {
    "remotion:studio": "remotion studio src/remotion/index.tsx",
    "remotion:render": "remotion render src/remotion/index.tsx AppDemo out/video.mp4"
  }
}
```

### 4. Preview Your Video

```bash
npm run remotion:studio
```

## Project Structure

After setup, you'll have:

```
[react/ or video/]
├── src/remotion/
│   ├── index.tsx              # Entry point
│   ├── Root.tsx               # Composition definition
│   ├── AppDemoVideo.tsx       # Main video orchestrator
│   ├── scenes.json            # Voiceover script (optional)
│   ├── theme/
│   │   ├── lightTheme.ts      # C3 design tokens
│   │   └── utils.ts           # Frame/timing utilities
│   ├── components/
│   │   ├── C3Logo.tsx
│   │   ├── SectionTransition.tsx
│   │   └── AnimatedNumber.tsx
│   └── scenes/
│       ├── Act1_Intro/
│       │   ├── TitleBrand.tsx
│       │   └── ProblemStatement.tsx
│       ├── Act2_Features/
│       │   ├── FeatureShowcase.tsx
│       │   └── MetricsDisplay.tsx
│       └── Act3_Closing/
│           └── ClosingCTA.tsx
└── public/
    ├── images/c3-logo.png
    └── audio/demo-music.mp3
```

## Available Scene Components

| Scene               | Purpose                       | Props                                                          |
| ------------------- | ----------------------------- | -------------------------------------------------------------- |
| `TitleBrand`        | Opening/closing with logo     | `appName`, `durationInFrames`                                  |
| `ProblemStatement`  | Dramatic problem framing      | `headline`, `subtext`, `durationInFrames`                      |
| `FeatureShowcase`   | App screenshot with highlight | `title`, `description`, `screenshotSrc`, `layout`, `highlight` |
| `MetricsDisplay`    | KPIs with animated numbers    | `title`, `metrics[]`, `layout`                                 |
| `ClosingCTA`        | Call-to-action ending         | `headline`, `ctaText`, `contactInfo`                           |
| `SectionTransition` | Transition between sections   | `fromSection`, `toSection`, `durationInFrames`                 |

## Video Structure Best Practices

### Standard Sales Video (~2 minutes)

| Phase        | Duration | Scene Component          |
| ------------ | -------- | ------------------------ |
| **Opening**  | 5s       | `TitleBrand`             |
| **Problem**  | 8s       | `ProblemStatement`       |
| **Features** | 60-90s   | `FeatureShowcase` (×3-5) |
| **Results**  | 8s       | `MetricsDisplay`         |
| **Closing**  | 6s       | `ClosingCTA`             |

### Frame/Time Conversion

Use the utility functions in `theme/utils.ts`:

```typescript
import { secondsToFrames, framesToSeconds, SCENE_DURATIONS, getSceneDurationsInFrames } from './theme/utils';

// Convert seconds to frames (30 fps default)
secondsToFrames(5); // 150 frames
secondsToFrames(2.5, 60); // 150 frames at 60fps

// Use standard durations
const durations = getSceneDurationsInFrames(30);
// { titleBrand: 150, problemStatement: 240, featureShowcase: 300, ... }
```

## Example: Complete Video

```tsx
import React from 'react';
import { AbsoluteFill, Series, Audio, staticFile } from 'remotion';
import { lightTheme } from './theme/lightTheme';
import { getSceneDurationsInFrames } from './theme/utils';

import { TitleBrand } from './scenes/Act1_Intro/TitleBrand';
import { ProblemStatement } from './scenes/Act1_Intro/ProblemStatement';
import { FeatureShowcase } from './scenes/Act2_Features/FeatureShowcase';
import { MetricsDisplay } from './scenes/Act2_Features/MetricsDisplay';
import { ClosingCTA } from './scenes/Act3_Closing/ClosingCTA';

const durations = getSceneDurationsInFrames(30);

export const AppDemoVideo: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: lightTheme.colors.background.secondary }}>
      {/* Background Music */}
      <Audio src={staticFile('audio/demo-music.mp3')} volume={0.35} loop />

      <Series>
        {/* Opening */}
        <Series.Sequence durationInFrames={durations.titleBrand}>
          <TitleBrand appName="Supply Chain Optimizer" />
        </Series.Sequence>

        {/* Problem */}
        <Series.Sequence durationInFrames={durations.problemStatement}>
          <ProblemStatement
            headline="Manual planning can't keep pace with today's complexity"
            subtext="You need AI-powered insights to stay competitive"
          />
        </Series.Sequence>

        {/* Features */}
        <Series.Sequence durationInFrames={durations.featureShowcase}>
          <FeatureShowcase
            title="Real-Time Visibility"
            description="See inventory across your entire network"
            screenshotSrc="images/screenshots/dashboard.png"
            layout="right"
          />
        </Series.Sequence>

        <Series.Sequence durationInFrames={durations.featureShowcase}>
          <FeatureShowcase
            title="Predictive Analytics"
            description="Anticipate demand before it happens"
            screenshotSrc="images/screenshots/analytics.png"
            layout="left"
          />
        </Series.Sequence>

        {/* Results */}
        <Series.Sequence durationInFrames={durations.metricsDisplay}>
          <MetricsDisplay
            title="Proven Results"
            metrics={[
              { label: 'Cost Reduction', value: 23, suffix: '%', color: 'success' },
              { label: 'Faster Decisions', value: 5, suffix: 'x', color: 'accent' },
              { label: 'ROI', value: 340, suffix: '%', color: 'success' },
            ]}
          />
        </Series.Sequence>

        {/* Closing */}
        <Series.Sequence durationInFrames={durations.closingCTA}>
          <ClosingCTA
            headline="Ready to transform your operations?"
            ctaText="Schedule a Demo"
            contactInfo="c3.ai/demo"
          />
        </Series.Sequence>
      </Series>
    </AbsoluteFill>
  );
};
```

## Animation Patterns

### Fade In

```tsx
const opacity = interpolate(frame, [0, 30], [0, 1], { extrapolateRight: 'clamp' });
```

### Slide Up

```tsx
const translateY = spring({ frame, fps, from: 50, to: 0 });
```

### Scale In

```tsx
const scale = spring({ frame, fps, from: 0.8, to: 1, config: { damping: 18 } });
```

### Staggered Reveal

```tsx
items.map((item, index) => {
  const delay = index * 10;
  const itemOpacity = interpolate(frame - delay, [0, 20], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  return <div style={{ opacity: itemOpacity }}>{item}</div>;
});
```

## Reusing Existing Components

If you have an existing React app, wrap your components for animation:

```tsx
import { useCurrentFrame, interpolate } from 'remotion';
import { DataGrid } from '../../components/DataGrid'; // From main app

export const AnimatedDataGrid: React.FC<Props> = (props) => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, 30], [0, 1]);

  return (
    <div style={{ opacity }}>
      <DataGrid {...props} />
    </div>
  );
};
```

**Good for videos:** Dashboards, charts, data grids, maps, KPI cards  
**Avoid in videos:** Interactive forms, modals, navigation, tooltips

## ElevenLabs Voiceovers (Optional)

### 1. Setup

Add to `.env.local`:

```
ELEVENLABS_API_KEY=your_key_here
```

### 2. Create Scene Script

Edit `src/remotion/scenes.json`:

```json
{
  "name": "my-app-demo",
  "voice": "George",
  "character": "narrator",
  "scenes": [
    { "id": "titleBrand", "text": "Introducing our platform.", "duration": 5 },
    { "id": "problem", "text": "Traditional approaches fail.", "duration": 8, "character": "dramatic" }
  ]
}
```

### 3. Generate Audio

```bash
node .cursor/skills/custom-c3-remotion-video/scripts/generate.js \
  --scenes src/remotion/scenes.json \
  --output-dir public/audio/demo/
```

### Character Presets

| Character        | Style                    | Use For      |
| ---------------- | ------------------------ | ------------ |
| `literal`        | Reads exactly as written | Default      |
| `narrator`       | Smooth, engaging         | Walkthroughs |
| `salesperson`    | Energetic                | Marketing    |
| `expert`         | Authoritative            | Technical    |
| `conversational` | Casual, friendly         | Demos        |
| `dramatic`       | Intense                  | Problems     |
| `calm`           | Soothing                 | Closing      |

### Pronunciation Dictionaries

Use dictionaries to ensure correct pronunciation of brand names, acronyms, and technical terms.

A default `c3-terms.pls` dictionary is included with common C3 AI terms. To use it:

```bash
node .cursor/skills/custom-c3-remotion-video/scripts/generate.js \
  --scenes src/remotion/scenes.json \
  --dictionary c3-terms \
  --output-dir public/audio/demo/
```

To create a custom dictionary, add a `.pls` file to `scripts/dictionaries/`:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<lexicon version="1.0" xmlns="http://www.w3.org/2005/01/pronunciation-lexicon"
    alphabet="ipa" xml:lang="en-US">
  <lexeme>
    <grapheme>MyBrand</grapheme>
    <alias>My Brand</alias>
  </lexeme>
</lexicon>
```

## Rendering

### Preview

```bash
npm run remotion:studio
```

### Render Video (Single Output)

```bash
npm run remotion:render
# Creates: out/<app-name>.mp4 (overwrites each time)
```

### Render with Auto-Versioning (Recommended)

Each render auto-increments the version number, keeping all iterations:

```bash
npm run remotion:render:v
# First run:  out/<app-name>-v1.mp4
# Second run: out/<app-name>-v2.mp4
# ...and so on

npm run remotion:render:hq   # High quality (95%) with versioning
```

### Advanced Render Options

```bash
# Custom quality with versioning
node scripts/render-versioned.js --name my-video --quality 90

# Preview first 10 seconds only
npx remotion render src/remotion/index.tsx AppDemo out/preview.mp4 --frames=0-300

# Custom composition and entry point
node scripts/render-versioned.js --name demo --composition AppDemo --entry src/remotion/index.tsx
```

### Versioning Script Options

| Option              | Description          | Default                  |
| ------------------- | -------------------- | ------------------------ |
| `--name, -n`        | Base name for output | `video`                  |
| `--quality, -q`     | Video quality 0-100  | `80`                     |
| `--composition, -c` | Composition ID       | `AppDemo`                |
| `--entry, -e`       | Entry file path      | `src/remotion/index.tsx` |
| `--out-dir, -o`     | Output directory     | `out`                    |

## Additional Resources

### Remotion Patterns

See `references/remotion-rules/` for detailed patterns:

- `animations.md` - Frame-based animation fundamentals
- `timing.md` - Interpolation, easing, springs
- `transitions.md` - Scene transitions with `@remotion/transitions`
- `audio.md` - Audio import, volume control
- `charts.md` - Animated data visualizations

### Pronunciation Dictionaries

See `scripts/dictionaries/` for pronunciation dictionaries:

- `c3-terms.pls` - C3 AI terms (AI, ML, KPI, GenAI, etc.)

Create custom `.pls` files for your brand-specific terms.

## Troubleshooting

### "No react/ folder found"

Use `--standalone` flag or the script will auto-create a `video/` folder.

### Video won't preview

1. Check dependencies: `npm install`
2. Check console for import errors
3. Restart: `npm run remotion:studio`

### Fonts not loading

Use `@remotion/google-fonts`:

```bash
npm install @remotion/google-fonts
```

### Voiceover timing off

1. Run `--validate` on output directory
2. Regenerate specific scenes with `--scene <id>`
3. Check `*-info.json` for actual durations
