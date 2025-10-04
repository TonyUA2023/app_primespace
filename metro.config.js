const { getDefaultConfig } = require('expo/metro-config');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// Add 'cjs' to the list of source file extensions for the Metro bundler.
// This is necessary to resolve modules from libraries like Zod that use this extension.
config.resolver.sourceExts.push('cjs');

module.exports = config;
