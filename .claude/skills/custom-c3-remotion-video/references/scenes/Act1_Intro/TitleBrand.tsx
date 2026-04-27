/**
 * Title Brand Scene
 * 
 * Opening and closing scene with C3 logo and app name.
 * Copy this to: react/src/remotion/scenes/Act1_Intro/TitleBrand.tsx
 */

import React from 'react';
import {
	AbsoluteFill,
	interpolate,
	spring,
	useCurrentFrame,
	useVideoConfig,
} from 'remotion';
import { lightTheme, textStyle } from '../../theme/lightTheme';
import { C3Logo } from '../../components/C3Logo';

interface TitleBrandProps {
	appName?: string;
	durationInFrames?: number;
}

/**
 * Title & Brand scene
 * Displays C3 logo with animated app name
 */
export const TitleBrand: React.FC<TitleBrandProps> = ({
	appName = 'My C3 App',
	durationInFrames = 150,
}) => {
	const frame = useCurrentFrame();
	const { fps } = useVideoConfig();

	// Logo fade in and scale - smoother animation
	const logoOpacity = interpolate(frame, [0, 30], [0, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
	});

	const logoScale = spring({
		frame,
		fps,
		from: 0.8,
		to: 1,
		config: {
			damping: 18,
			mass: 0.8,
			stiffness: 100,
		},
	});

	// Title slide up and fade in - smoother animation
	const titleY = spring({
		frame: Math.max(0, frame - 15),
		fps,
		from: 50,
		to: 0,
		config: {
			damping: 20,
			stiffness: 90,
		},
	});

	const titleOpacity = interpolate(frame, [15, 45], [0, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
	});

	// Fade out at end (last 30 frames of sequence)
	const fadeOutStart = durationInFrames - 30;
	const fadeOut = interpolate(frame, [fadeOutStart, durationInFrames], [1, 0], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
	});

	return (
		<AbsoluteFill
			style={{
				backgroundColor: lightTheme.colors.background.secondary,
				display: 'flex',
				flexDirection: 'column',
				alignItems: 'center',
				justifyContent: 'center',
				gap: lightTheme.spacing.xl,
				opacity: fadeOut,
			}}
		>
			{/* C3 Logo */}
			<div
				style={{
					opacity: logoOpacity,
					transform: `scale(${logoScale})`,
					filter: `drop-shadow(${lightTheme.shadows.xl})`,
				}}
			>
				<C3Logo size={280} />
			</div>

			{/* App Title */}
			<div
				style={{
					opacity: titleOpacity,
					transform: `translateY(${titleY}px)`,
					textAlign: 'center',
				}}
			>
				<h1
					style={{
						...textStyle.heading,
						fontSize: '100px',
						margin: 0,
						marginBottom: lightTheme.spacing.sm,
					}}
				>
					{appName}
				</h1>
			</div>
		</AbsoluteFill>
	);
};
