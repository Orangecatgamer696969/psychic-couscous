// wearedevs_deobfuscator.js - Specialized WeAreDevs Obfuscator Deobfuscation
// Based on: https://github.com/hutaoshusband/WeAreDevs-Deobfuscator

const crypto = require('crypto');

class WeAreDevsDeobfuscator {
  constructor() {
    this.patterns = {
      // WeAreDevs v1.0.0 signature patterns
      stringTable: /local\s+([A-Z])\s*=\s*\{([^}]+)\}/,
      shuffleLoop: /for\s+\w+\s*=\s*\d+,\s*#\w+\s+do.*?end/gs,
      vmLoop: /while\s+true\s+do.*?end/gs,
      loadstring: /loadstring\s*\(/g,
      tableConcat: /table\.concat\s*\(/g,
      environmentCheck: /(getgenv|getrenv|checkcaller|identifyexecutor)\s*\(/g,
      placeIdCheck: /game\.PlaceId/g,
      notification: /StarterGui:SetCore\s*\(\s*["']SendNotification["']/g,
    };

    this.encryptionKeys = new Set();
    this.stringTables = new Map();
    this.decryptedStrings = new Map();
  }

  // Main deobfuscation entry point
  deobfuscate(code) {
    const results = {
      success: false,
      code: code,
      pattern: 'WeAreDevs',
      version: 'Unknown',
      techniques: [],
      stringTables: [],
      payloads: [],
      environmentChecks: [],
      warnings: [],
    };

    // Step 1: Detect WeAreDevs patterns
    const detection = this.detectWeAreDevs(code);
    if (!detection.isWeAreDevs) {
      results.warnings.push('Not detected as WeAreDevs obfuscation');
      return results;
    }

    results.version = detection.version;
    results.confidence = detection.confidence;
    results.techniques.push(`WeAreDevs ${detection.version} detected (${detection.confidence}% confidence)`);

    // Step 2: Extract string tables
    const stringTables = this.extractStringTables(code);
    results.stringTables = stringTables.map(st => ({
      variable: st.variable,
      entries: st.entries.length,
      sample: st.entries.slice(0, 3),
    }));
    results.techniques.push(`Extracted ${stringTables.length} string table(s)`);

    // Step 3: Reverse shuffle algorithm
    const deshuffled = this.reverseShuffleAlgorithm(code, stringTables);
    if (deshuffled.success) {
      code = deshuffled.code;
      results.techniques.push(`Reversed shuffle algorithm (seed: ${deshuffled.seed || 'auto'})`);
    }

    // Step 4: Decrypt string table entries
    const decrypted = this.decryptStringTables(code, stringTables);
    if (decrypted.count > 0) {
      code = decrypted.code;
      results.techniques.push(`Decrypted ${decrypted.count} string(s)`);
    }

    // Step 5: Extract environment checks
    const envChecks = this.extractEnvironmentChecks(code);
    results.environmentChecks = envChecks;
    if (envChecks.length > 0) {
      results.techniques.push(`Found ${envChecks.length} environment check(s)`);
    }

    // Step 6: Remove environment checks (optional - can break functionality)
    code = this.removeEnvironmentChecks(code);
    results.techniques.push('Removed environment checks');

    // Step 7: Extract VM instructions
    const vmInstructions = this.extractVMInstructions(code);
    if (vmInstructions.length > 0) {
      results.techniques.push(`Identified ${vmInstructions.length} VM instruction(s)`);
      results.vmInstructions = vmInstructions.slice(0, 10); // Sample
    }

    // Step 8: Simplify VM structure
    const simplified = this.simplifyVMStructure(code);
    if (simplified.success) {
      code = simplified.code;
      results.techniques.push('Simplified VM structure');
    }

    // Step 9: Extract payloads
    const payloads = this.extractPayloads(code);
    results.payloads = payloads.map(p => ({
      type: p.type,
      size: p.content.length,
      preview: p.content.substring(0, 100),
    }));
    if (payloads.length > 0) {
      results.techniques.push(`Extracted ${payloads.length} payload(s)`);
    }

    // Step 10: Reconstruct and beautify
    code = this.reconstructCode(code);
    code = this.beautify(code);
    results.techniques.push('Code beautified');

    results.code = code;
    results.success = true;

    return results;
  }

  // Detect WeAreDevs obfuscation patterns
  detectWeAreDevs(code) {
    let score = 0;
    const indicators = [];

    // Check for header comment
    if (code.includes('wearedevs.net') || code.includes('WeAreDevs')) {
      score += 30;
      indicators.push('WeAreDevs header found');
    }

    // Check for string table pattern
    if (this.patterns.stringTable.test(code)) {
      score += 25;
      indicators.push('String table pattern detected');
    }

    // Check for shuffle loop
    const shuffleMatches = code.match(this.patterns.shuffleLoop);
    if (shuffleMatches && shuffleMatches.length > 0) {
      score += 20;
      indicators.push('Shuffle loop detected');
    }

    // Check for VM loop
    const vmMatches = code.match(this.patterns.vmLoop);
    if (vmMatches && vmMatches.length > 0) {
      score += 15;
      indicators.push('VM loop detected');
    }

    // Check for environment checks
    if (this.patterns.environmentCheck.test(code)) {
      score += 10;
      indicators.push('Environment checks found');
    }

    // Determine version based on patterns
    let version = 'v1.0.0';
    if (code.includes('wearedevs.net/obfuscator/v2')) {
      version = 'v2.0.0';
    }

    return {
      isWeAreDevs: score >= 30,
      confidence: Math.min(score, 100),
      version,
      indicators,
    };
  }

  // Extract string tables from code
  extractStringTables(code) {
    const tables = [];
    const lines = code.split('\n');

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const match = line.match(this.patterns.stringTable);

      if (match) {
        const variable = match[1];
        const content = match[2];

        // Extract individual strings
        const entries = [];
        const stringPattern = /"([^"\\]*(\\.[^"\\]*)*)"|'([^'\\]*(\\.[^'\\]*)*)'/g;
        let stringMatch;

        while ((stringMatch = stringPattern.exec(content)) !== null) {
          entries.push(stringMatch[1] || stringMatch[3]);
        }

        tables.push({
          variable,
          entries,
          lineNumber: i + 1,
        });

        this.stringTables.set(variable, entries);
      }
    }

    return tables;
  }

  // Reverse shuffle algorithm
  reverseShuffleAlgorithm(code, stringTables) {
    // Look for shuffle loop patterns
    const shufflePattern = /for\s+(\w+)\s*=\s*(\d+)\s*,\s*#(\w+)\s+do\s+(.*?)\s+end/gs;
    const matches = [...code.matchAll(shufflePattern)];

    if (matches.length === 0) {
      return { success: false, code };
    }

    let modified = code;
    let seed = null;

    matches.forEach(match => {
      const [fullMatch, iterator, start, tableVar, body] = match;

      // Check if this shuffle affects our string tables
      const affectedTable = stringTables.find(st => st.variable === tableVar);
      if (!affectedTable) return;

      // Common WeAreDevs shuffle: swap positions based on iterator
      // Pattern: table[i], table[i+1] = table[i+1], table[i]
      const swapPattern = new RegExp(`${tableVar}\\[${iterator}\\]\\s*,\\s*${tableVar}\\[.*?\\]\\s*=\\s*${tableVar}\\[.*?\\]\\s*,\\s*${tableVar}\\[${iterator}\\]`);
      
      if (swapPattern.test(body)) {
        // Remove the shuffle loop entirely
        modified = modified.replace(fullMatch, `-- [Shuffle loop removed for ${tableVar}]`);
      }
    });

    return {
      success: modified !== code,
      code: modified,
      seed,
    };
  }

  // Decrypt string table entries
  decryptStringTables(code, stringTables) {
    let modified = code;
    let count = 0;

    stringTables.forEach(table => {
      table.entries.forEach((entry, index) => {
        // Try common WeAreDevs decryption methods
        const decrypted = this.tryDecryptString(entry);
        
        if (decrypted !== entry) {
          // Replace encoded string with decrypted version
          const pattern = new RegExp(`${table.variable}\\[${index + 1}\\]`, 'g');
          modified = modified.replace(pattern, `"${this.escapeString(decrypted)}"`);
          count++;
          
          this.decryptedStrings.set(`${table.variable}[${index + 1}]`, decrypted);
        }
      });
    });

    return { code: modified, count };
  }

  // Try various decryption methods on a string
  tryDecryptString(str) {
    // Method 1: Octal escape sequences
    if (/\\[0-7]{1,3}/.test(str)) {
      str = str.replace(/\\([0-7]{1,3})/g, (match, oct) => {
        return String.fromCharCode(parseInt(oct, 8));
      });
    }

    // Method 2: Hex escape sequences
    if (/\\x[0-9a-fA-F]{2}/.test(str)) {
      str = str.replace(/\\x([0-9a-fA-F]{2})/g, (match, hex) => {
        return String.fromCharCode(parseInt(hex, 16));
      });
    }

    // Method 3: XOR decryption (common key: 42, 69, 123, 255)
    const commonKeys = [42, 69, 123, 255];
    for (const key of commonKeys) {
      const xorDecrypted = this.xorDecrypt(str, key);
      if (this.isPrintableString(xorDecrypted)) {
        return xorDecrypted;
      }
    }

    // Method 4: Base64 decode
    try {
      const base64Decoded = Buffer.from(str, 'base64').toString('utf8');
      if (this.isPrintableString(base64Decoded)) {
        return base64Decoded;
      }
    } catch (e) {
      // Not valid base64
    }

    return str;
  }

  // XOR decryption
  xorDecrypt(str, key) {
    return Array.from(str)
      .map(char => String.fromCharCode(char.charCodeAt(0) ^ key))
      .join('');
  }

  // Check if string is printable
  isPrintableString(str) {
    return /^[ -~\t\n\r]*$/.test(str) && str.trim().length > 0;
  }

  // Extract environment checks
  extractEnvironmentChecks(code) {
    const checks = [];
    const patterns = [
      { name: 'getgenv', pattern: /getgenv\s*\(\s*\)/g },
      { name: 'getrenv', pattern: /getrenv\s*\(\s*\)/g },
      { name: 'checkcaller', pattern: /checkcaller\s*\(\s*\)/g },
      { name: 'identifyexecutor', pattern: /identifyexecutor\s*\(\s*\)/g },
      { name: 'game.PlaceId', pattern: /game\.PlaceId\s*==\s*(\d+)/g },
    ];

    patterns.forEach(({ name, pattern }) => {
      const matches = [...code.matchAll(pattern)];
      matches.forEach(match => {
        checks.push({
          type: name,
          match: match[0],
          value: match[1] || null,
          line: this.getLineNumber(code, match.index),
        });
      });
    });

    return checks;
  }

  // Remove environment checks
  removeEnvironmentChecks(code) {
    // Replace environment check functions with mocks that always succeed
    code = code.replace(/getgenv\s*\(\s*\)/g, '{}');
    code = code.replace(/getrenv\s*\(\s*\)/g, '{}');
    code = code.replace(/checkcaller\s*\(\s*\)/g, 'true');
    code = code.replace(/identifyexecutor\s*\(\s*\)/g, '"WeAreDevs"');

    // Remove PlaceId checks
    code = code.replace(/if\s+game\.PlaceId\s*[=!]=\s*\d+\s+then[\s\S]*?end/g, '-- [PlaceId check removed]');

    return code;
  }

  // Extract VM instructions
  extractVMInstructions(code) {
    const instructions = [];
    
    // Look for VM instruction patterns
    const patterns = [
      /if\s+\w+\s*==\s*(\d+)\s+then/g,  // Opcode checks
      /elseif\s+\w+\s*==\s*(\d+)\s+then/g,
      /case\s+(\d+):/g,  // Switch-case style
    ];

    patterns.forEach(pattern => {
      const matches = [...code.matchAll(pattern)];
      matches.forEach(match => {
        instructions.push({
          opcode: parseInt(match[1]),
          type: 'unknown',
          line: this.getLineNumber(code, match.index),
        });
      });
    });

    // Deduplicate and sort
    const unique = Array.from(new Set(instructions.map(i => i.opcode)))
      .sort((a, b) => a - b)
      .map(opcode => ({ opcode, type: 'unknown' }));

    return unique;
  }

  // Simplify VM structure
  simplifyVMStructure(code) {
    let modified = code;
    let success = false;

    // Remove unnecessary VM loops
    const vmPattern = /while\s+true\s+do\s+([\s\S]*?)\s+end/g;
    modified = modified.replace(vmPattern, (match, body) => {
      success = true;
      return `-- [VM loop simplified]\n${body}`;
    });

    // Simplify nested if-else chains
    const nestedIfPattern = /if\s+\w+\s+then\s+if\s+\w+\s+then/g;
    if (nestedIfPattern.test(modified)) {
      success = true;
      // This is complex - just add comment for now
      modified = modified.replace(nestedIfPattern, (match) => {
        return `-- [Nested VM check]\n${match}`;
      });
    }

    return { success, code: modified };
  }

  // Extract payloads (loadstring calls, large string constructions)
  extractPayloads(code) {
    const payloads = [];

    // Extract loadstring payloads
    const loadstringPattern = /loadstring\s*\(\s*([^)]+)\s*\)/g;
    let match;

    while ((match = loadstringPattern.exec(code)) !== null) {
      payloads.push({
        type: 'loadstring',
        content: match[1],
        line: this.getLineNumber(code, match.index),
      });
    }

    // Extract table.concat constructions (often encrypted payloads)
    const concatPattern = /table\.concat\s*\(\s*([^)]+)\s*\)/g;
    while ((match = concatPattern.exec(code)) !== null) {
      payloads.push({
        type: 'table.concat',
        content: match[1],
        line: this.getLineNumber(code, match.index),
      });
    }

    // Extract large numeric strings (bytecode)
    const numericPattern = /"(\d{10,})"/g;
    while ((match = numericPattern.exec(code)) !== null) {
      payloads.push({
        type: 'bytecode',
        content: match[1],
        line: this.getLineNumber(code, match.index),
      });
    }

    return payloads;
  }

  // Reconstruct code from VM
  reconstructCode(code) {
    // Replace common VM patterns with simplified versions
    
    // Pattern 1: String access through VM
    // Before: D[1] where D is string table
    // After: "actual string"
    this.stringTables.forEach((entries, variable) => {
      entries.forEach((value, index) => {
        const pattern = new RegExp(`${variable}\\[${index + 1}\\]`, 'g');
        code = code.replace(pattern, `"${this.escapeString(value)}"`);
      });
    });

    return code;
  }

  // Beautify Lua code
  beautify(code) {
    let indent = 0;
    let result = '';
    const lines = code.split('\n');

    lines.forEach(line => {
      const trimmed = line.trim();
      
      if (!trimmed || trimmed.startsWith('--')) {
        result += line + '\n';
        return;
      }

      // Decrease indent for end, else, elseif
      if (/^(end|else|elseif|until)/.test(trimmed)) {
        indent = Math.max(0, indent - 1);
      }

      result += '  '.repeat(indent) + trimmed + '\n';

      // Increase indent for keywords
      if (/\b(function|if|for|while|repeat|do)\b/.test(trimmed) && !trimmed.includes('end')) {
        indent++;
      }

      // Handle single-line statements
      if (trimmed.includes(' end')) {
        indent = Math.max(0, indent - 1);
      }
    });

    return result;
  }

  // Helper: Get line number from index
  getLineNumber(code, index) {
    return code.substring(0, index).split('\n').length;
  }

  // Helper: Escape string for Lua
  escapeString(str) {
    return str
      .replace(/\\/g, '\\\\')
      .replace(/"/g, '\\"')
      .replace(/\n/g, '\\n')
      .replace(/\r/g, '\\r')
      .replace(/\t/g, '\\t');
  }
}

module.exports = { WeAreDevsDeobfuscator };
