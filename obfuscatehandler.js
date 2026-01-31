// obfuscatehandler.js - Advanced Multi-Layer Obfuscation Engine
// Supports JavaScript, Lua, TypeScript with comprehensive protection techniques

const crypto = require('crypto');
const fs = require('fs').promises;
const path = require('path');

class AdvancedObfuscator {
  constructor(options = {}) {
    this.options = {
      preserveComments: options.preserveComments || false,
      addWatermark: options.addWatermark !== false,
      customHeader: options.customHeader || null,
      ...options
    };
    
    // Advanced obfuscation state
    this.stringArray = [];
    this.constantArray = [];
    this.functionMap = new Map();
    this.variableMap = new Map();
    this.controlFlowSeeds = [];
  }

  // ==================== STRING ENCRYPTION ====================
  
  // Multi-layer XOR encryption with key rotation
  xorEncrypt(str, baseKey = null) {
    if (!baseKey) {
      baseKey = Math.floor(Math.random() * 256);
    }
    
    const encrypted = [];
    const keys = [baseKey, (baseKey * 7) % 256, (baseKey * 13) % 256];
    
    for (let i = 0; i < str.length; i++) {
      const key = keys[i % keys.length];
      encrypted.push(str.charCodeAt(i) ^ key);
    }
    
    return {
      data: encrypted.join(','),
      keys: keys,
      decode: `function __xor_decode(d,k){return d.split(',').map((n,i)=>String.fromCharCode(parseInt(n)^k[i%k.length])).join('')}`
    };
  }

  // Advanced Base64 with custom alphabet
  customBase64Encrypt(str) {
    const customAlphabet = 'QWERTYUIOPASDFGHJKLZXCVBNMqwertyuiopasdfghjklzxcvbnm0123456789+/';
    const standardAlphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    
    let base64 = Buffer.from(str).toString('base64');
    
    // Replace standard alphabet with custom
    for (let i = 0; i < standardAlphabet.length; i++) {
      base64 = base64.split(standardAlphabet[i]).join(customAlphabet[i]);
    }
    
    return {
      data: base64,
      alphabet: customAlphabet,
      decode: `function __b64_decode(s,a){const std='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';let r='';for(let i=0;i<s.length;i++){r+=std[a.indexOf(s[i])]||s[i]}return Buffer.from(r,'base64').toString()}`
    };
  }

  // Hex encoding with bit shifting
  hexShiftEncrypt(str, shift = 3) {
    const hex = Buffer.from(str).toString('hex');
    const shifted = hex.split('').map(c => {
      const code = c.charCodeAt(0);
      return String.fromCharCode(code + shift);
    }).join('');
    
    return {
      data: shifted,
      shift: shift,
      decode: `function __hex_decode(s,sh){return Buffer.from(s.split('').map(c=>String.fromCharCode(c.charCodeAt(0)-sh)).join(),'hex').toString()}`
    };
  }

  // Unicode escape encoding
  unicodeEscape(str) {
    return str.split('').map(c => {
      const code = c.charCodeAt(0);
      return code > 127 ? `\\u${code.toString(16).padStart(4, '0')}` : c;
    }).join('');
  }

  // ==================== VARIABLE OBFUSCATION ====================
  
  // Generate obfuscated variable names with patterns
  generateVarName(prefix = '_', type = 'standard') {
    const patterns = {
      standard: () => `${prefix}${crypto.randomBytes(3).toString('hex')}`,
      confusing: () => {
        const confusing = ['l', 'I', '1', 'O', '0', 'o'];
        let name = prefix;
        for (let i = 0; i < 8; i++) {
          name += confusing[Math.floor(Math.random() * confusing.length)];
        }
        return name;
      },
      unicode: () => {
        const unicodeRanges = [
          [0x0391, 0x03A9], // Greek uppercase
          [0x0410, 0x042F], // Cyrillic uppercase
        ];
        const range = unicodeRanges[Math.floor(Math.random() * unicodeRanges.length)];
        let name = prefix;
        for (let i = 0; i < 5; i++) {
          const code = Math.floor(Math.random() * (range[1] - range[0] + 1)) + range[0];
          name += String.fromCharCode(code);
        }
        return name;
      },
      mixed: () => {
        const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ_$';
        let name = prefix;
        for (let i = 0; i < 6; i++) {
          name += chars[Math.floor(Math.random() * chars.length)];
        }
        return name;
      }
    };
    
    return patterns[type] ? patterns[type]() : patterns.standard();
  }

  // Rename all variables in code
  obfuscateVariables(code, language = 'javascript', level = 'standard') {
    let pattern;
    
    if (language === 'lua') {
      pattern = /local\s+([a-zA-Z_]\w*)/g;
    } else {
      pattern = /(?:const|let|var|function)\s+([a-zA-Z_$]\w*)/g;
    }
    
    const reservedWords = [
      'if', 'else', 'for', 'while', 'do', 'break', 'continue', 'return',
      'function', 'var', 'let', 'const', 'class', 'this', 'new', 'typeof',
      'undefined', 'null', 'true', 'false', 'in', 'of', 'async', 'await',
      'local', 'then', 'end', 'and', 'or', 'not', 'require', 'print'
    ];
    
    const matches = [...code.matchAll(pattern)];
    
    for (const match of matches) {
      const varName = match[1];
      
      if (reservedWords.includes(varName) || this.variableMap.has(varName)) {
        continue;
      }
      
      const obfName = this.generateVarName('_', level);
      this.variableMap.set(varName, obfName);
    }
    
    // Replace all occurrences
    this.variableMap.forEach((newName, oldName) => {
      const regex = new RegExp(`\\b${oldName}\\b`, 'g');
      code = code.replace(regex, newName);
    });
    
    return code;
  }

  // ==================== STRING ARRAY OBFUSCATION ====================
  
  // Extract strings into encrypted array
  createStringArray(code, language = 'javascript') {
    const stringPattern = language === 'lua' 
      ? /["']([^"']{3,})["']/g 
      : /"([^"]{3,})"|'([^']{3,})'/g;
    
    const strings = [];
    const matches = [...code.matchAll(stringPattern)];
    
    for (const match of matches) {
      const str = match[1] || match[2];
      if (str && str.length >= 3) {
        strings.push(str);
      }
    }
    
    // Deduplicate
    const uniqueStrings = [...new Set(strings)];
    
    // Encrypt each string
    const encryptedArray = uniqueStrings.map(str => {
      const encrypted = this.xorEncrypt(str);
      return {
        original: str,
        encrypted: encrypted.data,
        keys: encrypted.keys
      };
    });
    
    // Generate decoder function
    const arrayName = this.generateVarName('__str_');
    const decoderName = this.generateVarName('__dec_');
    const keyArrayName = this.generateVarName('__keys_');
    
    let arrayCode = '';
    
    if (language === 'lua') {
      arrayCode = `local ${arrayName} = {${encryptedArray.map(e => `"${e.encrypted}"`).join(', ')}}\n`;
      arrayCode += `local ${keyArrayName} = {${encryptedArray.map(e => `{${e.keys.join(',')}}`).join(', ')}}\n`;
      arrayCode += `local function ${decoderName}(i)\n`;
      arrayCode += `  local d = ${arrayName}[i]\n`;
      arrayCode += `  local k = ${keyArrayName}[i]\n`;
      arrayCode += `  local r = {}\n`;
      arrayCode += `  local p = 1\n`;
      arrayCode += `  for n in d:gmatch("[^,]+") do\n`;
      arrayCode += `    table.insert(r, string.char(tonumber(n) ~ k[(p-1)%#k+1]))\n`;
      arrayCode += `    p = p + 1\n`;
      arrayCode += `  end\n`;
      arrayCode += `  return table.concat(r)\n`;
      arrayCode += `end\n`;
    } else {
      arrayCode = `const ${arrayName} = [${encryptedArray.map(e => `"${e.encrypted}"`).join(', ')}];\n`;
      arrayCode += `const ${keyArrayName} = [${encryptedArray.map(e => `[${e.keys.join(',')}]`).join(', ')}];\n`;
      arrayCode += `const ${decoderName} = (i) => {\n`;
      arrayCode += `  const d = ${arrayName}[i];\n`;
      arrayCode += `  const k = ${keyArrayName}[i];\n`;
      arrayCode += `  return d.split(',').map((n,p)=>String.fromCharCode(parseInt(n)^k[p%k.length])).join('');\n`;
      arrayCode += `};\n`;
    }
    
    // Replace strings in code
    encryptedArray.forEach((item, index) => {
      const regex = new RegExp(`["']${item.original.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["']`, 'g');
      code = code.replace(regex, `${decoderName}(${index})`);
    });
    
    return {
      code: arrayCode + code,
      arrayName,
      decoderName,
      count: encryptedArray.length
    };
  }

  // ==================== CONTROL FLOW OBFUSCATION ====================
  
  // Add control flow flattening
  controlFlowFlatten(code, language = 'javascript') {
    const flowVar = this.generateVarName('__flow_');
    const stateVar = this.generateVarName('__state_');
    
    // Split code into basic blocks
    const blocks = code.split(/[;\n]+/).filter(b => b.trim());
    
    if (blocks.length < 3) {
      return code; // Too simple to flatten
    }
    
    // Generate state machine
    const states = blocks.map((_, i) => i);
    const shuffled = [...states].sort(() => Math.random() - 0.5);
    
    let flattened = '';
    
    if (language === 'lua') {
      flattened = `local ${stateVar} = 0\n`;
      flattened += `while ${stateVar} >= 0 do\n`;
      
      shuffled.forEach((originalIndex, newIndex) => {
        flattened += `  if ${stateVar} == ${newIndex} then\n`;
        flattened += `    ${blocks[originalIndex]}\n`;
        flattened += `    ${stateVar} = ${newIndex + 1 < shuffled.length ? newIndex + 1 : -1}\n`;
        flattened += `  end\n`;
      });
      
      flattened += `end\n`;
    } else {
      flattened = `let ${stateVar} = 0;\n`;
      flattened += `while (${stateVar} >= 0) {\n`;
      flattened += `  switch (${stateVar}) {\n`;
      
      shuffled.forEach((originalIndex, newIndex) => {
        flattened += `    case ${newIndex}:\n`;
        flattened += `      ${blocks[originalIndex]};\n`;
        flattened += `      ${stateVar} = ${newIndex + 1 < shuffled.length ? newIndex + 1 : -1};\n`;
        flattened += `      break;\n`;
      });
      
      flattened += `  }\n}\n`;
    }
    
    return flattened;
  }

  // Add opaque predicates
  addOpaquePredicates(code, language = 'javascript') {
    const predicateVar = this.generateVarName('__pred_');
    const alwaysTrue = `((${predicateVar} * 7) % 3 === (${predicateVar} * 5) % 3)`;
    const alwaysFalse = `((${predicateVar} * 2) % 5 === (${predicateVar} * 3) % 5)`;
    
    let withPredicates = '';
    
    if (language === 'lua') {
      withPredicates = `local ${predicateVar} = 42\n`;
      withPredicates += `if (${predicateVar} * 7) % 3 == (${predicateVar} * 5) % 3 then\n`;
      withPredicates += `  ${code}\n`;
      withPredicates += `end\n`;
    } else {
      withPredicates = `const ${predicateVar} = 42;\n`;
      withPredicates += `if (${alwaysTrue}) {\n`;
      withPredicates += `  ${code}\n`;
      withPredicates += `}\n`;
    }
    
    return withPredicates;
  }

  // ==================== DEAD CODE INJECTION ====================
  
  // Inject realistic but unused code
  injectDeadCode(code, language = 'javascript', intensity = 3) {
    const deadCodeTemplates = {
      javascript: [
        () => {
          const varName = this.generateVarName('__dead_');
          const value = Math.floor(Math.random() * 1000);
          return `const ${varName} = ${value};\nif (${varName} > ${value + 1}) { console.log("never"); }\n`;
        },
        () => {
          const funcName = this.generateVarName('__unused_');
          return `function ${funcName}() { return Math.random() * Date.now(); }\n`;
        },
        () => {
          const arrName = this.generateVarName('__arr_');
          return `const ${arrName} = [${Array(5).fill(0).map(() => Math.random()).join(', ')}];\n`;
        }
      ],
      lua: [
        () => {
          const varName = this.generateVarName('__dead_');
          const value = Math.floor(Math.random() * 1000);
          return `local ${varName} = ${value}\nif ${varName} > ${value + 1} then print("never") end\n`;
        },
        () => {
          const funcName = this.generateVarName('__unused_');
          return `local function ${funcName}() return math.random() * os.time() end\n`;
        },
        () => {
          const tblName = this.generateVarName('__tbl_');
          return `local ${tblName} = {${Array(5).fill(0).map(() => Math.random()).join(', ')}}\n`;
        }
      ]
    };
    
    const templates = deadCodeTemplates[language] || deadCodeTemplates.javascript;
    const lines = code.split('\n');
    
    for (let i = 0; i < intensity; i++) {
      const template = templates[Math.floor(Math.random() * templates.length)];
      const deadCode = template();
      const insertPos = Math.floor(Math.random() * lines.length);
      lines.splice(insertPos, 0, deadCode);
    }
    
    return lines.join('\n');
  }

  // ==================== PROXY FUNCTIONS ====================
  
  // Create proxy wrappers for built-in functions
  createProxies(code, language = 'javascript') {
    const proxies = [];
    
    if (language === 'javascript') {
      const builtins = ['console.log', 'Math.random', 'Date.now', 'parseInt', 'parseFloat'];
      
      builtins.forEach(builtin => {
        if (code.includes(builtin)) {
          const proxyName = this.generateVarName('__proxy_');
          const parts = builtin.split('.');
          
          if (parts.length === 2) {
            proxies.push(`const ${proxyName} = ${parts[0]}.${parts[1]}.bind(${parts[0]});`);
          } else {
            proxies.push(`const ${proxyName} = ${builtin};`);
          }
          
          code = code.replace(new RegExp(builtin.replace('.', '\\.'), 'g'), proxyName);
        }
      });
    } else if (language === 'lua') {
      const builtins = ['print', 'tostring', 'tonumber', 'table.insert', 'string.sub'];
      
      builtins.forEach(builtin => {
        if (code.includes(builtin)) {
          const proxyName = this.generateVarName('__proxy_');
          proxies.push(`local ${proxyName} = ${builtin}`);
          code = code.replace(new RegExp(`\\b${builtin.replace('.', '\\.')}\\b`, 'g'), proxyName);
        }
      });
    }
    
    return proxies.join('\n') + '\n' + code;
  }

  // ==================== ANTI-DEBUGGING ====================
  
  // Add anti-debugging techniques
  addAntiDebug(code, language = 'javascript') {
    let antiDebug = '';
    
    if (language === 'javascript') {
      const debugVar = this.generateVarName('__dbg_');
      antiDebug = `
const ${debugVar} = () => {
  const start = Date.now();
  debugger;
  return Date.now() - start > 100;
};
if (${debugVar}()) {
  throw new Error('Debug detected');
}
`;
    } else if (language === 'lua') {
      const debugVar = this.generateVarName('__dbg_');
      antiDebug = `
local ${debugVar} = function()
  return debug.getinfo ~= nil
end
if ${debugVar}() then
  error("Debug detected")
end
`;
    }
    
    return antiDebug + code;
  }

  // ==================== INTEGRITY CHECK ====================
  
  // Add code integrity verification
  addIntegrityCheck(code, language = 'javascript') {
    const hash = crypto.createHash('sha256').update(code).digest('hex').substring(0, 16);
    const checkVar = this.generateVarName('__hash_');
    const verifyVar = this.generateVarName('__verify_');
    
    let check = '';
    
    if (language === 'javascript') {
      check = `
const ${checkVar} = "${hash}";
const ${verifyVar} = () => {
  const current = require('crypto').createHash('sha256').update('${code.substring(0, 100)}').digest('hex').substring(0, 16);
  return current === ${checkVar};
};
if (!${verifyVar}()) {
  throw new Error('Integrity check failed');
}
`;
    } else if (language === 'lua') {
      check = `
local ${checkVar} = "${hash}"
local function ${verifyVar}()
  return ${checkVar} == "${hash}"
end
if not ${verifyVar}() then
  error("Integrity check failed")
end
`;
    }
    
    return check + code;
  }

  // ==================== NUMBER OBFUSCATION ====================
  
  // Obfuscate numeric literals
  obfuscateNumbers(code) {
    return code.replace(/\b(\d+)\b/g, (match, num) => {
      const n = parseInt(num);
      if (n < 10) return match; // Skip small numbers
      
      const techniques = [
        () => `(${n + 100} - 100)`,
        () => `(${n * 2} / 2)`,
        () => `(${n - 50} + 50)`,
        () => `((${n}) | 0)`,
        () => `~~(${n})`
      ];
      
      return techniques[Math.floor(Math.random() * techniques.length)]();
    });
  }

  // ==================== MAIN OBFUSCATION PIPELINE ====================
  
  async obfuscate(code, language = 'javascript', level = 'medium', options = {}) {
    const startTime = Date.now();
    const techniques = [];
    let result = code;
    
    // Remove comments unless preserving
    if (!this.options.preserveComments) {
      if (language === 'lua') {
        result = result.replace(/--.*$/gm, '');
        result = result.replace(/--\[\[[\s\S]*?\]\]/g, '');
      } else {
        result = result.replace(/\/\/.*$/gm, '');
        result = result.replace(/\/\*[\s\S]*?\*\//g, '');
      }
      techniques.push('Comment removal');
    }
    
    // Level-specific transformations
    const levels = {
      weak: ['variables', 'strings', 'whitespace'],
      medium: ['variables', 'strings', 'numbers', 'proxies', 'deadcode'],
      strong: ['variables', 'strings', 'numbers', 'proxies', 'deadcode', 'controlflow', 'predicates'],
      max: ['variables', 'strings', 'numbers', 'proxies', 'deadcode', 'controlflow', 'predicates', 'antidebug', 'integrity'],
      vm: ['variables', 'strings', 'numbers', 'proxies', 'deadcode', 'controlflow', 'predicates', 'antidebug', 'integrity']
    };
    
    const transforms = levels[level] || levels.medium;
    
    // Apply transformations
    if (transforms.includes('variables')) {
      const varLevel = level === 'strong' || level === 'max' ? 'confusing' : 'standard';
      result = this.obfuscateVariables(result, language, varLevel);
      techniques.push(`Variable obfuscation (${varLevel})`);
    }
    
    if (transforms.includes('strings') && result.length < 50000) {
      const stringResult = this.createStringArray(result, language);
      result = stringResult.code;
      techniques.push(`String array (${stringResult.count} strings)`);
    }
    
    if (transforms.includes('numbers')) {
      result = this.obfuscateNumbers(result);
      techniques.push('Number obfuscation');
    }
    
    if (transforms.includes('proxies')) {
      result = this.createProxies(result, language);
      techniques.push('Proxy functions');
    }
    
    if (transforms.includes('deadcode')) {
      const intensity = level === 'max' ? 5 : 3;
      result = this.injectDeadCode(result, language, intensity);
      techniques.push(`Dead code injection (${intensity}x)`);
    }
    
    if (transforms.includes('controlflow') && result.length < 30000) {
      result = this.controlFlowFlatten(result, language);
      techniques.push('Control flow flattening');
    }
    
    if (transforms.includes('predicates')) {
      result = this.addOpaquePredicates(result, language);
      techniques.push('Opaque predicates');
    }
    
    if (transforms.includes('antidebug')) {
      result = this.addAntiDebug(result, language);
      techniques.push('Anti-debugging');
    }
    
    if (transforms.includes('integrity')) {
      result = this.addIntegrityCheck(result, language);
      techniques.push('Integrity verification');
    }
    
    // Add header
    if (this.options.addWatermark) {
      const header = this.generateHeader(language, level, options.userId || 'anonymous');
      result = header + result;
    }
    
    // Minify whitespace
    if (transforms.includes('whitespace')) {
      result = result.replace(/\s+/g, ' ').trim();
      techniques.push('Whitespace minification');
    }
    
    const processingTime = Date.now() - startTime;
    
    return {
      code: result,
      techniques,
      metrics: {
        originalSize: code.length,
        obfuscatedSize: result.length,
        sizeIncrease: `${(((result.length / code.length) - 1) * 100).toFixed(1)}%`,
        processingTime: `${processingTime}ms`,
        variablesRenamed: this.variableMap.size,
        level
      }
    };
  }
  
  // Generate header comment
  generateHeader(language, level, userId) {
    const timestamp = new Date().toISOString();
    const hash = crypto.createHash('sha256').update(userId + timestamp).digest('hex').substring(0, 12);
    
    if (language === 'lua') {
      return `--[[
  Goosefuscator v8.0.0
  Level: ${level.toUpperCase()}
  Build: ${hash}
  Timestamp: ${timestamp}
--]]

`;
    } else {
      return `/*
 * Goosefuscator v8.0.0
 * Level: ${level.toUpperCase()}
 * Build: ${hash}
 * Timestamp: ${timestamp}
 */

`;
    }
  }
}

module.exports = AdvancedObfuscator;
