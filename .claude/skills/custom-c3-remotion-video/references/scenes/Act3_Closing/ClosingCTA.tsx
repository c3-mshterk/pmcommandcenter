/**
 * Closing CTA Scene
 * 
 * Call-to-action closing scene with C3 branding.
 * Copy this to: react/src/remotion/scenes/Act3_Closing/ClosingCTA.tsx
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

interface ClosingCTAProps {
	/** Main headline */
	headline?: string;
	/** Call-to-action text */
	ctaText?: string;
	/** Optional contact info (email, website, etc.) */
	contactInfo?: string;
	/** Duration of this scene in frames */
	durationInFrames?: number;
}

/**
 * Closing CTA scene
 * Displays a call-to-action with C3 branding
 */
export const ClosingCTA: React.FC<ClosingCTAProps> = ({
	headline,
	ctaText,
	contactInfo,
	durationInFrames = 180,
}) => {
	const frame = useCurrentFrame();
	const { fps } = useVideoConfig();

	// Logo animation
	const logoOpacity = interpolate(frame, [0, 30], [0, 1], {
		extrapolateRight: 'clamp',
	});

	const logoScale = spring({
		frame,
		fps,
		from: 0.8,
		to: 1,
		config: { damping: 20 },
	});

	// Headline animation (delayed)
	const headlineOpacity = interpolate(frame, [20, 50], [0, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
	});

	const headlineY = spring({
		frame: Math.max(0, frame - 20),
		fps,
		from: 30,
		to: 0,
		config: { damping: 18 },
	});

	// CTA animation (more delayed)
	const ctaOpacity = interpolate(frame, [45, 75], [0, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
	});

	const ctaScale = spring({
		frame: Math.max(0, frame - 45),
		fps,
		from: 0.9,
		to: 1,
		config: { damping: 15, stiffness: 120 },
	});

	// Contact info animation
	const contactOpacity = interpolate(frame, [70, 95], [0, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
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
				backgroundColor: lightTheme.colors.background.secondary,
				display: 'flex',
				flexDirection: 'column',
				alignItems: 'center',
				justifyContent: 'center',
				gap: lightTheme.spacing.xl,
				padding: lightTheme.spacing['3xl'],
				opacity: fadeOut,
			}}
		>
			{/* C3 Logo */}
			<div
				style={{
					opacity: logoOpacity,
					transform: `scale(${logoScale})`,
				}}
			>
				<C3Logo size={280} />
			</div>

			{/* Headline (optional) */}
			{headline && (
				<h1
					style={{
						...textStyle.heading,
						fontSize: '64px',
						margin: 0,
						textAlign: 'center',
						opacity: headlineOpacity,
						transform: `translateY(${headlineY}px)`,
					}}
				>
					{headline}
				</h1>
			)}

			{/* CTA Button-style text (optional) */}
			{ctaText && (
				<div
					style={{
						backgroundColor: lightTheme.colors.accent,
						color: '#FFFFFF',
						padding: `${lightTheme.spacing.md} ${lightTheme.spacing['2xl']}`,
						borderRadius: lightTheme.borderRadius.lg,
						opacity: ctaOpacity,
						transform: `scale(${ctaScale})`,
						boxShadow: lightTheme.shadows.lg,
					}}
				>
					<span
						style={{
							...textStyle.heading,
							fontSize: '32px',
							color: '#FFFFFF',
						}}
					>
						{ctaText}
					</span>
				</div>
			)}

			{/* Contact Info */}
			{contactInfo && (
				<p
					style={{
						...textStyle.body,
						fontSize: '24px',
						margin: 0,
						opacity: contactOpacity,
						color: lightTheme.colors.text.secondary,
					}}
				>
					{contactInfo}
				</p>
			)}
		</AbsoluteFill>
	);
};
