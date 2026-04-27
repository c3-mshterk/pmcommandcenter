/**
 * Main Video Orchestrator Template
 * 
 * This component assembles all scenes into a complete video.
 * Copy this to: react/src/remotion/AppDemoVideo.tsx
 * 
 * CUSTOMIZE:
 * - Import your scene components
 * - Adjust scene durations (in frames: seconds × 30)
 * - Add/remove voiceover sequences if using ElevenLabs
 * - Modify background music volume
 */

import React from 'react';
import { AbsoluteFill, Series, Sequence, Audio, staticFile } from 'remotion';
import { lightTheme } from './theme/lightTheme';

// Import scenes - customize these imports
import { TitleBrand } from './scenes/Act1_Intro/TitleBrand';
import { SectionTransition } from './components/SectionTransition';

// If using voiceovers, define the base path
// const VOICEOVER_BASE = 'audio/my-app-demo/my-app-demo';

/**
 * Main Demo Video Component
 * 
 * Structure:
 * - Opening: Brand + app title (5s)
 * - Features: 3-5 key features (90s total)
 * - Closing: CTA + brand (5s)
 */
export const AppDemoVideo: React.FC = () => {
	return (
		<AbsoluteFill
			style={{
				backgroundColor: lightTheme.colors.background.secondary,
			}}
		>
			{/* Background Music - adjust volume (0.35 = 35%) */}
			<Audio
				src={staticFile('audio/demo-music.mp3')}
				volume={(f) => {
					// Fade in first 2 seconds (0-60 frames)
					if (f < 60) return (f / 60) * 0.35;
					// Fade out last 2 seconds (adjust based on total duration)
					if (f > 3540) return ((3600 - f) / 60) * 0.35;
					// Steady background volume
					return 0.35;
				}}
				loop
				loopVolumeCurveBehavior="extend"
			/>

			{/* 
			 * Voiceover Sequences (if using ElevenLabs)
			 * Uncomment and adjust frame numbers to match your scenes
			 */}
			{/* 
			<Sequence from={0} durationInFrames={150}>
				<Audio src={staticFile(`${VOICEOVER_BASE}-titleBrand.mp3`)} />
			</Sequence>
			<Sequence from={150} durationInFrames={600}>
				<Audio src={staticFile(`${VOICEOVER_BASE}-featureOne.mp3`)} />
			</Sequence>
			*/}

			{/* Scene Sequence - adjust durations as needed */}
			<Series>
				{/* ============================================ */}
				{/* OPENING: Brand Introduction                  */}
				{/* ============================================ */}
				
				<Series.Sequence durationInFrames={150}>
					{/* Scene: Title & Brand (5 seconds) */}
					<TitleBrand appName="My C3 App" />
				</Series.Sequence>

				{/* ============================================ */}
				{/* FEATURES: Key Capabilities                   */}
				{/* ============================================ */}

				{/* Add your feature scenes here */}
				{/* Example:
				<Series.Sequence durationInFrames={600}>
					<FeatureOne />
				</Series.Sequence>
				*/}

				{/* Section transition example */}
				<Series.Sequence durationInFrames={90}>
					<SectionTransition 
						fromSection="INTRODUCTION" 
						toSection="FEATURES" 
						durationInFrames={90} 
					/>
				</Series.Sequence>

				{/* ============================================ */}
				{/* CLOSING: Call to Action                      */}
				{/* ============================================ */}

				<Series.Sequence durationInFrames={150}>
					{/* Reuse TitleBrand for closing */}
					<TitleBrand appName="My C3 App" durationInFrames={150} />
				</Series.Sequence>
			</Series>
		</AbsoluteFill>
	);
};
