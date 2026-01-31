#!/usr/bin/env node
/**
 * Lua Code Deobfuscator - Pure JavaScript
 * Analyzes and attempts to reverse WYnFuscate/InstantTP protection
 * 
 * Features:
 * - Pattern recognition
 * - XOR key recovery
 * - String table extraction
 * - Control flow analysis
 * - Circular reference detection
 * - JSON report generation
 */

const crypto = require('crypto');
const fs = require('fs');

class LuaDeobfuscator {
  constructor() {
    this.analysis = {
      patterns: [],
      keys: [],
      strings: [],
      functions: [],
      tables: [],
      errors: []
    };
  }

  /**
   * Extract string table from obfuscated code
   */
  extractStringTable(code) {
    const tables = [];

    // Pattern: local VAR="encrypted_string"
    const pattern = /local\s+([A-Z]\w*)\s*=\s*"([^"]+)"/g;
    let match;

    while ((match = pattern.exec(code)) !== null) {
      tables.push({
        variable: match[1],
        content: match[2],
        length: match[2].length,
        index: match.index
      });
    }

    return tables;
  }

  /**
   * Extract and evaluate obfuscated constants
   */
  extractConstants(code) {
    const constants = {};

    // Simple assignment: local VAR=NUMBER
    const simplePattern = /local\s+([A-Z]\w*)\s*=\s*(\d+)/g;
    let match;

    while ((match = simplePattern.exec(code)) !== null) {
      constants[match[1]] = parseInt(match[2]);
    }

    // Arithmetic expression: local VAR=(EXPR)
    const exprPattern = /local\s+([A-Z]\w*)\s*=\s*\(([^\)]+)\)/g;

    while ((match = exprPattern.exec(code)) !== null) {
      const varName = match[1];
      const expr = match[2];

      try {
        // Safely evaluate if it's pure arithmetic
        if (/^[\d\s\+\-\*/%()]+$/.test(expr)) {
          // Replace % with mod for safety
          const safeExpr = expr.replace(/%/g, '%');
          const value = Math.floor(eval(safeExpr));
          constants[varName] = value;
        }
      } catch (e) {
        // Skip invalid expressions
      }
    }

    return constants;
  }

  /**
   * Recover XOR keys from code
   */
  recoverXORKeys(code) {
    const keys = [];

    // Pattern: QS = ((EXPR) % QN)
    const keyPattern = /local\s+QS\s*=\s*\(\(([^\)]+)\)%QN\)/g;
    let match;

    while ((match = keyPattern.exec(code)) !== null) {
      const expr = match[1];
      try {
        if (/^[\d\s\+\-\*/%()]+$/.test(expr)) {
          const key = Math.floor(eval(expr)) % (2 ** 32);
          keys.push({
            expression: expr,
            value: key,
            hex: '0x' + key.toString(16)
          });
        }
      } catch (e) {
        // Skip invalid expressions
      }
    }

    // Find hardcoded hex keys
    const hexPattern = /0x([0-9a-fA-F]+)/g;
    while ((match = hexPattern.exec(code)) !== null) {
      const key = parseInt(match[1], 16);
      if (key > 0 && key < 2 ** 32) {
        keys.push({
          expression: match[0],
          value: key,
          hex: match[0]
        });
      }
    }

    // Remove duplicates
    const uniqueKeys = [];
    const seenValues = new Set();
    for (const key of keys) {
      if (!seenValues.has(key.value)) {
        uniqueKeys.push(key);
        seenValues.add(key.value);
      }
    }

    return uniqueKeys;
  }

  /**
   * Detect XOR encryption and attempt decryption
   */
  attemptXORDecryption(encryptedString, keys) {
    const results = [];

    for (const keyData of keys) {
      const key = keyData.value;
      let decrypted = '';
      let isValid = true;

      for (let i = 0; i < encryptedString.length; i++) {
        const char = encryptedString.charCodeAt(i);
        const xorKey = (key >> (8 * (i % 4))) & 0xFF;
        const decryptedChar = char ^ xorKey;

        // Check if result is printable ASCII
        if (decryptedChar < 32 && decryptedChar !== 9 && decryptedChar !== 10) {
          isValid = false;
          break;
        }

        decrypted += String.fromCharCode(decryptedChar);
      }

      if (isValid && decrypted.length > 0) {
        results.push({
          key: keyData.hex,
          decrypted: decrypted,
          confidence: this.calculateConfidence(decrypted)
        });
      }
    }

    // Sort by confidence
    return results.sort((a, b) => b.confidence - a.confidence);
  }

  /**
   * Calculate confidence of decrypted text
   */
  calculateConfidence(text) {
    let score = 0;
    const words = text.split(/[\s\W]+/);

    // Common Lua keywords
    const keywords = ['local', 'function', 'if', 'then', 'else', 'end', 'for', 'while', 'return', 'do'];
    const commonWords = ['print', 'table', 'string', 'math', 'require', 'require', 'setmetatable'];

    for (const word of words) {
      if (keywords.includes(word.toLowerCase())) score += 20;
      if (commonWords.includes(word.toLowerCase())) score += 10;
    }

    // Check for unusual character frequency
    const printableChars = text.match(/[a-zA-Z0-9\s_]/g) || [];
    score += (printableChars.length / text.length) * 30;

    return Math.min(100, score);
  }

  /**
   * Detect circular table references
   */
  detectCircularReferences(code) {
    const refs = {};

    // Pattern: VAR[INDEX]=OTHER_VAR
    const pattern = /(\w+)\[([^\]]+)\]=(\w+)/g;
    let match;

    while ((match = pattern.exec(code)) !== null) {
      const source = match[1];
      const index = match[2];
      const target = match[3];

      if (!refs[source]) refs[source] = [];
      refs[source].push({ target, index });
    }

    // Identify cycles
    const cycles = this.findCycles(refs);

    return {
      references: refs,
      cycles: cycles
    };
  }

  /**
   * Find cycles in reference graph
   */
  findCycles(graph) {
    const cycles = [];
    const visited = new Set();

    for (const start in graph) {
      const path = [start];
      const pathSet = new Set([start]);

      const dfs = (node) => {
        if (!graph[node]) return;

        for (const ref of graph[node]) {
          const target = ref.target;

          if (target === start && path.length > 1) {
            cycles.push([...path, target]);
          } else if (!pathSet.has(target) && path.length < 5) {
            path.push(target);
            pathSet.add(target);
            dfs(target);
            path.pop();
            pathSet.delete(target);
          }
        }
      };

      dfs(start);
    }

    return cycles;
  }

  /**
   * Extract function signatures
   */
  extractFunctions(code) {
    const functions = [];

    // Pattern: local FUNC=function(PARAMS)...end
    const pattern = /local\s+(\w+)\s*=\s*function\s*\(([^)]*)\)/g;
    let match;

    while ((match = pattern.exec(code)) !== null) {
      functions.push({
        name: match[1],
        params: match[2].split(',').map(p => p.trim()).filter(p => p),
        paramCount: match[2].split(',').filter(p => p.trim()).length
      });
    }

    return functions;
  }

  /**
   * Detect environment checks
   */
  detectEnvironmentChecks(code) {
    const checks = [];

    const patterns = [
      { name: 'getfenv', pattern: /getfenv/g },
      { name: 'debug.traceback', pattern: /debug\.traceback/g },
      { name: 'os.getenv', pattern: /os\.getenv/g },
      { name: 'setfenv', pattern: /setfenv/g },
      { name: 'setmetatable', pattern: /setmetatable/g },
      { name: 'getmetatable', pattern: /getmetatable/g }
    ];

    for (const pat of patterns) {
      const matches = code.match(pat.pattern);
      if (matches) {
        checks.push({
          check: pat.name,
          count: matches.length
        });
      }
    }

    return checks;
  }

  /**
   * Analyze and report
   */
  analyze(code) {
    console.log('🔍 Starting analysis...\n');

    // Extract components
    const stringTables = this.extractStringTable(code);
    const constants = this.extractConstants(code);
    const xorKeys = this.recoverXORKeys(code);
    const circularRefs = this.detectCircularReferences(code);
    const functions = this.extractFunctions(code);
    const envChecks = this.detectEnvironmentChecks(code);

    // Attempt XOR decryption on first string table
    let decryptions = [];
    if (stringTables.length > 0 && xorKeys.length > 0) {
      console.log('🔐 Attempting XOR decryption...');
      decryptions = this.attemptXORDecryption(
        stringTables[0].content,
        xorKeys
      );
    }

    // Compile analysis
    const analysis = {
      codeSize: code.length,
      lines: code.split('\n').length,
      stringTables: {
        count: stringTables.length,
        totalSize: stringTables.reduce((sum, t) => sum + t.length, 0),
        samples: stringTables.slice(0, 3)
      },
      constants: {
        count: Object.keys(constants).length,
        values: constants
      },
      xorKeys: {
        count: xorKeys.length,
        keys: xorKeys
      },
      decryptionAttempts: decryptions.slice(0, 5),
      circularReferences: {
        count: Object.keys(circularRefs.references).length,
        cycles: circularRefs.cycles
      },
      functions: {
        count: functions.length,
        functions: functions.slice(0, 10)
      },
      environmentChecks: envChecks,
      securityLevel: this.assessSecurityLevel({
        stringTables,
        xorKeys,
        circularRefs,
        functions,
        envChecks
      })
    };

    return analysis;
  }

  /**
   * Assess security level
   */
  assessSecurityLevel(components) {
    let score = 0;

    if (components.stringTables.length > 0) score += 2;
    if (components.xorKeys.length > 0) score += 2;
    if (components.circularRefs.cycles.length > 0) score += 2;
    if (components.functions.length > 5) score += 1;
    if (components.envChecks.length > 0) score += 2;

    let level = 'Basic';
    if (score >= 8) level = 'Military-Grade';
    else if (score >= 6) level = 'Enterprise-Grade';
    else if (score >= 4) level = 'Advanced';
    else if (score >= 2) level = 'Standard';

    return {
      score: score,
      level: level,
      components: score
    };
  }

  /**
   * Generate report
   */
  generateReport(analysis) {
    return {
      timestamp: new Date().toISOString(),
      analysis: analysis,
      recommendations: this.generateRecommendations(analysis)
    };
  }

  /**
   * Generate recommendations
   */
  generateRecommendations(analysis) {
    const recommendations = [];

    if (analysis.xorKeys.count === 0) {
      recommendations.push('No XOR keys detected - likely uses different encryption');
    }

    if (analysis.circularReferences.cycles.length > 0) {
      recommendations.push(`Found ${analysis.circularReferences.cycles.length} circular reference cycles`);
    }

    if (analysis.environmentChecks.length > 0) {
      recommendations.push('Code contains environment verification checks - anti-debugging protection detected');
    }

    if (analysis.stringTables.count > 10) {
      recommendations.push('Multiple large string tables detected - high obfuscation level');
    }

    recommendations.push('Use GROQ AI for deeper analysis and error fixing');

    return recommendations;
  }
}

// CLI Interface
async function main() {
  const args = process.argv.slice(2);

  if (args.length === 0) {
    console.log(`
╔════════════════════════════════════════════════════════════╗
║             Lua Code Deobfuscator - JavaScript             ║
║                                                            ║
║  Usage: node lua_deobfuscator.js <file.lua> [options]    ║
║                                                            ║
║  Options:                                                  ║
║    --json      Output JSON report                          ║
║    --output    Save results to file                        ║
║                                                            ║
║  Features:                                                 ║
║  • Extract string tables                                   ║
║  • Recover XOR keys                                        ║
║  • Detect circular references                             ║
║  • Analyze security level                                  ║
║  • Generate detailed reports                              ║
╚════════════════════════════════════════════════════════════╝
    `);
    process.exit(0);
  }

  const filePath = args[0];
  const jsonOutput = args.includes('--json');
  const outputIdx = args.indexOf('--output');
  const outputFile = outputIdx > -1 ? args[outputIdx + 1] : null;

  if (!fs.existsSync(filePath)) {
    console.error(`❌ File not found: ${filePath}`);
    process.exit(1);
  }

  const code = fs.readFileSync(filePath, 'utf8');
  console.log(`✅ Loaded file: ${filePath}`);
  console.log(`📊 Size: ${(code.length / 1024).toFixed(2)}KB\n`);

  const deobfuscator = new LuaDeobfuscator();
  const analysis = deobfuscator.analyze(code);
  const report = deobfuscator.generateReport(analysis);

  console.log('\n╔════════════════════════════════════════════════════════════╗');
  console.log('║              DEOBFUSCATION ANALYSIS REPORT                 ║');
  console.log('╚════════════════════════════════════════════════════════════╝\n');

  console.log(`📊 Code Metrics:`);
  console.log(`  • Size: ${analysis.codeSize} bytes`);
  console.log(`  • Lines: ${analysis.lines}`);

  console.log(`\n📚 String Tables:`);
  console.log(`  • Count: ${analysis.stringTables.count}`);
  console.log(`  • Total Size: ${analysis.stringTables.totalSize} bytes`);

  console.log(`\n🔐 XOR Keys:`);
  console.log(`  • Found: ${analysis.xorKeys.count}`);
  for (const key of analysis.xorKeys.slice(0, 3)) {
    console.log(`    - ${key.hex} (from: ${key.expression})`);
  }

  console.log(`\n⚙️  Functions: ${analysis.functions.count}`);
  console.log(`\n🛡️  Environment Checks: ${analysis.environmentChecks.length}`);
  for (const check of analysis.environmentChecks) {
    console.log(`  • ${check.check} (${check.count}x)`);
  }

  console.log(`\n🔄 Circular References: ${analysis.circularReferences.count} tables`);
  if (analysis.circularReferences.cycles.length > 0) {
    console.log(`  • Cycles detected: ${analysis.circularReferences.cycles.length}`);
  }

  console.log(`\n🎯 Security Level: ${analysis.securityLevel.level}`);
  console.log(`  • Score: ${analysis.securityLevel.score}/10`);

  console.log(`\n💡 Recommendations:`);
  report.recommendations.forEach((rec, i) => {
    console.log(`  ${i + 1}. ${rec}`);
  });

  if (analysis.decryptionAttempts.length > 0) {
    console.log(`\n✨ XOR Decryption Attempts (top 3):`);
    analysis.decryptionAttempts.slice(0, 3).forEach((attempt, i) => {
      console.log(`  ${i + 1}. Key: ${attempt.key} (Confidence: ${attempt.confidence.toFixed(0)}%)`);
      console.log(`     Result: ${attempt.decrypted.substring(0, 50)}...`);
    });
  }

  // Save report
  const reportPath = outputFile || filePath.replace('.lua', '_analysis.json');
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
  console.log(`\n💾 Report saved to: ${reportPath}`);
}

main().catch(console.error);

module.exports = LuaDeobfuscator;
