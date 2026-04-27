/**
 * C3 AI Logo Component
 * 
 * Displays the official C3 AI logo from static files.
 * Copy this to: react/src/remotion/components/C3Logo.tsx
 * 
 * PREREQUISITES:
 * - Copy c3-logo.png from skill assets to react/public/images/
 */

import React from 'react';
import { Img, staticFile } from 'remotion';

interface C3LogoProps {
	size?: number;
	style?: React.CSSProperties;
}

/**
 * C3 AI Logo component
 * Uses the real C3 logo image from public/images
 */
export const C3Logo: React.FC<C3LogoProps> = ({ size = 120, style = {} }) => {
	return (
		<Img
			src={staticFile('images/c3-logo.png')}
			alt="C3 AI Logo"
			style={{
				width: `${size}px`,
				height: 'auto',
				...style,
			}}
		/>
	);
};
