/**
 * Problem Statement Scene
 * 
 * Dramatic text reveal for framing the problem your app solves.
 * Copy this to: react/src/remotion/scenes/Act1_Intro/ProblemStatement.tsx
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

interface ProblemStatementProps {
	headline: string;
	subtext?: string;
	durationInFrames?: number;
}

/**
 * Problem Statement scene
 * Displays a dramatic headline with optional subtext
 */
export const ProblemStatement: React.FC<ProblemStatementProps> = ({
	headline,
	subtext,
	durationInFrames = 240,
}) => {
	const frame = useCurrentFrame();
	const { fps } = useVideoConfig();

	// Headline animation - dramatic fade and scale
	const headlineOpacity = interpolate(frame, [0, 40], [0, 1], {
		extrapolateRight: 'clamp',
	});

	const headlineScale = spring({
		frame,
		fps,
		from: 1.1,
		to: 1,
		config: {
			damping: 25,
			stiffness: 80,
		},
	});

	// Subtext animation - delayed entrance
	const subtextOpacity = interpolate(frame, [50, 80], [0, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
	});

	const subtextY = spring({
		frame: Math.max(0, frame - 50),
		fps,
		from: 30,
		to: 0,
		config: {
			damping: 20,
			stiffness: 100,
		},
	});

	// Fade out at end
	const fadeOutStart = durationInFrames - 30;
	const fadeOut = interpolate(frame, [fadeOutStart, durationInFrames], [1, 0], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
	});

	return (
		<AbsoluteFill
			style={{
				backgroundColor: lightTheme.colors.background.primary,
				display: 'flex',
				flexDirection: 'column',
				alignItems: 'center',
				justifyContent: 'center',
				padding: lightTheme.spacing['3xl'],
				opacity: fadeOut,
			}}
		>
			{/* Headline */}
			<h1
				style={{
					...textStyle.heading,
					fontSize: '72px',
					textAlign: 'center',
					maxWidth: '1400px',
					lineHeight: 1.2,
					opacity: headlineOpacity,
					transform: `scale(${headlineScale})`,
					marginBottom: subtext ? lightTheme.spacing.xl : 0,
				}}
			>
				{headline}
			</h1>

			{/* Subtext */}
			{subtext && (
				<p
					style={{
						...textStyle.body,
						fontSize: '32px',
						textAlign: 'center',
						maxWidth: '1000px',
						opacity: subtextOpacity,
						transform: `translateY(${subtextY}px)`,
						color: lightTheme.colors.text.secondary,
					}}
				>
					{subtext}
				</p>
			)}
		</AbsoluteFill>
	);
};
