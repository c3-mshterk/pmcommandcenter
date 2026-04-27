# Remotion Video References for C3 AI Apps

These reference files provide starter code and detailed Remotion patterns for creating sales demo videos for C3 AI applications.

## Quick Setup (Automated)

Use the scaffold script to set up everything automatically:

```bash
# With existing react/ folder
node .cursor/skills/custom-c3-remotion-video/scripts/scaffold.js --app-name "My App"

# Without react/ (standalone video project)
node .cursor/skills/custom-c3-remotion-video/scripts/scaffold.js --app-name "My App" --standalone

# Check setup status
node .cursor/skills/custom-c3-remotion-video/scripts/scaffold.js --check
```

## Manual Setup

### 1. Install Dependencies

```bash
cd react  # or your target directory
npm install remotion @remotion/cli @remotion/bundler @remotion/transitions
```

### 2. Copy Starter Files

```bash
# Create the remotion directory structure
mkdir -p src/remotion/{components,scenes/Act1_Intro,scenes/Act2_Features,scenes/Act3_Closing,theme,data}

# Copy starter files
cp .cursor/skills/custom-c3-remotion-video/references/index.tsx src/remotion/
cp .cursor/skills/custom-c3-remotion-video/references/Root.tsx src/remotion/
cp .cursor/skills/custom-c3-remotion-video/references/AppDemoVideo.tsx src/remotion/
cp -r .cursor/skills/custom-c3-remotion-video/references/theme/* src/remotion/theme/
cp -r .cursor/skills/custom-c3-remotion-video/references/components/* src/remotion/components/
cp -r .cursor/skills/custom-c3-remotion-video/references/scenes/* src/remotion/scenes/
```

### 3. Copy Assets

```bash
mkdir -p public/images public/audio
cp .cursor/skills/custom-c3-remotion-video/assets/c3-logo.png public/images/
cp .cursor/skills/custom-c3-remotion-video/assets/demo-music.mp3 public/audio/
```

### 4. Add npm Scripts

Add to `package.json`:

```json
{
  "scripts": {
    "remotion:studio": "remotion studio src/remotion/index.tsx",
    "remotion:render": "remotion render src/remotion/index.tsx AppDemo out/video.mp4"
  }
}
```

### 5. Preview

```bash
npm run remotion:studio
```

## Reference Files

### Core Files

| File | Description |
|------|-------------|
| `index.tsx` | Remotion entry point |
| `Root.tsx` | Video composition definition |
| `AppDemoVideo.tsx` | Main video orchestrator template |
| `scenes.json` | Voiceover script template |

### Theme

| File | Description |
|------|-------------|
| `theme/lightTheme.ts` | C3 design tokens (colors, typography, spacing) |
| `theme/utils.ts` | Frame/time conversion utilities |

### Components

| File | Description |
|------|-------------|
| `components/C3Logo.tsx` | C3 logo component |
| `components/TitleCard.tsx` | Animated title card |
| `components/AnimatedNumber.tsx` | Counting number animation |
| `components/SectionTransition.tsx` | Section transition effect |

### Scenes

| File | Description |
|------|-------------|
| `scenes/Act1_Intro/TitleBrand.tsx` | Opening/closing with logo |
| `scenes/Act1_Intro/ProblemStatement.tsx` | Dramatic problem framing |
| `scenes/Act2_Features/FeatureShowcase.tsx` | App screenshot showcase |
| `scenes/Act2_Features/MetricsDisplay.tsx` | KPI/metrics display |
| `scenes/Act3_Closing/ClosingCTA.tsx` | Call-to-action ending |

### Remotion Rules (Detailed Patterns)

| File | Description |
|------|-------------|
| `remotion-rules/animations.md` | Fundamental animation skills |
| `remotion-rules/timing.md` | Interpolation curves, easing, springs |
| `remotion-rules/sequencing.md` | Delay, trim, limit duration |
| `remotion-rules/transitions.md` | Scene transition patterns |
| `remotion-rules/audio.md` | Audio import, trimming, volume |
| `remotion-rules/videos.md` | Video embedding, speed, looping |
| `remotion-rules/text-animations.md` | Typography animations |
| `remotion-rules/charts.md` | Data visualization patterns |
| `remotion-rules/compositions.md` | Defining compositions |
| `remotion-rules/assets.md` | Importing images, videos, fonts |
| `remotion-rules/fonts.md` | Loading Google Fonts and local fonts |
| `remotion-rules/images.md` | Embedding images |

## Customization

### 1. Update App Name

Edit `AppDemoVideo.tsx` and scene components:

```tsx
<TitleBrand appName="Your App Name" />
```

### 2. Add Your Scenes

Create new scene components in `scenes/` and import them in `AppDemoVideo.tsx`.

### 3. Adjust Timing

Use the utilities in `theme/utils.ts`:

```typescript
import { secondsToFrames, getSceneDurationsInFrames } from './theme/utils';

const durations = getSceneDurationsInFrames(30); // Get all standard durations
const customDuration = secondsToFrames(7.5);     // Convert custom duration
```

### 4. Add Voiceovers (Optional)

1. Edit `scenes.json` with your script
2. Get an ElevenLabs API key and add to `.env.local`
3. Generate audio:

```bash
node .cursor/skills/custom-c3-remotion-video/scripts/generate.js \
  --scenes src/remotion/scenes.json \
  --output-dir public/audio/demo/
```

## Tips

1. **Start Simple**: Begin with title + closing, then add features
2. **Preview Often**: Use Remotion Studio to check timing
3. **Consistent Timing**: Use 5-10 second scenes for comfortable pacing
4. **Audio First**: If using voiceovers, generate them first, then match visuals
5. **Reuse Components**: Leverage existing React components when possible
6. **Use Utilities**: Import from `theme/utils.ts` for frame calculations
