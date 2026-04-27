/**
 * Feature Showcase Scene
 * 
 * Template for showing app screenshots/features with animated highlights.
 * Copy this to: react/src/remotion/scenes/Act2_Features/FeatureShowcase.tsx
 */

import React from 'react';
import {
	AbsoluteFill,
	Img,
	interpolate,
	spring,
	staticFile,
	useCurrentFrame,
	useVideoConfig,
} from 'remotion';
import { lightTheme, textStyle } from '../../theme/lightTheme';

interface FeatureShowcaseProps {
	/** Feature title displayed above the screenshot */
	title: string;
	/** Optional description text */
	description?: string;
	/** Path to screenshot image (relative to public/) */
	screenshotSrc: string;
	/** Layout: image on left or right */
	layout?: 'left' | 'right' | 'center';
	/** Duration of this scene in frames */
	durationInFrames?: number;
	/** Optional highlight box coordinates (percentage-based) */
	highlight?: {
		x: number; // 0-100
		y: number; // 0-100
		width: number; // 0-100
		height: number; // 0-100
	};
}

/**
 * Feature Showcase scene
 * Displays a feature with screenshot and optional highlight animation
 */
export const FeatureShowcase: React.FC<FeatureShowcaseProps> = ({
	title,
	description,
	screenshotSrc,
	layout = 'right',
	durationInFrames = 300,
	highlight,
}) => {
	const frame = useCurrentFrame();
	const { fps } = useVideoConfig();

	// Title animation
	const titleOpacity = interpolate(frame, [0, 25], [0, 1], {
		extrapolateRight: 'clamp',
	});

	const titleY = spring({
		frame,
		fps,
		from: 30,
		to: 0,
		config: { damping: 20 },
	});

	// Description animation (delayed)
	const descOpacity = interpolate(frame, [20, 45], [0, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
	});

	// Screenshot animation
	const screenshotOpacity = interpolate(frame, [15, 45], [0, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
	});

	const screenshotScale = spring({
		frame: Math.max(0, frame - 15),
		fps,
		from: 0.95,
		to: 1,
		config: { damping: 25 },
	});

	// Highlight pulse animation (starts after screenshot appears)
	const highlightOpacity = interpolate(frame, [60, 80], [0, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
	});

	const highlightPulse = interpolate(
		frame % 60,
		[0, 30, 60],
		[1, 1.05, 1],
		{ extrapolateRight: 'clamp' }
	);

	// Fade out at end
	const fadeOutStart = durationInFrames - 30;
	const fadeOut = interpolate(frame, [fadeOutStart, durationInFrames], [1, 0], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
	});

	const isCenter = layout === 'center';
	const isLeft = layout === 'left';

	return (
		<AbsoluteFill
			style={{
				backgroundColor: lightTheme.colors.background.secondary,
				display: 'flex',
				flexDirection: isCenter ? 'column' : 'row',
				alignItems: 'center',
				justifyContent: 'center',
				padding: lightTheme.spacing['2xl'],
				gap: lightTheme.spacing['2xl'],
				opacity: fadeOut,
			}}
		>
			{/* Text Content */}
			<div
				style={{
					flex: isCenter ? undefined : '0 0 400px',
					display: 'flex',
					flexDirection: 'column',
					gap: lightTheme.spacing.md,
					order: isLeft ? 2 : 1,
					textAlign: isCenter ? 'center' : 'left',
					maxWidth: isCenter ? '800px' : undefined,
				}}
			>
				<h2
					style={{
						...textStyle.heading,
						fontSize: '56px',
						margin: 0,
						opacity: titleOpacity,
						transform: `translateY(${titleY}px)`,
					}}
				>
					{title}
				</h2>
				{description && (
					<p
						style={{
							...textStyle.body,
							fontSize: '24px',
							margin: 0,
							opacity: descOpacity,
							color: lightTheme.colors.text.secondary,
						}}
					>
						{description}
					</p>
				)}
			</div>

			{/* Screenshot Container */}
			<div
				style={{
					position: 'relative',
					flex: isCenter ? undefined : 1,
					maxWidth: isCenter ? '1200px' : undefined,
					width: isCenter ? '100%' : undefined,
					opacity: screenshotOpacity,
					transform: `scale(${screenshotScale})`,
					order: isLeft ? 1 : 2,
				}}
			>
				{/* Screenshot */}
				<Img
					src={staticFile(screenshotSrc)}
					style={{
						width: '100%',
						height: 'auto',
						borderRadius: lightTheme.borderRadius.lg,
						boxShadow: lightTheme.shadows.xl,
					}}
				/>

				{/* Highlight Box */}
				{highlight && (
					<div
						style={{
							position: 'absolute',
							left: `${highlight.x}%`,
							top: `${highlight.y}%`,
							width: `${highlight.width}%`,
							height: `${highlight.height}%`,
							border: `3px solid ${lightTheme.colors.accent}`,
							borderRadius: lightTheme.borderRadius.md,
							opacity: highlightOpacity,
							transform: `scale(${highlightPulse})`,
							boxShadow: `0 0 20px ${lightTheme.colors.accent}40`,
							pointerEvents: 'none',
						}}
					/>
				)}
			</div>
		</AbsoluteFill>
	);
};
