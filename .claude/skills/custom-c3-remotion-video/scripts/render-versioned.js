#!/usr/bin/env node

/**
 * Versioned Render Script
 * 
 * Renders video with auto-incrementing version numbers.
 * Output: out/{basename}-v1.mp4, out/{basename}-v2.mp4, etc.
 * 
 * Usage:
 *   node render-versioned.js --name my-video
 *   node render-versioned.js --name my-video --entry src/remotion/index.tsx --composition AppDemo
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// ============================================
// CONFIGURATION
// ============================================

const DEFAULT_CONFIG = {
	name: 'video',
	entry: 'src/remotion/index.tsx',
	composition: 'AppDemo',
	outDir: 'out',
	quality: 80,
};

// ============================================
// UTILITY FUNCTIONS
// ============================================

function log(message, type = 'info') {
	const prefix = {
		info: '\x1b[36mℹ\x1b[0m',
		success: '\x1b[32m✓\x1b[0m',
		warning: '\x1b[33m⚠\x1b[0m',
		error: '\x1b[31m✗\x1b[0m',
	};
	console.log(`${prefix[type] || prefix.info} ${message}`);
}

function ensureDir(dirPath) {
	if (!fs.existsSync(dirPath)) {
		fs.mkdirSync(dirPath, { recursive: true });
	}
}

/**
 * Find the next version number by scanning existing files
 */
function getNextVersion(outDir, baseName) {
	ensureDir(outDir);
	
	const files = fs.readdirSync(outDir);
	const pattern = new RegExp(`^${escapeRegExp(baseName)}-v(\\d+)\\.mp4$`);
	
	let maxVersion = 0;
	
	for (const file of files) {
		const match = file.match(pattern);
		if (match) {
			const version = parseInt(match[1], 10);
			if (version > maxVersion) {
				maxVersion = version;
			}
		}
	}
	
	return maxVersion + 1;
}

function escapeRegExp(string) {
	return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// ============================================
// ARGUMENT PARSING
// ============================================

function parseArgs() {
	const args = process.argv.slice(2);
	const options = { ...DEFAULT_CONFIG };
	
	for (let i = 0; i < args.length; i++) {
		const arg = args[i];
		const nextArg = args[i + 1];
		
		switch (arg) {
			case '--name':
			case '-n':
				options.name = nextArg;
				i++;
				break;
			case '--entry':
			case '-e':
				options.entry = nextArg;
				i++;
				break;
			case '--composition':
			case '-c':
				options.composition = nextArg;
				i++;
				break;
			case '--out-dir':
			case '-o':
				options.outDir = nextArg;
				i++;
				break;
			case '--quality':
			case '-q':
				options.quality = parseInt(nextArg, 10);
				i++;
				break;
			case '--help':
			case '-h':
				printHelp();
				process.exit(0);
		}
	}
	
	return options;
}

function printHelp() {
	console.log(`
Versioned Render Script

Renders Remotion video with auto-incrementing version numbers.

Usage:
  node render-versioned.js --name my-video
  node render-versioned.js --name my-video --quality 95

Options:
  --name, -n         Base name for output file (default: "video")
  --entry, -e        Remotion entry file (default: "src/remotion/index.tsx")
  --composition, -c  Composition ID to render (default: "AppDemo")
  --out-dir, -o      Output directory (default: "out")
  --quality, -q      Video quality 0-100 (default: 80)
  --help, -h         Show this help

Output:
  First render:  out/{name}-v1.mp4
  Second render: out/{name}-v2.mp4
  ...and so on

Examples:
  node render-versioned.js --name demo
  # Creates out/demo-v1.mp4, then out/demo-v2.mp4, etc.

  node render-versioned.js --name sales-pitch --quality 95
  # High quality render with versioning
`);
}

// ============================================
// MAIN
// ============================================

function main() {
	const cwd = process.cwd();
	const options = parseArgs();
	
	console.log('\n🎬 Versioned Remotion Render\n');
	
	// Determine next version
	const outDir = path.resolve(cwd, options.outDir);
	const nextVersion = getNextVersion(outDir, options.name);
	const outputFile = path.join(outDir, `${options.name}-v${nextVersion}.mp4`);
	const relativeOutput = path.relative(cwd, outputFile);
	
	log(`Base name: ${options.name}`);
	log(`Next version: v${nextVersion}`);
	log(`Output: ${relativeOutput}`);
	console.log('');
	
	// Build remotion render command
	const cmd = [
		'npx',
		'remotion',
		'render',
		options.entry,
		options.composition,
		outputFile,
		`--quality=${options.quality}`,
	].join(' ');
	
	log(`Running: ${cmd}\n`);
	
	try {
		execSync(cmd, { cwd, stdio: 'inherit' });
		console.log('');
		log(`Rendered: ${relativeOutput}`, 'success');
	} catch (error) {
		log(`Render failed: ${error.message}`, 'error');
		process.exit(1);
	}
}

main();
