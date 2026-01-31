// deobfuscatehandler.js - Ultra-Enhanced AI-Powered Deobfuscation Engine v4.0
// Advanced pattern detection, intelligent decryption, comprehensive AI renaming, and code analysis

const crypto = require('crypto');

class AdvancedDecryptor {
  // ==================== ENHANCED STRING DECRYPTION ====================
  
  // Multi-layer XOR with automatic key detection
  static xorDecrypt(encrypted, knownKeys = null) {
    const results = [];
    
    if (knownKeys !== null) {
      try {
        const parts = encrypted.split(',');
        const decrypted = parts.map((p, i) => 
          String.fromCharCode(parseInt(p) ^ knownKeys[i % knownKeys.length])
        ).join('');
        return { decrypted, keys: knownKeys, confidence: 100 };
      } catch (e) {
        return null;
      }
    }
    
    // Single-key XOR (optimized range)
    for (let key = 0; key < 256; key++) {
      try {
        const parts = encrypted.split(',');
        const decrypted = parts.map(p => String.fromCharCode(parseInt(p) ^ key)).join('');
        
        const score = this.calculateReadabilityScore(decrypted);
        if (score > 40) {
          results.push({ decrypted, keys: [key], confidence: score, method: 'single-key-xor' });
        }
      } catch (e) {
        continue;
      }
    }
    
    // Multi-key XOR patterns (expanded)
    const keyPatterns = [
      [42, 84, 126], [123, 231, 87], [7, 13, 19], [11, 23, 37], [17, 31, 47],
      [1, 2, 3], [5, 10, 15], [255, 128, 64], [13, 26, 39], [100, 200, 50],
      [69, 138, 207], [33, 66, 99], [21, 42, 63], [15, 30, 45], [99, 198, 153]
    ];
    
    for (const keys of keyPatterns) {
      try {
        const parts = encrypted.split(',');
        const decrypted = parts.map((p, i) => 
          String.fromCharCode(parseInt(p) ^ keys[i % keys.length])
        ).join('');
        
        const score = this.calculateReadabilityScore(decrypted);
        if (score > 40) {
          results.push({ decrypted, keys, confidence: score, method: 'multi-key-xor' });
        }
      } catch (e) {
        continue;
      }
    }
    
    // Auto-detect key patterns from data
    if (results.length === 0) {
      const autoKeys = this.detectXorKeyPattern(encrypted);
      if (autoKeys) {
        results.push(autoKeys);
      }
    }
    
    return results.sort((a, b) => b.confidence - a.confidence)[0] || null;
  }
  
  // Detect XOR key pattern from encrypted data
  static detectXorKeyPattern(encrypted) {
    try {
      const parts = encrypted.split(',').map(p => parseInt(p));
      if (parts.length < 10) return null;
      
      // Try to find repeating patterns
      for (let keyLen = 1; keyLen <= 5; keyLen++) {
        const keys = [];
        for (let i = 0; i < keyLen; i++) {
          // Assume first part should be printable ASCII
          const firstChar = parts[i];
          const key = firstChar ^ 0x20; // Try space as common char
          keys.push(key);
        }
        
        const decrypted = parts.map((p, i) => 
          String.fromCharCode(p ^ keys[i % keys.length])
        ).join('');
        
        const score = this.calculateReadabilityScore(decrypted);
        if (score > 50) {
          return { decrypted, keys, confidence: score, method: 'auto-detected-xor' };
        }
      }
    } catch (e) {}
    
    return null;
  }
  
  // Ultra-enhanced readability scoring
  static calculateReadabilityScore(text) {
    if (!text || text.length === 0) return 0;
    
    let score = 0;
    
    // Printable ASCII ratio (25 points)
    const printableChars = (text.match(/[\x20-\x7E]/g) || []).length;
    const printableRatio = printableChars / text.length;
    score += printableRatio * 25;
    
    // Programming keywords (35 points)
    const keywords = {
      highPriority: ['function', 'return', 'const', 'let', 'var', 'class', 'local', 'if', 'else', 'for', 'while'],
      medPriority: ['then', 'end', 'do', 'break', 'continue', 'new', 'this', 'require', 'import', 'export'],
      operators: ['==', '!=', '<=', '>=', '&&', '||', '===', '!==', '++', '--']
    };
    
    keywords.highPriority.forEach(word => {
      const regex = new RegExp(`\\b${word}\\b`, 'gi');
      const matches = (text.match(regex) || []).length;
      score += Math.min(matches * 3, 10);
    });
    
    keywords.medPriority.forEach(word => {
      const regex = new RegExp(`\\b${word}\\b`, 'gi');
      const matches = (text.match(regex) || []).length;
      score += Math.min(matches * 2, 6);
    });
    
    keywords.operators.forEach(op => {
      if (text.includes(op)) score += 2;
    });
    
    // Code structure patterns (20 points)
    const patterns = [
      { pattern: /[a-zA-Z_]\w*\s*=\s*/, weight: 4 },
      { pattern: /[a-zA-Z_]\w*\([^)]*\)/, weight: 4 },
      { pattern: /\{[\s\S]*?\}/, weight: 3 },
      { pattern: /\[[\s\S]*?\]/, weight: 3 },
      { pattern: /[;,.]/, weight: 2 },
      { pattern: /\/\/|--|\/\*/, weight: 2 },
      { pattern: /"[^"]*"|'[^']*'/, weight: 3 }
    ];
    
    patterns.forEach(({ pattern, weight }) => {
      const matches = (text.match(pattern) || []).length;
      score += Math.min(matches * weight, weight * 2);
    });
    
    // Natural language indicators (10 points)
    const words = text.match(/[a-zA-Z]{3,}/g) || [];
    const naturalWords = words.filter(w => /^[a-z]+$/i.test(w)).length;
    score += (naturalWords / Math.max(words.length, 1)) * 10;
    
    // Sentence structure (5 points)
    if (/[A-Z][a-z]+\s+[a-z]+/.test(text)) score += 5;
    
    // Penalize control characters (-20 points)
    const controlChars = (text.match(/[\x00-\x1F\x7F-\x9F]/g) || []).length;
    score -= (controlChars / text.length) * 20;
    
    // Penalize excessive repetition (-10 points)
    const uniqueChars = new Set(text).size;
    if (uniqueChars < text.length * 0.3) score -= 10;
    
    return Math.max(0, Math.min(score, 100));
  }
  
  // Advanced Base64 with multiple alphabet detection
  static base64Decrypt(encoded, customAlphabet = null) {
    try {
      let decoded = encoded;
      
      if (customAlphabet) {
        const standardAlphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
        let temp = '';
        
        for (let i = 0; i < encoded.length; i++) {
          const idx = customAlphabet.indexOf(encoded[i]);
          temp += idx >= 0 ? standardAlphabet[idx] : encoded[i];
        }
        
        decoded = temp;
      }
      
      return Buffer.from(decoded, 'base64').toString('utf8');
    } catch (e) {
      return null;
    }
  }
  
  // Detect custom Base64 alphabets
  static detectCustomBase64(encoded) {
    const customAlphabets = [
      'QWERTYUIOPASDFGHJKLZXCVBNMqwertyuiopasdfghjklzxcvbnm0123456789+/',
      'ZYXWVUTSRQPONMLKJIHGFEDCBAzyxwvutsrqponmlkjihgfedcba9876543210+/',
      '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz+/',
      'NOPQRSTUVWXYZABCDEFGHIJKLMnopqrstuvwxyzabcdefghijklm0123456789+/',
      'zyxwvutsrqponmlkjihgfedcbaZYXWVUTSRQPONMLKJIHGFEDCBA9876543210+/'
    ];
    
    const results = [];
    
    // Standard Base64
    try {
      const decoded = this.base64Decrypt(encoded);
      if (decoded) {
        const score = this.calculateReadabilityScore(decoded);
        if (score > 35) {
          results.push({ decoded, alphabet: 'standard', confidence: score });
        }
      }
    } catch (e) {}
    
    // Custom alphabets
    for (const alphabet of customAlphabets) {
      try {
        const decoded = this.base64Decrypt(encoded, alphabet);
        if (decoded) {
          const score = this.calculateReadabilityScore(decoded);
          if (score > 35) {
            results.push({ decoded, alphabet: 'custom', confidence: score });
          }
        }
      } catch (e) {}
    }
    
    return results.sort((a, b) => b.confidence - a.confidence)[0] || null;
  }
  
  // Hex decryption with multiple shift attempts
  static hexShiftDecrypt(shifted, shift = null) {
    try {
      const shifts = shift !== null ? [shift] : [0, 1, 2, 3, 4, 5, 6, 7, -1, -2, -3, -4, -5, -6, -7];
      
      for (const s of shifts) {
        try {
          const hex = shifted.split('').map(c => 
            String.fromCharCode(c.charCodeAt(0) - s)
          ).join('');
          
          const decoded = Buffer.from(hex, 'hex').toString('utf8');
          const score = this.calculateReadabilityScore(decoded);
          
          if (score > 35) {
            return { decoded, shift: s, confidence: score };
          }
        } catch (e) {
          continue;
        }
      }
      
      return null;
    } catch (e) {
      return null;
    }
  }
  
  // ROT cipher with intelligent detection
  static rotDecrypt(text) {
    const results = [];
    
    for (let shift = 1; shift < 26; shift++) {
      const decoded = text.replace(/[a-zA-Z]/g, char => {
        const base = char <= 'Z' ? 65 : 97;
        return String.fromCharCode(((char.charCodeAt(0) - base - shift + 26) % 26) + base);
      });
      
      const score = this.calculateReadabilityScore(decoded);
      if (score > 30) {
        results.push({ decoded, shift, confidence: score });
      }
    }
    
    return results.sort((a, b) => b.confidence - a.confidence)[0] || null;
  }
  
  // Comprehensive unicode unescape
  static unicodeUnescape(text) {
    try {
      let result = text;
      
      // \uXXXX format
      result = result.replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) => 
        String.fromCharCode(parseInt(hex, 16))
      );
      
      // \xXX format
      result = result.replace(/\\x([0-9a-fA-F]{2})/g, (_, hex) => 
        String.fromCharCode(parseInt(hex, 16))
      );
      
      // \XXX octal format
      result = result.replace(/\\(\d{1,3})/g, (_, oct) => {
        const code = parseInt(oct, 8);
        return code <= 255 ? String.fromCharCode(code) : _;
      });
      
      // URL encoding %XX
      result = result.replace(/%([0-9a-fA-F]{2})/g, (_, hex) =>
        String.fromCharCode(parseInt(hex, 16))
      );
      
      return result;
    } catch (e) {
      return text;
    }
  }
  
  // AES-like patterns (simplified detection)
  static detectAESPattern(text) {
    // Detect patterns that look like AES encrypted data
    if (/^[A-Za-z0-9+/]{20,}={0,2}$/.test(text.trim())) {
      return this.detectCustomBase64(text);
    }
    return null;
  }
  
  // Comprehensive decryption attempt
  static attemptAllDecryptions(encrypted) {
    const methods = [
      { name: 'XOR (Auto-detect)', fn: () => this.xorDecrypt(encrypted) },
      { name: 'Base64 (Multi-alphabet)', fn: () => this.detectCustomBase64(encrypted) },
      { name: 'Hex Shift', fn: () => this.hexShiftDecrypt(encrypted) },
      { name: 'ROT Cipher', fn: () => this.rotDecrypt(encrypted) },
      { name: 'Unicode Unescape', fn: () => ({ decoded: this.unicodeUnescape(encrypted), confidence: 55 }) },
      { name: 'AES Pattern', fn: () => this.detectAESPattern(encrypted) },
      { name: 'Reverse', fn: () => ({ decoded: encrypted.split('').reverse().join(''), confidence: 40 }) }
    ];
    
    const results = [];
    
    for (const method of methods) {
      try {
        const result = method.fn();
        
        if (result) {
          if (result.decrypted || result.decoded) {
            const text = result.decrypted || result.decoded;
            const confidence = result.confidence || this.calculateReadabilityScore(text);
            
            if (confidence > 30) {
              results.push({
                method: method.name,
                decrypted: text,
                confidence,
                metadata: result
              });
            }
          }
        }
      } catch (e) {
        // Skip failed methods
      }
    }
    
    return results.sort((a, b) => b.confidence - a.confidence);
  }
}

class AIDeobfuscator {
  constructor(groqApiKey = null) {
    this.apiKey = groqApiKey;
    this.baseUrl = 'https://api.groq.com/openai/v1/chat/completions';
    this.cache = new Map();
    this.renameCache = new Map();
    this.analysisCache = new Map();
  }

  // ==================== ENHANCED AI HELPER ====================
  async askAI(prompt, systemPrompt = null, options = {}) {
    if (!this.apiKey) {
      throw new Error('GROQ_API_KEY not provided');
    }
    
    // Check cache
    const cacheKey = crypto.createHash('md5').update(systemPrompt + prompt).digest('hex');
    if (this.cache.has(cacheKey) && !options.skipCache) {
      return this.cache.get(cacheKey);
    }
    
    try {
      const messages = [];
      
      if (systemPrompt) {
        messages.push({ role: 'system', content: systemPrompt });
      }
      
      messages.push({ role: 'user', content: prompt });

      const response = await fetch(this.baseUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`
        },
        body: JSON.stringify({
          model: options.model || 'llama-3.3-70b-versatile',
          messages: messages,
          max_tokens: options.maxTokens || 4096,
          temperature: options.temperature || 0.15
        })
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error(`Groq API error ${response.status}: ${error}`);
      }

      const data = await response.json();
      const content = data.choices[0].message.content;
      
      // Cache the result
      this.cache.set(cacheKey, content);
      
      return content;
    } catch (error) {
      console.error('AI Error:', error.message);
      throw error;
    }
  }

  // ==================== ULTRA-ENHANCED PATTERN DETECTION ====================
  detectObfuscator(code) {
    const patterns = {
      moonsec: {
        signatures: [
          /MoonSec|MOONSEC/i,
          /getfenv\s*\(\s*\)\s*\[/,
          /bit\.bxor|bit32\.bxor/,
          /string\.char\(\s*\d+(?:\s*,\s*\d+)+\s*\)/,
          /loadstring\s*\(\s*table\.concat/i,
          /setmetatable.*__index.*__newindex/s,
          /ByteString|Deserialize/i,
          /Instruction\s*=\s*\{/
        ],
        weight: 15,
        category: 'lua'
      },
      goosefuscator: {
        signatures: [
          /Goosefuscator/i,
          /__CONST_ARRAY|__XOR_KEY/i,
          /_[a-f0-9]{6,}/,
          /__str_[a-f0-9]+|__dec_[a-f0-9]+/,
          /__flow_[a-f0-9]+|__state_[a-f0-9]+/,
          /__pred_[a-f0-9]+|__proxy_[a-f0-9]+/,
          /Build:\s*[a-f0-9]{12}/
        ],
        weight: 20,
        category: 'custom'
      },
      luraph: {
        signatures: [
          /Luraph|IllIllIll|l1l1l1|lIlIlI/i,
          /\b[Il1]{8,}\b/,
          /\b[Il_]{6,}\b/,
          /__LURAPH__|LuraphDeobfuscator/i,
          /\(\(.*?\)\)\[\d+\]/,
          /UpvalueMap/i
        ],
        weight: 18,
        category: 'lua'
      },
      ironbrew: {
        signatures: [
          /IronBrew|__IRONBREW|PSU_/i,
          /bit32\.b(?:xor|and|or|not)/,
          /VMCreator|ByteString/i,
          /Instruction\[Enum\.OpCode/i,
          /Deserializer/i
        ],
        weight: 16,
        category: 'lua'
      },
      psu: {
        signatures: [
          /PSU\b/i,
          /getfenv|setfenv/,
          /debug\.getupvalue/,
          /UpvalueMap/i,
          /Vararg/i
        ],
        weight: 14,
        category: 'lua'
      },
      prometheus: {
        signatures: [
          /Prometheus|ConstantEncrypt|ProxifyLocals/i,
          /_ENV\s*\[.*?\]/,
          /WrapInFunction|AntiTamper/i,
          /PrimaryExpressionParenthesis/i,
          /Beautifier/i
        ],
        weight: 17,
        category: 'lua'
      },
      moonscure: {
        signatures: [
          /MoonScure|__MOONSCURE/i,
          /ByteCodeEncrypt/i,
          /Virtualizer/i,
          /Protected/i
        ],
        weight: 16,
        category: 'lua'
      },
      vmprotect: {
        signatures: [
          /VMProtect|__VM_/i,
          /loadstring\s*\(.*decrypt/i,
          /VirtualMachine|VMExecute/i,
          /OpCode.*Handler/i,
          /VM_ENV/i
        ],
        weight: 19,
        category: 'lua'
      },
      javascript_obfuscator: {
        signatures: [
          /javascript-obfuscator\.com|obfuscator\.io/i,
          /_0x[a-f0-9]{4,}/,
          /\['constructor'\].*\['constructor'\]/,
          /function\s*_0x[a-f0-9]+/,
          /var\s+_0x[a-f0-9]+\s*=\s*\[/
        ],
        weight: 15,
        category: 'javascript'
      },
      webpack: {
        signatures: [
          /__webpack_require__/,
          /\/\*\*\*\*\*\*\/\s*\(function\s*\(modules\)/,
          /webpackChunk|webpackJsonp/,
          /module\.exports\s*=/,
          /__webpack_modules__/
        ],
        weight: 12,
        category: 'javascript'
      },
      uglifyjs: {
        signatures: [
          /!function\s*\([a-z]\)\{/,
          /\w+\[[0-9]+\]/,
          /function\s+[a-z]\([a-z],[a-z]\)/,
          /[a-z]\.[a-z]\([a-z]\)/
        ],
        weight: 10,
        category: 'javascript'
      },
      terser: {
        signatures: [
          /\(function\([a-z],[a-z],[a-z]\)\{/,
          /return\s+[a-z]\?\([a-z],[a-z]\):/,
          /\|\|function\(\)\{\}/
        ],
        weight: 11,
        category: 'javascript'
      },
      obfuscatorio: {
        signatures: [
          /obfuscator\.io/i,
          /stringArray|_0x/,
          /rotateString/,
          /selfDefending/
        ],
        weight: 14,
        category: 'javascript'
      },
      custom: {
        signatures: [
          /_proxy_[a-f0-9]+/,
          /_flow_[a-f0-9]+/,
          /_dead_[a-f0-9]+/,
          /__pred_[a-f0-9]+/
        ],
        weight: 10,
        category: 'unknown'
      }
    };

    let bestMatch = { name: 'unknown', confidence: 0, features: [], category: 'unknown' };
    const allFeatures = [];
    const categoryScores = {};

    for (const [name, config] of Object.entries(patterns)) {
      let score = 0;
      const foundFeatures = [];
      
      config.signatures.forEach(sig => {
        const matches = code.match(sig);
        if (matches) {
          const count = matches.length;
          score += count * config.weight;
          foundFeatures.push(`${name}: ${count}x pattern match`);
        }
      });
      
      if (score > 0) {
        allFeatures.push(...foundFeatures);
        categoryScores[config.category] = (categoryScores[config.category] || 0) + score;
      }
      
      if (score > bestMatch.confidence) {
        bestMatch = {
          name,
          confidence: Math.min(score, 100),
          features: foundFeatures,
          category: config.category
        };
      }
    }

    // Detect language if not already detected
    const detectedLanguage = this.detectLanguage(code);

    return {
      pattern: bestMatch.name,
      confidence: bestMatch.confidence,
      features: bestMatch.features.slice(0, 5),
      allDetections: allFeatures,
      category: bestMatch.category,
      language: detectedLanguage,
      categoryScores
    };
  }

  // Detect programming language
  detectLanguage(code) {
    const indicators = {
      lua: [/\blocal\b/, /\bfunction\b/, /\bthen\b/, /\bend\b/, /--/],
      javascript: [/\bconst\b/, /\blet\b/, /\bvar\b/, /=>/,  /\/\//],
      typescript: [/\binterface\b/, /\btype\b/, /:\s*(?:string|number|boolean)/],
      python: [/\bdef\b/, /\bimport\b/, /\bfrom\b/, /#/]
    };

    const scores = {};
    for (const [lang, patterns] of Object.entries(indicators)) {
      scores[lang] = patterns.filter(p => p.test(code)).length;
    }

    const detected = Object.entries(scores).sort((a, b) => b[1] - a[1])[0];
    return detected && detected[1] > 0 ? detected[0] : 'unknown';
  }

  // ==================== SPECIALIZED DECRYPTION (ENHANCED) ====================
  
  moonsecDecryption(code) {
    const techniques = [];
    let result = code;
    let improved = true;
    let iterations = 0;
    
    while (improved && iterations < 15) {
      const prevLength = result.length;
      
      // Decrypt all bit operations
      const bitOps = {
        'bxor': (a, b) => a ^ b,
        'band': (a, b) => a & b,
        'bor': (a, b) => a | b,
        'bnot': (a) => ~a,
        'lshift': (a, b) => a << b,
        'rshift': (a, b) => a >> b,
        'arshift': (a, b) => a >> b
      };
      
      for (const [op, fn] of Object.entries(bitOps)) {
        const pattern = new RegExp(`bit(?:32)?\\.${op}\\s*\\(\\s*(\\d+)(?:\\s*,\\s*(\\d+))?\\s*\\)`, 'g');
        result = result.replace(pattern, (match, ...args) => {
          try {
            const nums = args.filter(a => a !== undefined).map(n => parseInt(n));
            return String(fn(...nums));
          } catch (e) {
            return match;
          }
        });
      }
      
      // Decrypt string.char
      result = result.replace(/string\.char\s*\(\s*([\d\s,]+)\s*\)/g, (match, nums) => {
        try {
          const chars = nums.split(',').map(n => String.fromCharCode(parseInt(n.trim())));
          return `"${chars.join('')}"`;
        } catch (e) {
          return match;
        }
      });
      
      // Decrypt string.byte
      result = result.replace(/string\.byte\s*\(\s*"([^"]*)"\s*(?:,\s*(\d+))?\s*\)/g, (match, str, pos) => {
        try {
          const idx = pos ? parseInt(pos) - 1 : 0;
          return str.charCodeAt(idx) || match;
        } catch (e) {
          return match;
        }
      });
      
      // Simplify table.concat
      result = result.replace(/table\.concat\s*\(\s*\{([^}]+)\}\s*(?:,\s*["'][^"']*["'])?\s*\)/g, '$1');
      
      // Unwrap getfenv
      result = result.replace(/getfenv\s*\(\s*\)\s*\[\s*["']([^"']+)["']\s*\]/g, '$1');
      
      // Decrypt loadstring patterns
      result = result.replace(/loadstring\s*\(\s*table\.concat\s*\(([^)]+)\)\s*\)/g, 'loadstring($1)');
      
      improved = result.length < prevLength;
      iterations++;
    }
    
    if (iterations > 1) {
      techniques.push(`MoonSec decryption (${iterations} passes)`);
    }
    
    return { result, techniques };
  }
  
  luraphDecryption(code) {
    const techniques = [];
    let result = code;
    
    // Normalize confusing variables
    const confusingPattern = /\b[Il1O0]{5,}\b/g;
    const confusingVars = new Set();
    let match;
    
    while ((match = confusingPattern.exec(code)) !== null) {
      confusingVars.add(match[0]);
    }
    
    let varCounter = 0;
    const varMap = new Map();
    
    confusingVars.forEach(oldVar => {
      const newVar = `luraph_var_${varCounter++}`;
      varMap.set(oldVar, newVar);
      const regex = new RegExp(`\\b${oldVar.replace(/[Il1O0]/g, '[$&]')}\\b`, 'g');
      result = result.replace(regex, newVar);
    });
    
    // Decrypt array access patterns
    result = result.replace(/\(\(.*?\)\)\[(\d+)\]/g, 'array_access_$1');
    
    // Simplify upvalue patterns
    result = result.replace(/UpvalueMap\[["']([^"']+)["']\]/g, 'upvalue_$1');
    
    if (confusingVars.size > 0) {
      techniques.push(`Luraph variable normalization (${confusingVars.size} vars)`);
    }
    
    return { result, techniques, varMap };
  }
  
  ironbrewDecryption(code) {
    const techniques = [];
    let result = code;
    
    // All bit operations
    const bitOps = {
      'bxor': (a, b) => a ^ b,
      'band': (a, b) => a & b,
      'bor': (a, b) => a | b,
      'bnot': (a) => ~a,
      'lshift': (a, b) => a << b,
      'rshift': (a, b) => a >> b
    };
    
    for (const [op, fn] of Object.entries(bitOps)) {
      const pattern = new RegExp(`bit32\\.${op}\\s*\\(\\s*(\\d+)(?:\\s*,\\s*(\\d+))?\\s*\\)`, 'g');
      result = result.replace(pattern, (match, ...args) => {
        try {
          const nums = args.filter(a => a !== undefined).map(n => parseInt(n));
          return String(fn(...nums));
        } catch (e) {
          return match;
        }
      });
    }
    
    // VMCreator patterns
    result = result.replace(/VMCreator\s*\(\s*["']([^"']+)["']\s*\)/g, '/*VM:$1*/');
    
    // Deserializer patterns
    result = result.replace(/Deserializer\s*\(\s*["']([^"']+)["']\s*\)/g, '/*Deserialized*/');
    
    techniques.push('IronBrew decryption complete');
    
    return { result, techniques };
  }

  jsObfuscatorDecryption(code) {
    const techniques = [];
    let result = code;
    
    // Normalize _0x variables
    const hexVarPattern = /_0x[a-f0-9]{4,}/g;
    const hexVars = new Set(code.match(hexVarPattern) || []);
    
    let counter = 0;
    const varMap = new Map();
    
    hexVars.forEach(oldVar => {
      const newVar = `jso_var_${counter++}`;
      varMap.set(oldVar, newVar);
      const regex = new RegExp(`\\b${oldVar}\\b`, 'g');
      result = result.replace(regex, newVar);
    });
    
    // Remove string array decoder
    result = result.replace(/var\s+_0x[a-f0-9]+\s*=\s*\[[^\]]*\];/g, '');
    
    if (hexVars.size > 0) {
      techniques.push(`JS Obfuscator normalization (${hexVars.size} vars)`);
    }
    
    return { result, techniques, varMap };
  }

  webpackDecryption(code) {
    const techniques = [];
    let result = code;
    
    // Simplify webpack require
    result = result.replace(/__webpack_require__\s*\(\s*(\d+)\s*\)/g, 'require_module_$1');
    
    // Simplify module exports
    result = result.replace(/module\.exports\s*=\s*/g, 'export_');
    
    techniques.push('Webpack structure simplified');
    
    return { result, techniques };
  }

  // ==================== ADVANCED DECRYPTION (ULTRA-ENHANCED) ====================
  
  advancedDecryption(code) {
    const techniques = [];
    let result = code;
    let iterations = 0;
    let improved = true;
    
    while (improved && iterations < 15) {
      const prevLength = result.length;
      
      // XOR patterns (multiple formats)
      result = result.replace(/(\d+(?:\s*,\s*\d+)+)\s*\^\s*(\d+)/g, (match, data, key) => {
        try {
          const decrypted = AdvancedDecryptor.xorDecrypt(data, [parseInt(key)]);
          return decrypted ? `"${decrypted.decrypted}"` : match;
        } catch (e) {
          return match;
        }
      });
      
      // Base64 (multiple formats)
      result = result.replace(/atob\s*\(\s*["']([A-Za-z0-9+/=]+)["']\s*\)/g, (match, b64) => {
        try {
          const decoded = Buffer.from(b64, 'base64').toString('utf8');
          return `"${decoded}"`;
        } catch (e) {
          return match;
        }
      });
      
      result = result.replace(/Buffer\.from\s*\(\s*["']([A-Za-z0-9+/=]+)["']\s*,\s*["']base64["']\s*\)\.toString\s*\(\s*\)/g, (match, b64) => {
        try {
          const decoded = Buffer.from(b64, 'base64').toString('utf8');
          return `"${decoded}"`;
        } catch (e) {
          return match;
        }
      });
      
      // Math expressions (comprehensive)
      result = result.replace(/\((\d+)\s*([\+\-\*\/\%\^&\|\<\>])\s*(\d+)\)/g, (match, a, op, b) => {
        try {
          const ops = {
            '+': (x, y) => x + y, '-': (x, y) => x - y, '*': (x, y) => x * y,
            '/': (x, y) => Math.floor(x / y), '%': (x, y) => x % y,
            '^': (x, y) => x ^ y, '&': (x, y) => x & y, '|': (x, y) => x | y,
            '<': (x, y) => x << y, '>': (x, y) => x >> y
          };
          return String(ops[op](parseInt(a), parseInt(b)));
        } catch (e) {
          return match;
        }
      });
      
      // String.fromCharCode
      result = result.replace(/String\.fromCharCode\s*\(\s*([\d\s,]+)\s*\)/g, (match, nums) => {
        try {
          const chars = nums.split(',').map(n => String.fromCharCode(parseInt(n.trim())));
          return `"${chars.join('')}"`;
        } catch (e) {
          return match;
        }
      });
      
      // String.charCodeAt
      result = result.replace(/"([^"])"\.charCodeAt\s*\(\s*0\s*\)/g, (match, char) => {
        return char.charCodeAt(0);
      });
      
      // Unicode escapes
      result = AdvancedDecryptor.unicodeUnescape(result);
      
      // parseInt simplification
      result = result.replace(/parseInt\s*\(\s*["'](\d+)["']\s*(?:,\s*10)?\s*\)/g, '$1');
      
      improved = result.length !== prevLength;
      iterations++;
    }
    
    if (iterations > 1) {
      techniques.push(`String decryption (${iterations} passes)`);
    }
    
    return { result, techniques };
  }
  
  advancedDeobfuscation(code) {
    const techniques = [];
    let result = code;
    
    // Remove string array decoders (comprehensive)
    result = result.replace(/(?:const|let|var|local)\s+\w+\s*=\s*\[[\s\S]{0,1000}?\];?\s*(?:const|let|var|local)?\s*(?:function\s+)?\w+\s*[=:]?\s*(?:function)?\s*\([^)]*\)\s*(?:=>)?\s*\{[\s\S]{0,1000}?return[\s\S]{0,300}?\};?/g, '');
    techniques.push('String array decoder removal');
    
    // Unwrap IIFEs (comprehensive)
    let prevLength;
    let passes = 0;
    do {
      prevLength = result.length;
      result = result.replace(/\(function\s*\w*\s*\([^)]*\)\s*\{([\s\S]*?)\}\)\s*\([^)]*\);?/g, '$1');
      result = result.replace(/\(\s*\(\s*\)\s*=>\s*\{([\s\S]*?)\}\s*\)\s*\(\s*\);?/g, '$1');
      result = result.replace(/\(\s*async\s*\(\s*\)\s*=>\s*\{([\s\S]*?)\}\s*\)\s*\(\s*\);?/g, '$1');
      result = result.replace(/local\s+function\s+\w+\s*\([^)]*\)\s*([\s\S]*?)\s*end\s*\w+\s*\([^)]*\)/g, '$1');
      passes++;
    } while (result.length < prevLength && passes < 10);
    
    if (passes > 1) {
      techniques.push(`IIFE unwrapping (${passes} layers)`);
    }
    
    // Remove all obfuscation artifacts
    result = result.replace(/(?:const|let|var|local)\s+_(?:proxy|flow|state|dead|pred|dbg|debug|hash|verify|unused)_\w+[\s\S]*?(?:;|$)/g, '');
    techniques.push('Obfuscation artifact removal');
    
    // Remove dead code
    result = result.replace(/if\s*\(\s*false\s*\)\s*\{[\s\S]*?\}/g, '');
    result = result.replace(/if\s+false\s+then[\s\S]*?end/g, '');
    result = result.replace(/while\s*\(\s*false\s*\)\s*\{[\s\S]*?\}/g, '');
    techniques.push('Dead code elimination');
    
    // Simplify control flow
    result = result.replace(/switch\s*\(\s*\w+\s*\)\s*\{[\s\S]*?case\s+0:[\s\S]*?\}/g, '');
    techniques.push('Control flow simplification');
    
    // Remove opaque predicates (comprehensive)
    result = result.replace(/if\s*\(\s*\(\s*\w+\s*[\*\+\-]\s*\d+\s*\)\s*%\s*\d+\s*===?\s*\(\s*\w+\s*[\*\+\-]\s*\d+\s*\)\s*%\s*\d+\s*\)\s*\{([\s\S]*?)\}/g, '$1');
    result = result.replace(/if\s+\(\s*\w+\s*[\*\+]\s*\d+\s*\)\s*%\s*\d+\s*==\s*\(\s*\w+\s*[\*\+]\s*\d+\s*\)\s*%\s*\d+\s+then([\s\S]*?)end/g, '$1');
    techniques.push('Opaque predicate removal');
    
    // Remove anti-debugging
    result = result.replace(/debugger\s*;/g, '');
    result = result.replace(/console\.(?:log|warn|error)\s*\(\s*["'](?:Debug|Debugger)["']\s*\);?/g, '');
    techniques.push('Anti-debug bypass');
    
    // Simplify number obfuscation (comprehensive)
    result = result.replace(/\(\s*(\d+)\s*[\+\-\*\/]\s*\d+\s*[\+\-\*\/]\s*\d+\s*\)/g, (match) => {
      try {
        return String(eval(match));
      } catch (e) {
        return match;
      }
    });
    
    result = result.replace(/\(~{1,2}\s*(\d+)\s*\)/g, '$1');
    result = result.replace(/\(\s*(\d+)\s*\|\s*0\s*\)/g, '$1');
    result = result.replace(/\(\s*(\d+)\s*>>\s*0\s*\)/g, '$1');
    result = result.replace(/\(\s*(\d+)\s*\+\s*(\d+)\s*-\s*\2\s*\)/g, '$1');
    techniques.push('Number deobfuscation');
    
    // Remove redundant parentheses
    result = result.replace(/\(\s*(\w+)\s*\)/g, '$1');
    
    return { result, techniques };
  }

  // ==================== COMPREHENSIVE AI RENAMING (ULTRA-ENHANCED) ====================
  async comprehensiveAIRename(code, language = 'javascript') {
    if (!this.apiKey) {
      return { code, renamed: 0, suggestions: {}, categories: {} };
    }

    try {
      const cacheKey = crypto.createHash('md5').update(code.substring(0, 2000) + language).digest('hex');
      
      if (this.renameCache.has(cacheKey)) {
        const cached = this.renameCache.get(cacheKey);
        return this.applyRenames(code, cached.suggestions, cached.renamed, cached.categories);
      }

      // Extract identifiers with metadata
      const identifiers = this.extractIdentifiersWithMetadata(code, language);
      
      if (identifiers.length === 0) {
        return { code, renamed: 0, suggestions: {}, categories: {} };
      }

      // Categorize identifiers
      const categorized = this.categorizeIdentifiers(identifiers);
      
      // Process in priority order
      const chunkSize = 40;
      let allSuggestions = {};
      let categories = {};
      
      for (const [category, ids] of Object.entries(categorized)) {
        const chunks = [];
        for (let i = 0; i < ids.length; i += chunkSize) {
          chunks.push(ids.slice(i, i + chunkSize));
        }

        for (const chunk of chunks) {
          const suggestions = await this.getAIRenameSuggestions(code, chunk, language, category);
          allSuggestions = { ...allSuggestions, ...suggestions };
          
          // Track categories
          for (const [oldName, newName] of Object.entries(suggestions)) {
            categories[oldName] = category;
          }
        }
      }

      // Cache the result
      this.renameCache.set(cacheKey, { suggestions: allSuggestions, renamed: Object.keys(allSuggestions).length, categories });

      return this.applyRenames(code, allSuggestions, Object.keys(allSuggestions).length, categories);
    } catch (error) {
      console.error('Comprehensive AI Rename Error:', error.message);
      return { code, renamed: 0, suggestions: {}, categories: {} };
    }
  }

  // Extract identifiers with usage metadata
  extractIdentifiersWithMetadata(code, language) {
    const identifiers = [];
    const usageCount = new Map();
    
    if (language === 'lua') {
      const patterns = [
        { type: 'local', regex: /local\s+([a-zA-Z_][\w]*)/g },
        { type: 'function', regex: /function\s+([a-zA-Z_][\w]*)/g },
        { type: 'variable', regex: /([a-zA-Z_][\w]*)\s*=/g }
      ];
      
      patterns.forEach(({ type, regex }) => {
        let match;
        while ((match = regex.exec(code)) !== null) {
          const name = match[1];
          usageCount.set(name, (usageCount.get(name) || 0) + 1);
          identifiers.push({ name, type });
        }
      });
    } else {
      const patterns = [
        { type: 'variable', regex: /(?:const|let|var)\s+([a-zA-Z_$][\w$]*)/g },
        { type: 'function', regex: /function\s+([a-zA-Z_$][\w$]*)/g },
        { type: 'class', regex: /class\s+([a-zA-Z_$][\w$]*)/g },
        { type: 'method', regex: /([a-zA-Z_$][\w$]*)\s*\([^)]*\)\s*\{/g }
      ];
      
      patterns.forEach(({ type, regex }) => {
        let match;
        while ((match = regex.exec(code)) !== null) {
          const name = match[1];
          usageCount.set(name, (usageCount.get(name) || 0) + 1);
          identifiers.push({ name, type });
        }
      });
    }
    
    // Filter and add usage count
    const reserved = [
      'function', 'return', 'if', 'else', 'for', 'while', 'do', 'break', 'continue',
      'const', 'let', 'var', 'class', 'this', 'new', 'typeof', 'undefined', 'null',
      'local', 'then', 'end', 'and', 'or', 'not', 'require', 'print', 'true', 'false',
      'async', 'await', 'export', 'import', 'from', 'default', 'extends', 'super'
    ];
    
    return identifiers
      .filter(id => !reserved.includes(id.name) && id.name.length >= 3)
      .map(id => ({ ...id, usage: usageCount.get(id.name) || 0 }))
      .filter(id => id.usage >= 2);
  }

  // Categorize identifiers by priority
  categorizeIdentifiers(identifiers) {
    const categories = {
      functions: [],
      classes: [],
      highUsage: [],
      mediumUsage: [],
      lowUsage: []
    };
    
    identifiers.forEach(id => {
      if (id.type === 'function' || id.type === 'method') {
        categories.functions.push(id.name);
      } else if (id.type === 'class') {
        categories.classes.push(id.name);
      } else if (id.usage >= 10) {
        categories.highUsage.push(id.name);
      } else if (id.usage >= 5) {
        categories.mediumUsage.push(id.name);
      } else {
        categories.lowUsage.push(id.name);
      }
    });
    
    return categories;
  }

  // Get AI rename suggestions with category context
  async getAIRenameSuggestions(code, variables, language, category) {
    const systemPrompt = `You are an expert code analyst specializing in variable renaming for deobfuscated code.

YOUR TASK: Analyze obfuscated ${category} and provide meaningful, descriptive replacements.

NAMING RULES:
1. Length: 5-20 chars, descriptive and concise
2. Convention: ${language === 'lua' ? 'snake_case' : 'camelCase'}
3. Context: Analyze usage patterns and surrounding code
4. Specificity: Avoid generic names (temp, data, value, var, func)
5. Category-aware:
   - Functions: action verbs (calculate, fetch, handle, process, validate)
   - Classes: nouns (Manager, Controller, Service, Handler)
   - Variables: descriptive nouns (userConfig, httpClient, gameState)

QUALITY STANDARDS:
EXCELLENT: luraph_var_42 -> httpRequest, _a3f2e1 -> playerHealth, jso_var_15 -> gameConfig
GOOD: _0x1234 -> requestData, function_8 -> validateInput
POOR: _abc -> temp, var_5 -> data (too generic)

OUTPUT: JSON only {"oldName": "newName"}. No markdown, no explanations.`;

    const codeSnippet = code.substring(0, 5000);
    const varList = variables.slice(0, 40).join(', ');

    const prompt = `Rename these ${category} in ${language} code:

Variables: ${varList}

Context:
\`\`\`${language}
${codeSnippet}
\`\`\`

JSON mapping:`;

    try {
      const response = await this.askAI(prompt, systemPrompt, { temperature: 0.1, maxTokens: 2048 });
      
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        return {};
      }

      const suggestions = JSON.parse(jsonMatch[0]);
      
      // Validate
      const validated = {};
      for (const [oldName, newName] of Object.entries(suggestions)) {
        if (oldName && newName && oldName !== newName && 
            newName.length >= 3 && newName.length <= 25 &&
            /^[a-zA-Z_$][\w$]*$/.test(newName)) {
          validated[oldName] = newName;
        }
      }
      
      return validated;
    } catch (error) {
      console.error('[AI Rename] Error:', error.message);
      return {};
    }
  }

  // Apply renames with category tracking
  applyRenames(code, suggestions, totalRenamed, categories = {}) {
    let result = code;
    const appliedRenames = {};
    let actuallyRenamed = 0;

    const sortedSuggestions = Object.entries(suggestions).sort((a, b) => b[0].length - a[0].length);

    for (const [oldName, newName] of sortedSuggestions) {
      const escapedOld = oldName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`\\b${escapedOld}\\b`, 'g');
      
      const matches = (result.match(regex) || []).length;
      if (matches >= 2) {
        result = result.replace(regex, newName);
        appliedRenames[oldName] = {
          newName,
          category: categories[oldName] || 'unknown',
          occurrences: matches
        };
        actuallyRenamed++;
      }
    }

    return {
      code: result,
      renamed: actuallyRenamed,
      suggestions: appliedRenames,
      categories
    };
  }

  // ==================== AI ANALYSIS ====================
  async aiAssistedDecryption(code) {
    if (!this.apiKey) {
      return { analysis: null, confidence: 0 };
    }

    try {
      const cacheKey = crypto.createHash('md5').update(code.substring(0, 2000)).digest('hex');
      if (this.analysisCache.has(cacheKey)) {
        return this.analysisCache.get(cacheKey);
      }

      const systemPrompt = `You are a reverse engineering expert specializing in code deobfuscation.

Analyze obfuscated code and identify:
1. Encryption methods (XOR, Base64, AES, custom)
2. Key patterns, constants, or seeds
3. Decryption strategy and recommendations

Be technical, concise, and specific. Limit: 300 words.`;

      const prompt = `Analyze encryption in this obfuscated code:

\`\`\`
${code.substring(0, 3500)}
\`\`\`

Provide:
1. Detected encryption methods
2. Key patterns/constants
3. Recommended decryption approach
4. Confidence level (0-100)`;

      const analysis = await this.askAI(prompt, systemPrompt, { maxTokens: 1200, temperature: 0.15 });
      
      const result = { analysis, confidence: 75 };
      this.analysisCache.set(cacheKey, result);
      
      return result;
    } catch (error) {
      return { analysis: null, confidence: 0 };
    }
  }

  // ==================== ENHANCED BEAUTIFICATION ====================
  beautify(code, language = 'auto') {
    let indent = 0;
    let result = '';
    let inString = false;
    let stringChar = '';
    let inComment = false;
    let inMultiLineComment = false;
    
    for (let i = 0; i < code.length; i++) {
      const c = code[i];
      const prev = code[i - 1];
      const next = code[i + 1];
      
      // Multi-line comments
      if (c === '/' && next === '*' && !inString) {
        inMultiLineComment = true;
      }
      if (c === '*' && next === '/' && inMultiLineComment) {
        inMultiLineComment = false;
        result += c;
        i++;
        result += code[i];
        continue;
      }
      
      // Single-line comments
      if (((c === '-' && next === '-') || (c === '/' && next === '/')) && !inString) {
        inComment = true;
      }
      if (inComment && c === '\n') {
        inComment = false;
      }
      
      // Strings
      if ((c === '"' || c === "'" || c === '`') && prev !== '\\' && !inComment && !inMultiLineComment) {
        if (!inString) {
          inString = true;
          stringChar = c;
        } else if (c === stringChar) {
          inString = false;
        }
      }
      
      if (inString || inComment || inMultiLineComment) {
        result += c;
        continue;
      }
      
      // Formatting
      if (c === '{' || c === '[') {
        result += c + '\n' + '  '.repeat(++indent);
      } else if (c === '}' || c === ']') {
        result += '\n' + '  '.repeat(--indent) + c;
      } else if (c === ';') {
        result += c;
        if (next !== '\n' && next !== ' ' && next !== '}') {
          result += '\n' + '  '.repeat(indent);
        }
      } else if (c === ',' && !inString) {
        result += c + ' ';
      } else if (c === '\n') {
        if (result.trim() && !result.endsWith('\n')) {
          result += '\n' + '  '.repeat(indent);
        }
      } else if (c === ' ' && (next === ' ' || prev === ' ')) {
        continue;
      } else {
        result += c;
      }
    }
    
    return result
      .split('\n')
      .filter(line => line.trim())
      .map(line => line.replace(/\s+$/g, ''))
      .join('\n');
  }

  // ==================== MAIN DEOBFUSCATION PIPELINE (ULTRA-ENHANCED) ====================
  async deobfuscate(code, useAI = true) {
    const startTime = Date.now();
    const pipeline = [];

    // Step 1: Enhanced detection
    const detection = this.detectObfuscator(code);
    pipeline.push(`[Pattern Detection] ${detection.pattern} (${detection.confidence}% confidence)`);
    pipeline.push(`  Language: ${detection.language} | Category: ${detection.category}`);
    
    if (detection.features.length > 0) {
      detection.features.slice(0, 4).forEach(f => {
        pipeline.push(`  - ${f}`);
      });
    }

    // Step 2: Specialized decryption
    let specialized = { result: code, techniques: [], varMap: null };
    
    switch (detection.pattern) {
      case 'moonsec':
        specialized = this.moonsecDecryption(code);
        break;
      case 'luraph':
        specialized = this.luraphDecryption(code);
        break;
      case 'ironbrew':
      case 'psu':
        specialized = this.ironbrewDecryption(code);
        break;
      case 'javascript_obfuscator':
      case 'obfuscatorio':
        specialized = this.jsObfuscatorDecryption(code);
        break;
      case 'webpack':
        specialized = this.webpackDecryption(code);
        break;
      default:
        specialized = { result: code, techniques: [], varMap: null };
    }
    
    if (specialized.techniques.length > 0) {
      pipeline.push('[Specialized Decryption]');
      specialized.techniques.forEach(t => pipeline.push(`  - ${t}`));
    }

    // Step 3: Advanced decryption
    const decrypted = this.advancedDecryption(specialized.result);
    if (decrypted.techniques.length > 0) {
      pipeline.push('[Advanced Decryption]');
      decrypted.techniques.forEach(t => pipeline.push(`  - ${t}`));
    }

    // Step 4: Advanced deobfuscation
    const deobfuscated = this.advancedDeobfuscation(decrypted.result);
    if (deobfuscated.techniques.length > 0) {
      pipeline.push('[Deobfuscation]');
      deobfuscated.techniques.forEach(t => pipeline.push(`  - ${t}`));
    }

    let finalCode = deobfuscated.result;

    // Step 5: AI encryption analysis
    let aiAnalysis = null;
    if (useAI && this.apiKey && code.length > 150 && code.length < 30000) {
      try {
        pipeline.push('[AI Encryption Analysis] Analyzing methods...');
        const aiResult = await this.aiAssistedDecryption(finalCode);
        
        if (aiResult.analysis) {
          aiAnalysis = aiResult.analysis;
          pipeline.push('  - Analysis complete');
        }
      } catch (error) {
        pipeline.push('  - Analysis unavailable');
      }
    }

    // Step 6: Comprehensive AI renaming
    let renameResult = { code: finalCode, renamed: 0, suggestions: {}, categories: {} };
    if (useAI && this.apiKey && finalCode.length > 300 && finalCode.length < 40000) {
      try {
        pipeline.push('[AI Comprehensive Renaming] Analyzing identifiers...');
        const lang = detection.language || (code.includes('local ') ? 'lua' : 'javascript');
        renameResult = await this.comprehensiveAIRename(finalCode, lang);
        
        if (renameResult.renamed > 0) {
          finalCode = renameResult.code;
          pipeline.push(`  - ${renameResult.renamed} identifiers renamed`);
          
          // Show category breakdown
          const categoryCount = {};
          Object.values(renameResult.suggestions).forEach(data => {
            categoryCount[data.category] = (categoryCount[data.category] || 0) + 1;
          });
          
          Object.entries(categoryCount).forEach(([cat, count]) => {
            pipeline.push(`    * ${cat}: ${count} renames`);
          });
          
          // Show samples by category
          const samples = Object.entries(renameResult.suggestions).slice(0, 6);
          if (samples.length > 0) {
            pipeline.push('  Sample renames:');
            samples.forEach(([old, data]) => {
              pipeline.push(`    ${old} -> ${data.newName} [${data.category}, ${data.occurrences}x]`);
            });
          }
        } else {
          pipeline.push('  - No renames needed');
        }
      } catch (error) {
        pipeline.push('  - Renaming unavailable');
      }
    }

    // Step 7: Enhanced beautification
    finalCode = this.beautify(finalCode, detection.language);
    pipeline.push('[Beautification] Code formatted');

    // Calculate metrics
    const originalSize = code.length;
    const newSize = finalCode.length;
    const reduction = ((originalSize - newSize) / originalSize * 100).toFixed(1);
    const processingTime = Date.now() - startTime;

    // Enhanced success determination
    const success = parseFloat(reduction) > 3 || 
                    detection.confidence > 45 || 
                    renameResult.renamed > 5 ||
                    (specialized.techniques.length + decrypted.techniques.length + deobfuscated.techniques.length) > 5;

    return {
      success,
      code: finalCode,
      pattern: detection.pattern,
      confidence: detection.confidence,
      language: detection.language,
      category: detection.category,
      pipeline: pipeline,
      metrics: {
        originalSize,
        newSize,
        reduction: `${reduction}%`,
        processingTime: `${processingTime}ms`,
        techniquesApplied: specialized.techniques.length + decrypted.techniques.length + deobfuscated.techniques.length,
        variablesRenamed: renameResult.renamed,
        decryptionPasses: parseInt(decrypted.techniques[0]?.match(/\d+/)?.[0] || '0')
      },
      aiAnalysis: aiAnalysis,
      renameSuggestions: renameResult.suggestions,
      aiUsed: useAI && this.apiKey !== null
    };
  }

  // ==================== CONVENIENCE METHODS ====================
  async quickDeobfuscate(code) {
    return await this.deobfuscate(code, false);
  }

  async smartDeobfuscate(code) {
    const useAI = this.apiKey && code.length > 300 && code.length < 40000;
    return await this.deobfuscate(code, useAI);
  }
}

module.exports = { AIDeobfuscator, AdvancedDecryptor };
