/**
 * Remotion Root Composition
 * 
 * Defines the video composition with dimensions, duration, and fps.
 * Copy this to: react/src/remotion/Root.tsx
 * 
 * CUSTOMIZE:
 * - id: Change to your app name (e.g., "SupplyChainDemo")
 * - component: Import your main video component
 * - durationInFrames: Total video duration (frames = seconds × fps)
 * 
 * IMPORTANT: Adjust durationInFrames to match your actual video content!
 * Formula: durationInFrames = total_seconds × fps
 * Examples:
 *   - 30 seconds = 900 frames (at 30fps)
 *   - 1 minute = 1800 frames
 *   - 2 minutes = 3600 frames
 * 
 * Tip: Use getSceneDurationsInFrames() from theme/utils.ts to calculate
 * the total based on your scene sequence.
 */

import { Composition } from 'remotion';
import { AppDemoVideo } from './AppDemoVideo';

export const RemotionRoot = () => {
	// Adjust this to match your actual video content duration
	// Default is 2 minutes (3600 frames at 30fps)
	const VIDEO_DURATION_FRAMES = 3600;
	
	return (
		<>
			<Composition
				id="AppDemo"
				component={AppDemoVideo}
				durationInFrames={VIDEO_DURATION_FRAMES}
				fps={30}
				width={1920}
				height={1080}
			/>
		</>
	);
};
