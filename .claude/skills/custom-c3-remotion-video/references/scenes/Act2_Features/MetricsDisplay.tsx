/**
 * Metrics Display Scene
 * 
 * KPI/metrics scene with animated numbers.
 * Copy this to: react/src/remotion/scenes/Act2_Features/MetricsDisplay.tsx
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
import { AnimatedNumber } from '../../components/AnimatedNumber';

interface Metric {
	label: string;
	value: number;
	suffix?: string;
	prefix?: string;
	decimals?: number;
	/** Color: 'default' | 'success' | 'accent' */
	color?: 'default' | 'success' | 'accent';
}

interface MetricsDisplayProps {
	/** Section title */
	title?: string;
	/** Array of metrics to display */
	metrics: Metric[];
	/** Duration of this scene in frames */
	durationInFrames?: number;
	/** Layout: grid or row */
	layout?: 'grid' | 'row';
}

const getMetricColor = (color?: string) => {
	switch (color) {
		case 'success':
			return lightTheme.colors.success;
		case 'accent':
			return lightTheme.colors.accent;
		default:
			return lightTheme.colors.text.primary;
	}
};

/**
 * Metrics Display scene
 * Shows multiple KPIs with animated counting numbers
 */
export const MetricsDisplay: React.FC<MetricsDisplayProps> = ({
	title,
	metrics,
	durationInFrames = 240,
	layout = 'row',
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
		from: 20,
		to: 0,
		config: { damping: 20 },
	});

	// Fade out at end
	const fadeOutStart = durationInFrames - 30;
	const fadeOut = interpolate(frame, [fadeOutStart, durationInFrames], [1, 0], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
	});

	// Stagger delay for each metric card
	const STAGGER_DELAY = 8;

	return (
		<AbsoluteFill
			style={{
				backgroundColor: lightTheme.colors.background.secondary,
				display: 'flex',
				flexDirection: 'column',
				alignItems: 'center',
				justifyContent: 'center',
				padding: lightTheme.spacing['3xl'],
				gap: lightTheme.spacing['2xl'],
				opacity: fadeOut,
			}}
		>
			{/* Title */}
			{title && (
				<h2
					style={{
						...textStyle.heading,
						fontSize: '48px',
						margin: 0,
						opacity: titleOpacity,
						transform: `translateY(${titleY}px)`,
						textAlign: 'center',
					}}
				>
					{title}
				</h2>
			)}

			{/* Metrics Container */}
			<div
				style={{
					display: 'flex',
					flexDirection: layout === 'grid' ? 'row' : 'row',
					flexWrap: layout === 'grid' ? 'wrap' : 'nowrap',
					gap: lightTheme.spacing.xl,
					justifyContent: 'center',
					maxWidth: '1400px',
				}}
			>
				{metrics.map((metric, index) => {
					const delay = 20 + index * STAGGER_DELAY;

					// Card entrance animation
					const cardOpacity = interpolate(frame, [delay, delay + 20], [0, 1], {
						extrapolateLeft: 'clamp',
						extrapolateRight: 'clamp',
					});

					const cardY = spring({
						frame: Math.max(0, frame - delay),
						fps,
						from: 40,
						to: 0,
						config: { damping: 18 },
					});

					const cardScale = spring({
						frame: Math.max(0, frame - delay),
						fps,
						from: 0.9,
						to: 1,
						config: { damping: 20 },
					});

					return (
						<div
							key={metric.label}
							style={{
								backgroundColor: lightTheme.colors.background.primary,
								borderRadius: lightTheme.borderRadius.lg,
								padding: lightTheme.spacing.xl,
								minWidth: layout === 'grid' ? '280px' : '220px',
								textAlign: 'center',
								boxShadow: lightTheme.shadows.lg,
								opacity: cardOpacity,
								transform: `translateY(${cardY}px) scale(${cardScale})`,
								border: `1px solid ${lightTheme.colors.border.weak}`,
							}}
						>
							{/* Metric Value */}
							<div style={{ marginBottom: lightTheme.spacing.sm }}>
								<AnimatedNumber
									value={metric.value}
									prefix={metric.prefix}
									suffix={metric.suffix}
									decimals={metric.decimals}
									delay={delay + 15}
									duration={60}
									fontSize="56px"
									color={getMetricColor(metric.color)}
								/>
							</div>

							{/* Metric Label */}
							<p
								style={{
									...textStyle.body,
									fontSize: '18px',
									margin: 0,
									color: lightTheme.colors.text.secondary,
									textTransform: 'uppercase',
									letterSpacing: '1px',
								}}
							>
								{metric.label}
							</p>
						</div>
					);
				})}
			</div>
		</AbsoluteFill>
	);
};
