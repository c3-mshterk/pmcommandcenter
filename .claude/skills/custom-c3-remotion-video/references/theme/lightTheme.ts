/**
 * C3 Light Theme Tokens for Remotion
 * 
 * Consistent design tokens matching the C3 Design System.
 * Copy this to: react/src/remotion/theme/lightTheme.ts
 */

export const lightTheme = {
	// Background colors
	colors: {
		// Primary backgrounds
		background: {
			primary: '#FFFFFF',
			secondary: '#F7F8FA',
			tertiary: '#EBEDF0',
		},

		// Text colors
		text: {
			primary: '#111112',
			secondary: '#5A5F6B',
			tertiary: '#8C919C',
		},

		// Semantic colors
		accent: '#2266F0',
		accentLight: '#4F8DFF',
		accentWeak: '#E5EFFE',

		success: '#008066',
		successLight: '#00A884',
		successWeak: '#D9F2ED',

		warning: '#A65E00',
		warningLight: '#CC7700',
		warningWeak: '#FFF4E5',

		danger: '#DB1C3C',
		dangerLight: '#F03254',
		dangerWeak: '#FFE5EB',

		// Border colors
		border: {
			weak: 'rgba(17, 17, 18, 0.12)',
			medium: 'rgba(17, 17, 18, 0.20)',
			strong: 'rgba(17, 17, 18, 0.32)',
		},

		// Gray scale
		gray: {
			'05': '#F7F8FA',
			'10': '#EBEDF0',
			'20': '#D7DBE0',
			'30': '#C4C9D1',
			'40': '#B0B7C1',
			'50': '#9CA5B2',
			'60': '#8C919C',
			'70': '#5A5F6B',
			'80': '#3D4148',
			'90': '#272A2E',
			'100': '#111112',
		},
	},

	// Typography
	typography: {
		fontFamily: 'Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
		fontFamilyMono: '"Roboto Mono", monospace',
		fontSize: {
			xs: '12px',
			sm: '14px',
			base: '16px',
			lg: '18px',
			xl: '20px',
			'2xl': '24px',
			'3xl': '30px',
			'4xl': '36px',
			'5xl': '48px',
			'6xl': '60px',
		},
		fontWeight: {
			regular: 400,
			medium: 500,
			semibold: 600,
			bold: 700,
		},
	},

	// Spacing
	spacing: {
		xs: '4px',
		sm: '8px',
		md: '16px',
		lg: '24px',
		xl: '32px',
		'2xl': '48px',
		'3xl': '64px',
	},

	// Border radius
	borderRadius: {
		sm: '4px',
		md: '8px',
		lg: '12px',
		xl: '16px',
		full: '9999px',
	},

	// Shadows
	shadows: {
		sm: '0 1px 2px 0 rgba(17, 17, 18, 0.05)',
		md: '0 4px 6px -1px rgba(17, 17, 18, 0.08), 0 2px 4px -1px rgba(17, 17, 18, 0.04)',
		lg: '0 10px 15px -3px rgba(17, 17, 18, 0.08), 0 4px 6px -2px rgba(17, 17, 18, 0.04)',
		xl: '0 20px 25px -5px rgba(17, 17, 18, 0.08), 0 10px 10px -5px rgba(17, 17, 18, 0.02)',
	},

	// Animation timing
	animation: {
		fast: '0.15s',
		normal: '0.3s',
		slow: '0.5s',
		easing: {
			easeInOut: 'cubic-bezier(0.4, 0, 0.2, 1)',
			easeOut: 'cubic-bezier(0.0, 0, 0.2, 1)',
			easeIn: 'cubic-bezier(0.4, 0, 1, 1)',
			spring: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
		},
	},
};

// Helper function to get card style
export const cardStyle = {
	backgroundColor: lightTheme.colors.background.primary,
	border: `1px solid ${lightTheme.colors.border.weak}`,
	borderRadius: lightTheme.borderRadius.md,
	boxShadow: lightTheme.shadows.md,
	padding: lightTheme.spacing.lg,
};

// Helper function for text styles
export const textStyle = {
	heading: {
		fontFamily: lightTheme.typography.fontFamily,
		fontWeight: lightTheme.typography.fontWeight.bold,
		color: lightTheme.colors.text.primary,
	},
	body: {
		fontFamily: lightTheme.typography.fontFamily,
		fontWeight: lightTheme.typography.fontWeight.regular,
		color: lightTheme.colors.text.secondary,
	},
	caption: {
		fontFamily: lightTheme.typography.fontFamily,
		fontWeight: lightTheme.typography.fontWeight.regular,
		color: lightTheme.colors.text.tertiary,
		fontSize: lightTheme.typography.fontSize.sm,
	},
};
