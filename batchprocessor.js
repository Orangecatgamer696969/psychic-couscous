// batchprocessor.js - Multi-File Batch Processing Module
const fs = require('fs').promises;
const path = require('path');

class BatchProcessor {
  constructor(deobfuscator, obfuscator, analyzer) {
    this.deobfuscator = deobfuscator;
    this.obfuscator = obfuscator;
    this.analyzer = analyzer;
  }

  async batchDeobfuscate(files, options = {}) {
    const results = [];
    for (const file of files) {
      try {
        const code = await fs.readFile(file.path, 'utf8');
        const result = await this.deobfuscator.deobfuscate(code, options.useAI !== false);
        results.push({ filename: file.name, success: true, result });
      } catch (error) {
        results.push({ filename: file.name, success: false, error: error.message });
      }
    }
    return { results, summary: this.generateSummary(results) };
  }

  generateSummary(results) {
    return {
      total: results.length,
      successful: results.filter(r => r.success).length,
      failed: results.filter(r => !r.success).length
    };
  }
}

module.exports = BatchProcessor;
