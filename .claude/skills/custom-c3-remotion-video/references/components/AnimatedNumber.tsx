/**
 * Animated Number Component
 * 
 * Animates a number counting up from 0 to the target value.
 * Great for KPIs, metrics, and statistics.
 * Copy this to: react/src/remotion/components/AnimatedNumber.tsx
 */

import React from 'react';
import { interpolate, useCurrentFrame } from 'remotion';
import { lightTheme, textStyle } from '../theme/lightTheme';

interface AnimatedNumberProps {
	value: number;
	suffix?: string;
	prefix?: string;
	decimals?: number;
	duration?: number; // in frames
	delay?: number; // in frames
	fontSize?: string;
	color?: string;
}

/**
 * Animated number counter
 * Counts from 0 to value over the specified duration
 */
export const AnimatedNumber: React.FC<AnimatedNumberProps> = ({
	value,
	suffix = '',
	prefix = '',
	decimals = 0,
	duration = 60, // 2 seconds at 30fps
	delay = 0,
	fontSize = '48px',
	color = lightTheme.colors.text.primary,
}) => {
	const frame = useCurrentFrame();

	// Calculate current value
	const progress = interpolate(
		frame - delay,
		[0, duration],
		[0, 1],
		{
			extrapolateLeft: 'clamp',
			extrapolateRight: 'clamp',
		}
	);

	// Apply easing for more natural feel
	const easedProgress = 1 - Math.pow(1 - progress, 3);

	const currentValue = value * easedProgress;
	const displayValue = currentValue.toFixed(decimals);

	return (
		<span
			style={{
				...textStyle.heading,
				fontSize,
				color,
				fontVariantNumeric: 'tabular-nums', // Fixed-width numbers
			}}
		>
			{prefix}
			{displayValue}
			{suffix}
		</span>
	);
};
