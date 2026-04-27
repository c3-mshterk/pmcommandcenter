/**
 * Section Transition Component
 * 
 * Animated transition between video sections.
 * Copy this to: react/src/remotion/components/SectionTransition.tsx
 */

import React from 'react';
import {
	AbsoluteFill,
	interpolate,
	useCurrentFrame,
} from 'remotion';
import { lightTheme, textStyle } from '../theme/lightTheme';

interface SectionTransitionProps {
	fromSection: string;
	toSection: string;
	durationInFrames: number;
}

/**
 * Animated section transition
 * Shows "toSection" text with fade and scale animation
 */
export const SectionTransition: React.FC<SectionTransitionProps> = ({
	fromSection,
	toSection,
	durationInFrames,
}) => {
	const frame = useCurrentFrame();

	// Fade in
	const opacity = interpolate(frame, [0, 20], [0, 1], {
		extrapolateRight: 'clamp',
	});

	// Scale animation
	const scale = interpolate(frame, [0, 30], [0.95, 1], {
		extrapolateRight: 'clamp',
	});

	// Fade out at end
	const fadeOut = interpolate(
		frame,
		[durationInFrames - 20, durationInFrames],
		[1, 0],
		{ extrapolateLeft: 'clamp' }
	);

	return (
		<AbsoluteFill
			style={{
				backgroundColor: lightTheme.colors.background.primary,
				display: 'flex',
				alignItems: 'center',
				justifyContent: 'center',
				opacity: opacity * fadeOut,
			}}
		>
			<h1
				style={{
					...textStyle.heading,
					fontSize: '80px',
					letterSpacing: '8px',
					transform: `scale(${scale})`,
					color: lightTheme.colors.text.primary,
				}}
			>
				{toSection}
			</h1>
		</AbsoluteFill>
	);
};
