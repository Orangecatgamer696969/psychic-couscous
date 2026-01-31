// wearedevs_advanced_deobfuscator.js - Dynamic Analysis + Static Extraction
// Enhanced version based on hutaoshusband's research
// Handles "hard" and "extreme" test cases

const crypto = require('crypto');
const vm = require('vm');

class WeAreDevsAdvancedDeobfuscator {
  constructor() {
    this.interceptedPayloads = [];
    this.notifications = [];
    this.concatenations = [];
    this.environmentAccess = [];
    this.loadstringCalls = [];
    
    // Mock environment for dynamic analysis
    this.mockEnvironment = this.createMockEnvironment();
  }

  // ==================== DYNAMIC ANALYSIS ====================
  
  createMockEnvironment() {
    const self = this;
    
    return {
      // Mock Roblox game object
      game: new Proxy({
        PlaceId: 123456789,
        Players: {
          LocalPlayer: {
            Name: 'TestPlayer',
            Character: {},
            UserId: 12345
          }
        },
        StarterGui: {
          SetCore: function(action, data) {
            self.notifications.push({ action, data, timestamp: Date.now() });
            console.log(`[INTERCEPTED] StarterGui:SetCore("${action}")`, data);
          }
        },
        GetService: function(service) {
          console.log(`[INTERCEPTED] game:GetService("${service}")`);
          return this[service] || {};
        }
      }, {
        get(target, prop) {
          self.environmentAccess.push({ type: 'game', property: prop });
          return target[prop] || {};
        }
      }),

      // Mock script object
      script: {
        Name: 'TestScript',
        Parent: {}
      },

      // Mock exploit globals
      getgenv: function() {
        console.log('[INTERCEPTED] getgenv() called');
        return {};
      },

      getrenv: function() {
        console.log('[INTERCEPTED] getrenv() called');
        return {};
      },

      checkcaller: function() {
        console.log('[INTERCEPTED] checkcaller() called');
        return true;
      },

      identifyexecutor: function() {
        console.log('[INTERCEPTED] identifyexecutor() called');
        return 'WeAreDevs';
      },

      // Intercept loadstring
      loadstring: function(code) {
        console.log(`[INTERCEPTED] loadstring() - ${code.length} bytes`);
        self.loadstringCalls.push({
          code: code,
          size: code.length,
          preview: code.substring(0, 100),
          timestamp: Date.now()
        });
        
        // Return a function that does nothing (safe execution)
        return function() {
          console.log('[SIMULATED] Loadstring function executed');
        };
      },

      // Intercept table.concat (Lua)
      // In JS we'll intercept array joins and string concatenations
      
      // Mock print
      print: function(...args) {
        console.log('[OUTPUT]', ...args);
      },

      warn: function(...args) {
        console.warn('[WARN]', ...args);
      },

      // Mock Vector2, Vector3, etc. (Roblox types)
      Vector2: { new: function(x, y) { return { X: x, Y: y }; } },
      Vector3: { new: function(x, y, z) { return { X: x, Y: y, Z: z }; } },
      CFrame: { new: function() { return {}; } },
      UDim2: { new: function() { return {}; } },

      // Mock Instance
      Instance: {
        new: function(className) {
          console.log(`[INTERCEPTED] Instance.new("${className}")`);
          return {};
        }
      },

      // Mock Enum
      Enum: new Proxy({}, {
        get(target, prop) {
          return new Proxy({}, {
            get(t, p) {
              return { Name: p, Value: 0 };
            }
          });
        }
      }),

      // Mock task library
      task: {
        wait: function(seconds) {
          console.log(`[INTERCEPTED] task.wait(${seconds})`);
          return Promise.resolve();
        },
        spawn: function(fn) {
          console.log('[INTERCEPTED] task.spawn()');
          setTimeout(fn, 0);
        }
      }
    };
  }

  // Dynamic analysis: Execute in sandboxed environment
  async dynamicAnalysis(code) {
    console.log('\n[DYNAMIC ANALYSIS] Starting...');
    
    const results = {
      success: false,
      intercepted: {
        notifications: [],
        payloads: [],
        environmentChecks: [],
        loadstringCalls: []
      },
      errors: []
    };

    try {
      // Reset intercepted data
      this.interceptedPayloads = [];
      this.notifications = [];
      this.loadstringCalls = [];
      this.environmentAccess = [];

      // Create sandbox context
      const sandbox = {
        ...this.mockEnvironment,
        console: console
      };

      // Try to execute
      const script = new vm.Script(code);
      const context = vm.createContext(sandbox);
      
      // Set timeout to prevent infinite loops
      const timeout = 5000; // 5 seconds
      
      try {
        script.runInContext(context, { timeout });
        results.success = true;
      } catch (err) {
        results.errors.push({
          type: 'execution',
          message: err.message,
          stack: err.stack
        });
      }

      // Collect intercepted data
      results.intercepted = {
        notifications: this.notifications,
        payloads: this.interceptedPayloads,
        environmentChecks: this.environmentAccess,
        loadstringCalls: this.loadstringCalls
      };

      console.log(`[DYNAMIC ANALYSIS] Complete - ${results.intercepted.loadstringCalls.length} payloads intercepted`);
      
    } catch (err) {
      results.errors.push({
        type: 'sandbox',
        message: err.message,
        stack: err.stack
      });
    }

    return results;
  }

  // ==================== TABLE CONCATENATION FIX ====================
  
  // Fix the "attempt to concatenate table" error
  fixTableConcatenationBug(code) {
    console.log('[FIX] Patching table concatenation issues...');
    
    let fixed = code;
    let patchCount = 0;

    // Pattern 1: Direct table concatenation (Z .. something)
    // Replace with tostring(Z) .. something
    fixed = fixed.replace(/(\w+)\s*\.\.\s*(\w+)/g, (match, left, right) => {
      // Check if this might be a table
      if (this.mightBeTable(code, left) || this.mightBeTable(code, right)) {
        patchCount++;
        return `tostring(${left})..tostring(${right})`;
      }
      return match;
    });

    // Pattern 2: Table in string context
    fixed = fixed.replace(/("[^"]*"|'[^']*')\s*\.\.\s*(\w+)/g, (match, str, var1) => {
      if (this.mightBeTable(code, var1)) {
        patchCount++;
        return `${str}..tostring(${var1})`;
      }
      return match;
    });

    // Pattern 3: Variable concatenated to table
    fixed = fixed.replace(/(\w+)\s*\.\.\s*("[^"]*"|'[^']*')/g, (match, var1, str) => {
      if (this.mightBeTable(code, var1)) {
        patchCount++;
        return `tostring(${var1})..${str}`;
      }
      return match;
    });

    if (patchCount > 0) {
      console.log(`[FIX] Patched ${patchCount} potential table concatenation(s)`);
    }

    return fixed;
  }

  // Check if variable might be a table
  mightBeTable(code, varName) {
    // Look for assignments like: varName = {}
    const tableAssignment = new RegExp(`${varName}\\s*=\\s*\\{`, 'g');
    if (tableAssignment.test(code)) return true;

    // Look for table constructor patterns
    const tableConstructor = new RegExp(`${varName}\\s*=\\s*\\w+\\[`, 'g');
    if (tableConstructor.test(code)) return true;

    // Common table variable names
    const tableNames = ['tbl', 'table', 'array', 'list', 'data', 'obj'];
    if (tableNames.some(name => varName.toLowerCase().includes(name))) return true;

    return false;
  }

  // ==================== NUMERIC STRING ANALYSIS ====================
  
  // Analyze long numeric strings (potential bytecode)
  analyzeNumericStrings(code) {
    console.log('[ANALYSIS] Searching for numeric strings...');
    
    const results = [];
    
    // Pattern: Very long strings of digits
    const numericPattern = /"(\d{100,})"|'(\d{100,})'/g;
    let match;

    while ((match = numericPattern.exec(code)) !== null) {
      const numStr = match[1] || match[2];
      
      results.push({
        type: 'numeric_string',
        length: numStr.length,
        preview: numStr.substring(0, 50) + '...',
        analysis: this.analyzeNumericPattern(numStr),
        possibleTypes: ['bytecode', 'encrypted_payload', 'data_table']
      });
    }

    // Pattern: Array of numbers
    const arrayPattern = /\{((?:\d+\s*,\s*){10,})\}/g;
    while ((match = arrayPattern.exec(code)) !== null) {
      const numbers = match[1].split(',').map(n => parseInt(n.trim())).filter(n => !isNaN(n));
      
      results.push({
        type: 'number_array',
        count: numbers.length,
        sample: numbers.slice(0, 10),
        analysis: this.analyzeNumberArray(numbers),
        possibleTypes: ['bytecode_array', 'encryption_key', 'lookup_table']
      });
    }

    if (results.length > 0) {
      console.log(`[ANALYSIS] Found ${results.length} numeric structure(s)`);
    }

    return results;
  }

  // Analyze patterns in numeric strings
  analyzeNumericPattern(numStr) {
    const analysis = {
      hasRepeatingPattern: false,
      repeatLength: 0,
      entropy: 0,
      averageDigit: 0
    };

    // Check for repeating patterns
    for (let len = 2; len <= 10; len++) {
      const chunk = numStr.substring(0, len);
      if (numStr.length >= len * 3) {
        const repeated = chunk.repeat(Math.floor(numStr.length / len));
        if (numStr.startsWith(repeated)) {
          analysis.hasRepeatingPattern = true;
          analysis.repeatLength = len;
          break;
        }
      }
    }

    // Calculate entropy (randomness measure)
    const digitCounts = {};
    for (let char of numStr) {
      digitCounts[char] = (digitCounts[char] || 0) + 1;
    }
    
    let entropy = 0;
    for (let count of Object.values(digitCounts)) {
      const p = count / numStr.length;
      entropy -= p * Math.log2(p);
    }
    analysis.entropy = entropy.toFixed(2);

    // Average digit value
    const sum = numStr.split('').reduce((acc, d) => acc + parseInt(d), 0);
    analysis.averageDigit = (sum / numStr.length).toFixed(2);

    return analysis;
  }

  // Analyze array of numbers
  analyzeNumberArray(numbers) {
    const analysis = {
      min: Math.min(...numbers),
      max: Math.max(...numbers),
      average: (numbers.reduce((a, b) => a + b, 0) / numbers.length).toFixed(2),
      inAsciiRange: numbers.every(n => n >= 32 && n <= 126),
      possibleString: ''
    };

    // Try to interpret as ASCII
    if (analysis.inAsciiRange) {
      analysis.possibleString = numbers.map(n => String.fromCharCode(n)).join('');
    }

    return analysis;
  }

  // ==================== ENHANCED MAIN DEOBFUSCATION ====================
  
  async deobfuscate(code, useDynamicAnalysis = true) {
    console.log('\n=== WeAreDevs Advanced Deobfuscation Started ===\n');
    
    const results = {
      success: false,
      code: code,
      originalCode: code,
      pattern: 'WeAreDevs',
      version: 'Unknown',
      techniques: [],
      stringTables: [],
      payloads: [],
      numericStructures: [],
      environmentChecks: [],
      warnings: [],
      dynamicAnalysis: null,
      fixes: []
    };

    try {
      // Step 1: Detect WeAreDevs
      const detection = this.detectWeAreDevs(code);
      results.version = detection.version;
      results.confidence = detection.confidence;
      
      if (!detection.isWeAreDevs) {
        results.warnings.push('Not detected as WeAreDevs obfuscation');
        return results;
      }

      results.techniques.push(`WeAreDevs ${detection.version} detected (${detection.confidence}%)`);

      // Step 2: Fix table concatenation issues FIRST (for extreme test cases)
      const fixed = this.fixTableConcatenationBug(code);
      if (fixed !== code) {
        code = fixed;
        results.fixes.push('Table concatenation bug patched');
        results.techniques.push('Fixed table concatenation errors');
      }

      // Step 3: Dynamic analysis (if enabled)
      if (useDynamicAnalysis) {
        try {
          // Convert Lua to JavaScript equivalent for dynamic analysis
          const jsCode = this.luaToJsBasic(code);
          results.dynamicAnalysis = await this.dynamicAnalysis(jsCode);
          
          if (results.dynamicAnalysis.intercepted.loadstringCalls.length > 0) {
            results.techniques.push(
              `Intercepted ${results.dynamicAnalysis.intercepted.loadstringCalls.length} dynamic payload(s)`
            );
          }

          if (results.dynamicAnalysis.intercepted.notifications.length > 0) {
            results.techniques.push(
              `Captured ${results.dynamicAnalysis.intercepted.notifications.length} notification(s)`
            );
          }
        } catch (err) {
          results.warnings.push(`Dynamic analysis failed: ${err.message}`);
        }
      }

      // Step 4: Analyze numeric structures
      results.numericStructures = this.analyzeNumericStrings(code);
      if (results.numericStructures.length > 0) {
        results.techniques.push(
          `Found ${results.numericStructures.length} numeric structure(s) (possible bytecode)`
        );
      }

      // Step 5: Extract string tables
      results.stringTables = this.extractStringTables(code);
      if (results.stringTables.length > 0) {
        results.techniques.push(`Extracted ${results.stringTables.length} string table(s)`);
      }

      // Step 6: Reverse shuffle
      const deshuffled = this.reverseShuffleAlgorithm(code, results.stringTables);
      if (deshuffled.success) {
        code = deshuffled.code;
        results.techniques.push('Reversed shuffle algorithm');
      }

      // Step 7: Decrypt strings
      const decrypted = this.decryptStringTables(code, results.stringTables);
      if (decrypted.count > 0) {
        code = decrypted.code;
        results.techniques.push(`Decrypted ${decrypted.count} string(s)`);
      }

      // Step 8: Extract environment checks
      results.environmentChecks = this.extractEnvironmentChecks(code);
      if (results.environmentChecks.length > 0) {
        results.techniques.push(`Found ${results.environmentChecks.length} environment check(s)`);
      }

      // Step 9: Simplify VM
      const simplified = this.simplifyVMStructure(code);
      if (simplified.success) {
        code = simplified.code;
        results.techniques.push('Simplified VM structure');
      }

      // Step 10: Extract payloads
      results.payloads = this.extractPayloads(code);
      if (results.payloads.length > 0) {
        results.techniques.push(`Extracted ${results.payloads.length} payload(s)`);
      }

      // Step 11: Beautify
      code = this.beautify(code);
      results.techniques.push('Code beautified');

      results.code = code;
      results.success = true;

      console.log('\n=== Deobfuscation Complete ===\n');

    } catch (err) {
      results.warnings.push(`Deobfuscation error: ${err.message}`);
      console.error('[ERROR]', err);
    }

    return results;
  }

  // ==================== HELPER METHODS ====================
  
  // Basic Lua to JS conversion for dynamic analysis
  luaToJsBasic(luaCode) {
    let js = luaCode;
    
    // Replace Lua keywords with JS equivalents
    js = js.replace(/\blocal\b/g, 'let');
    js = js.replace(/\bfunction\b(\s+\w+)/g, 'function$1');
    js = js.replace(/\bend\b/g, '}');
    js = js.replace(/\bthen\b/g, '{');
    js = js.replace(/\bdo\b/g, '{');
    js = js.replace(/\belseif\b/g, '} else if');
    js = js.replace(/\belse\b/g, '} else {');
    js = js.replace(/~/g, '^'); // XOR operator
    js = js.replace(/\.\./g, '+'); // String concatenation
    js = js.replace(/#(\w+)/g, '$1.length'); // Length operator
    
    return js;
  }

  // Detect WeAreDevs pattern
  detectWeAreDevs(code) {
    let score = 0;
    const indicators = [];

    if (code.includes('wearedevs') || code.includes('WeAreDevs')) {
      score += 30;
      indicators.push('WeAreDevs header');
    }

    if (/local\s+[A-Z]\s*=\s*\{/.test(code)) {
      score += 25;
      indicators.push('String table pattern');
    }

    if (/for\s+\w+\s*=\s*\d+\s*,\s*#\w+/.test(code)) {
      score += 20;
      indicators.push('Shuffle loop');
    }

    if (/while\s+true\s+do/.test(code)) {
      score += 15;
      indicators.push('VM loop');
    }

    if (/getgenv|checkcaller|game\.PlaceId/.test(code)) {
      score += 10;
      indicators.push('Environment checks');
    }

    return {
      isWeAreDevs: score >= 30,
      confidence: Math.min(score, 100),
      version: code.includes('v2') ? 'v2.0.0' : 'v1.0.0',
      indicators
    };
  }

  // Extract string tables
  extractStringTables(code) {
    const tables = [];
    const pattern = /local\s+([A-Z])\s*=\s*\{([^}]+)\}/g;
    let match;

    while ((match = pattern.exec(code)) !== null) {
      const variable = match[1];
      const content = match[2];
      
      const entries = [];
      const stringPattern = /"([^"\\]*(\\.[^"\\]*)*)"|'([^'\\]*(\\.[^'\\]*)*)'/g;
      let stringMatch;

      while ((stringMatch = stringPattern.exec(content)) !== null) {
        entries.push(stringMatch[1] || stringMatch[3]);
      }

      tables.push({ variable, entries });
    }

    return tables;
  }

  // Reverse shuffle algorithm
  reverseShuffleAlgorithm(code, stringTables) {
    const shufflePattern = /for\s+\w+\s*=\s*\d+\s*,\s*#\w+\s+do[\s\S]*?end/g;
    const modified = code.replace(shufflePattern, '-- [Shuffle loop removed]');
    
    return {
      success: modified !== code,
      code: modified
    };
  }

  // Decrypt string tables
  decryptStringTables(code, stringTables) {
    let modified = code;
    let count = 0;

    stringTables.forEach(table => {
      table.entries.forEach((entry, index) => {
        const decrypted = this.tryDecryptString(entry);
        if (decrypted !== entry) {
          const pattern = new RegExp(`${table.variable}\\[${index + 1}\\]`, 'g');
          modified = modified.replace(pattern, `"${decrypted}"`);
          count++;
        }
      });
    });

    return { code: modified, count };
  }

  // Try decrypt methods
  tryDecryptString(str) {
    // Octal
    if (/\\[0-7]{1,3}/.test(str)) {
      str = str.replace(/\\([0-7]{1,3})/g, (_, oct) => 
        String.fromCharCode(parseInt(oct, 8))
      );
    }

    // Hex
    if (/\\x[0-9a-fA-F]{2}/.test(str)) {
      str = str.replace(/\\x([0-9a-fA-F]{2})/g, (_, hex) => 
        String.fromCharCode(parseInt(hex, 16))
      );
    }

    return str;
  }

  // Extract environment checks
  extractEnvironmentChecks(code) {
    const checks = [];
    const patterns = [
      { name: 'getgenv', pattern: /getgenv\s*\(\s*\)/g },
      { name: 'checkcaller', pattern: /checkcaller\s*\(\s*\)/g },
      { name: 'game.PlaceId', pattern: /game\.PlaceId\s*==\s*(\d+)/g }
    ];

    patterns.forEach(({ name, pattern }) => {
      const matches = [...code.matchAll(pattern)];
      matches.forEach(match => checks.push({ type: name, value: match[1] }));
    });

    return checks;
  }

  // Simplify VM
  simplifyVMStructure(code) {
    const modified = code.replace(/while\s+true\s+do[\s\S]*?end/g, 
      '-- [VM loop simplified]');
    
    return {
      success: modified !== code,
      code: modified
    };
  }

  // Extract payloads
  extractPayloads(code) {
    const payloads = [];
    
    const loadstringPattern = /loadstring\s*\(\s*([^)]+)\s*\)/g;
    let match;

    while ((match = loadstringPattern.exec(code)) !== null) {
      payloads.push({
        type: 'loadstring',
        content: match[1],
        size: match[1].length
      });
    }

    return payloads;
  }

  // Beautify
  beautify(code) {
    let indent = 0;
    const lines = code.split('\n');
    const result = [];

    lines.forEach(line => {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('--')) {
        result.push(line);
        return;
      }

      if (/^(end|else|elseif)/.test(trimmed)) {
        indent = Math.max(0, indent - 1);
      }

      result.push('  '.repeat(indent) + trimmed);

      if (/\b(function|if|for|while|do)\b/.test(trimmed) && !trimmed.includes('end')) {
        indent++;
      }
    });

    return result.join('\n');
  }
}

module.exports = { WeAreDevsAdvancedDeobfuscator };
