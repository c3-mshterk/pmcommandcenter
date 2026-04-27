/**
 * Remotion Utility Functions
 * 
 * Helper functions for frame/time calculations and common patterns.
 * Copy this to: react/src/remotion/theme/utils.ts
 */

/**
 * Convert seconds to frames
 * @param seconds Duration in seconds
 * @param fps Frames per second (default: 30)
 * @returns Number of frames
 * 
 * @example
 * secondsToFrames(5) // 150 frames
 * secondsToFrames(2.5, 60) // 150 frames at 60fps
 */
export const secondsToFrames = (seconds: number, fps = 30): number => {
	return Math.round(seconds * fps);
};

/**
 * Convert frames to seconds
 * @param frames Number of frames
 * @param fps Frames per second (default: 30)
 * @returns Duration in seconds
 * 
 * @example
 * framesToSeconds(150) // 5 seconds
 * framesToSeconds(150, 60) // 2.5 seconds at 60fps
 */
export const framesToSeconds = (frames: number, fps = 30): number => {
	return frames / fps;
};

/**
 * Convert minutes and seconds to frames
 * @param minutes Minutes
 * @param seconds Seconds
 * @param fps Frames per second (default: 30)
 * @returns Number of frames
 * 
 * @example
 * minutesToFrames(2, 30) // 4500 frames (2:30)
 */
export const minutesToFrames = (minutes: number, seconds = 0, fps = 30): number => {
	return Math.round((minutes * 60 + seconds) * fps);
};

/**
 * Format frame count as timecode (MM:SS:FF)
 * @param frames Number of frames
 * @param fps Frames per second (default: 30)
 * @returns Timecode string
 * 
 * @example
 * formatTimecode(4515, 30) // "02:30:15"
 */
export const formatTimecode = (frames: number, fps = 30): string => {
	const totalSeconds = Math.floor(frames / fps);
	const minutes = Math.floor(totalSeconds / 60);
	const seconds = totalSeconds % 60;
	const remainingFrames = frames % fps;
	
	return [
		minutes.toString().padStart(2, '0'),
		seconds.toString().padStart(2, '0'),
		remainingFrames.toString().padStart(2, '0'),
	].join(':');
};

/**
 * Calculate total duration from scene definitions
 * @param scenes Array of scenes with durationInFrames
 * @returns Total frames
 * 
 * @example
 * const scenes = [
 *   { name: 'intro', durationInFrames: 150 },
 *   { name: 'features', durationInFrames: 600 },
 * ];
 * calculateTotalDuration(scenes) // 750 frames
 */
export const calculateTotalDuration = (
	scenes: Array<{ durationInFrames: number }>
): number => {
	return scenes.reduce((total, scene) => total + scene.durationInFrames, 0);
};

/**
 * Calculate scene timing information
 * Useful for aligning voiceovers with scene sequences
 * @param scenes Array of scenes with id and durationInFrames
 * @param fps Frames per second (default: 30)
 * @returns Array with start/end frames and seconds for each scene
 * 
 * @example
 * const timing = calculateSceneTiming([
 *   { id: 'intro', durationInFrames: 150 },
 *   { id: 'feature1', durationInFrames: 300 },
 * ]);
 * // Returns:
 * // [
 * //   { id: 'intro', startFrame: 0, endFrame: 150, startSec: 0, endSec: 5 },
 * //   { id: 'feature1', startFrame: 150, endFrame: 450, startSec: 5, endSec: 15 },
 * // ]
 */
export const calculateSceneTiming = (
	scenes: Array<{ id: string; durationInFrames: number }>,
	fps = 30
): Array<{
	id: string;
	durationInFrames: number;
	startFrame: number;
	endFrame: number;
	startSeconds: number;
	endSeconds: number;
	durationSeconds: number;
}> => {
	let currentFrame = 0;
	
	return scenes.map((scene) => {
		const startFrame = currentFrame;
		const endFrame = startFrame + scene.durationInFrames;
		currentFrame = endFrame;
		
		return {
			id: scene.id,
			durationInFrames: scene.durationInFrames,
			startFrame,
			endFrame,
			startSeconds: framesToSeconds(startFrame, fps),
			endSeconds: framesToSeconds(endFrame, fps),
			durationSeconds: framesToSeconds(scene.durationInFrames, fps),
		};
	});
};

/**
 * Generate voiceover timing from scenes.json
 * Converts scene durations to frame-based timing for <Sequence> components
 * @param scenesJson Parsed scenes.json content
 * @param fps Frames per second (default: 30)
 * @returns Array of voiceover sequence definitions
 * 
 * @example
 * const voiceovers = generateVoiceoverTiming(scenesJson);
 * // Use in component:
 * // {voiceovers.map(vo => (
 * //   <Sequence key={vo.id} from={vo.from} durationInFrames={vo.durationInFrames}>
 * //     <Audio src={staticFile(vo.audioPath)} />
 * //   </Sequence>
 * // ))}
 */
export const generateVoiceoverTiming = (
	scenesJson: {
		name: string;
		scenes: Array<{ id: string; duration: number }>;
	},
	fps = 30
): Array<{
	id: string;
	from: number;
	durationInFrames: number;
	audioPath: string;
}> => {
	let currentFrame = 0;
	
	return scenesJson.scenes.map((scene) => {
		const durationInFrames = secondsToFrames(scene.duration, fps);
		const from = currentFrame;
		currentFrame += durationInFrames;
		
		return {
			id: scene.id,
			from,
			durationInFrames,
			audioPath: `audio/demo/${scenesJson.name}-${scene.id}.mp3`,
		};
	});
};

/**
 * Easing functions for use with interpolate()
 * These return transform functions that can be used in extrapolation
 */
export const easings = {
	/**
	 * Ease-out cubic - decelerates at end
	 */
	easeOutCubic: (t: number): number => 1 - Math.pow(1 - t, 3),
	
	/**
	 * Ease-in cubic - accelerates from start
	 */
	easeInCubic: (t: number): number => t * t * t,
	
	/**
	 * Ease-in-out cubic - smooth start and end
	 */
	easeInOutCubic: (t: number): number =>
		t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
	
	/**
	 * Ease-out elastic - bouncy end
	 */
	easeOutElastic: (t: number): number => {
		const c4 = (2 * Math.PI) / 3;
		return t === 0
			? 0
			: t === 1
			? 1
			: Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * c4) + 1;
	},
	
	/**
	 * Ease-out back - slight overshoot
	 */
	easeOutBack: (t: number): number => {
		const c1 = 1.70158;
		const c3 = c1 + 1;
		return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
	},
};

/**
 * Standard scene durations (in seconds) for consistent pacing
 */
export const SCENE_DURATIONS = {
	/** Title/brand intro */
	titleBrand: 5,
	/** Problem statement */
	problemStatement: 8,
	/** Feature showcase (per feature) */
	featureShowcase: 10,
	/** Metrics/KPI display */
	metricsDisplay: 8,
	/** Section transition */
	sectionTransition: 3,
	/** Closing CTA */
	closingCTA: 6,
} as const;

/**
 * Convert SCENE_DURATIONS to frames
 * @param fps Frames per second (default: 30)
 */
export const getSceneDurationsInFrames = (fps = 30) => ({
	titleBrand: secondsToFrames(SCENE_DURATIONS.titleBrand, fps),
	problemStatement: secondsToFrames(SCENE_DURATIONS.problemStatement, fps),
	featureShowcase: secondsToFrames(SCENE_DURATIONS.featureShowcase, fps),
	metricsDisplay: secondsToFrames(SCENE_DURATIONS.metricsDisplay, fps),
	sectionTransition: secondsToFrames(SCENE_DURATIONS.sectionTransition, fps),
	closingCTA: secondsToFrames(SCENE_DURATIONS.closingCTA, fps),
});
