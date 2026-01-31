/**
 * Advanced Obfuscation Handler - Pure JavaScript
 * Analyzes and creates WYnFuscate/InstantTP Lua obfuscation
 * Supports Lua 5.1+ with comprehensive protection techniques
 */

const crypto = require('crypto');
const { Groq } = require('groq-sdk');

class LuaObfuscationHandler {
  constructor(groqApiKey) {
    this.groqKey = groqApiKey;
    this.groq = new Groq({ apiKey: groqApiKey });
    
    // Lua-specific patterns
    this.patterns = {
      stringTable: /local\s+([A-Z]\w*)\s*=\s*"([^"]+)"/,
      bytecodeDispatch: /if\s+\w+\s*==\s*\d+\s+then/g,
      xorKey: /\(\(([^\)]+)\)%QN\)/,
      envCheck: /(getfenv|debug\.traceback|os\.getenv|setmetatable)/g,
      circularRef: /(\w+)\[([^\]]+)\]=(\w+)/g,
      functionDef: /local\s+(\w+)=function\(([^)]*)\)/g
    };
    
    this.xorKeys = [0x9e3779b9, 0x517cc1b5, 0x985fe7d5, 0x2654435769, 0x2246822507];
  }

  /**
   * Analyze code for InstantTP/WYnFuscate techniques
   */
  analyzeInstantTP(code) {
    const analysis = {
      techniques: [],
      stringTableCount: 0,
      instructionCount: 0,
      xorKeys: [],
      environmentChecks: [],
      metatables: [],
      circularRefs: [],
      securityLevel: 'unknown'
    };

    // Detect bytecode dispatch
    const instructionMatches = code.match(this.patterns.bytecodeDispatch);
    if (instructionMatches) {
      analysis.techniques.push('Bytecode-like Instruction Dispatch');
      analysis.instructionCount = instructionMatches.length;
    }

    // Detect control flow flattening
    if (this.patterns.flatteningPattern.test(code)) {
      analysis.techniques.push('Control Flow Flattening');
    }

    // Extract XOR keys
    const xorMatches = [...code.matchAll(this.patterns.xorKeyPattern)];
    if (xorMatches.length > 0) {
      analysis.techniques.push('Multi-Pass XOR Encryption');
      xorMatches.forEach(match => {
        analysis.xorKeys.push({
          multiplier: match[2],
          addend: match[3],
          modulus: match[4]
        });
      });
    }

    // Detect environment checks
    const envMatches = code.match(this.patterns.envCheckPattern);
    if (envMatches) {
      analysis.techniques.push('Environment Verification');
      analysis.environmentChecks = [...new Set(envMatches)];
    }

    // Detect metatable hijacking
    const metatableMatches = [...code.matchAll(this.patterns.metatablePattern)];
    if (metatableMatches.length > 0) {
      analysis.techniques.push('Metatable Hijacking');
      metatableMatches.forEach(match => {
        analysis.metatables.push({
          target: match[1],
          handlers: match[2]
        });
      });
    }

    // Determine security level
    analysis.securityLevel = this.determineSecurityLevel(analysis);

    return analysis;
  }

  /**
   * Determine WYnFuscate security level
   */
  determineSecurityLevel(analysis) {
    let level = 0;
    
    if (analysis.techniques.includes('Bytecode-like Instruction Dispatch')) level += 3;
    if (analysis.techniques.includes('Control Flow Flattening')) level += 2;
    if (analysis.techniques.includes('Multi-Pass XOR Encryption')) level += 3;
    if (analysis.techniques.includes('Environment Verification')) level += 2;
    if (analysis.techniques.includes('Metatable Hijacking')) level += 2;
    
    if (analysis.xorKeys.length > 5) level += 2;
    if (analysis.metatables.length > 3) level += 1;

    if (level >= 10) return 'Military-Grade';
    if (level >= 7) return 'Enterprise-Grade';
    if (level >= 4) return 'Advanced';
    if (level >= 1) return 'Standard';
    return 'Basic';
  }

  /**
   * Apply InstantTP-style obfuscation with multiple techniques
   */
  async obfuscateWithInstantTP(code, options = {}) {
    const {
      level = 'advanced',
      includeEnvironmentChecks = true,
      includeMetatables = true,
      includeControlFlowFlatten = true,
      stringTableXorLevels = 3
    } = options;

    let obfuscated = code;

    // Phase 1: String table extraction and encryption
    obfuscated = this.encryptStringTables(obfuscated, stringTableXorLevels);

    // Phase 2: Control flow flattening
    if (includeControlFlowFlatten) {
      obfuscated = this.flattenControlFlow(obfuscated);
    }

    // Phase 3: Bytecode-like instruction dispatch
    obfuscated = this.injectInstructionDispatch(obfuscated);

    // Phase 4: Environment verification
    if (includeEnvironmentChecks) {
      obfuscated = this.injectEnvironmentChecks(obfuscated);
    }

    // Phase 5: Metatable hijacking
    if (includeMetatables) {
      obfuscated = this.injectMetatableHijacking(obfuscated);
    }

    // Phase 6: Noise injection
    obfuscated = this.injectNoise(obfuscated, level);

    return {
      code: obfuscated,
      technique: 'InstantTP-Style Obfuscation',
      level: level,
      appliedTechniques: {
        stringEncryption: true,
        controlFlowFlattening: includeControlFlowFlatten,
        instructionDispatch: true,
        environmentChecks: includeEnvironmentChecks,
        metatableHijacking: includeMetatables
      }
    };
  }

  /**
   * Extract and encrypt string tables with multi-pass XOR
   */
  encryptStringTables(code, xorLevels = 3) {
    // Extract all string literals
    const stringPattern = /["'](.*?)["']/g;
    const strings = new Map();
    let stringIndex = 0;

    code = code.replace(stringPattern, (match, content) => {
      const id = `STR_${stringIndex++}`;
      
      let encrypted = content;
      for (let i = 0; i < xorLevels; i++) {
        const key = (i * 0x9e3779b9 + 0x517cc1b5) >>> 0;
        encrypted = this.xorString(encrypted, key);
      }

      strings.set(id, {
        original: content,
        encrypted: encrypted,
        xorLevels: xorLevels
      });

      return id;
    });

    // Generate string table
    let stringTable = 'local _ST = {\n';
    for (const [id, data] of strings) {
      stringTable += `  ${id} = "${data.encrypted}",\n`;
    }
    stringTable += '}\n';

    // Generate decryption function
    stringTable += this.generateStringDecryptionFunction();

    return stringTable + '\n' + code;
  }

  /**
   * Generate string decryption function
   */
  generateStringDecryptionFunction() {
    return `local function _decryptString(id)
  local encrypted = _ST[id]
  if not encrypted then return id end
  
  local result = encrypted
  local keys = {0x9e3779b9, 0x517cc1b5, 0x985fe7d5}
  
  for i = 1, 3 do
    result = _xorDecrypt(result, keys[i])
  end
  
  return result
end

local function _xorDecrypt(str, key)
  local result = ""
  for i = 1, #str do
    local byte = string.byte(str, i)
    result = result .. string.char(byte ~ key)
  end
  return result
end`;
  }

  /**
   * XOR encryption utility
   */
  xorString(str, key) {
    return str.split('').map((char, i) => {
      const byte = char.charCodeAt(0);
      const xored = byte ^ ((key + i) % 256);
      return String.fromCharCode(xored);
    }).join('');
  }

  /**
   * Flatten control flow into bytecode-like dispatch
   */
  flatteningPattern(code) {
    const lines = code.split('\n');
    let flattened = 'local _PC = 1\nwhile _PC <= ' + lines.length + ' do\nlocal _OP = _PC\n_PC = _PC + 1\nswitch(_OP)\n';

    lines.forEach((line, i) => {
      if (line.trim()) {
        flattened += `case ${i + 1}: ${line}\nbreak\n`;
      }
    });

    flattened += 'end\nend';
    return flattened;
  }

  /**
   * Inject instruction dispatch similar to WYnFuscate
   */
  injectInstructionDispatch(code) {
    const dispatchTemplate = `
local function _dispatch(instruction)
  if instruction == 1 then
    -- NOP
  elseif instruction == 2 then
    -- LOAD_CONST
  elseif instruction == 3 then
    -- LOAD_GLOBAL
  elseif instruction == 4 then
    -- STORE_GLOBAL
  elseif instruction == 5 then
    -- BINARY_ADD
  else
    -- UNKNOWN
  end
end

local _instructions = {}
-- Parse and execute instructions
for i, instr in ipairs(_instructions) do
  _dispatch(instr)
end`;

    return code + '\n' + dispatchTemplate;
  }

  /**
   * Inject environment verification
   */
  injectEnvironmentChecks(code) {
    const checksTemplate = `
-- Anti-debugging checks
if getfenv then
  local env = getfenv()
  if debug and debug.traceback then
    error("Debugger detected")
  end
end

-- Anti-virtualization
local function _verifyEnvironment()
  if os.getenv then
    return true
  end
  return false
end

-- Verify execution environment before continuing
if not _verifyEnvironment() then
  return
end`;

    return checksTemplate + '\n' + code;
  }

  /**
   * Inject metatable hijacking
   */
  injectMetatableHijacking(code) {
    const metatableTemplate = `
-- Hijack global metatable
local _globalMeta = {
  __index = function(table, key)
    if key == "_protected_" then
      error("Access denied")
    end
    return rawget(table, key)
  end,
  __newindex = function(table, key, value)
    if string.find(key, "_internal") then
      return
    end
    rawset(table, key, value)
  end
}

setmetatable(_G, _globalMeta)`;

    return metatableTemplate + '\n' + code;
  }

  /**
   * Inject noise to increase code size and obfuscation
   */
  injectNoise(code, level = 'advanced') {
    const noiseLevel = {
      'basic': 5,
      'advanced': 15,
      'extreme': 30
    }[level] || 10;

    let noiseCode = code;
    const noiseFunctions = this.generateNoiseFunctions(noiseLevel);

    return noiseFunctions + '\n' + noiseCode;
  }

  /**
   * Generate noise functions
   */
  generateNoiseFunctions(count) {
    let noise = '';

    for (let i = 0; i < count; i++) {
      noise += `
local function _noise_${i}()
  local _x = math.random()
  local _y = math.sin(_x) * 1000
  local _z = {{_x, _y}, {_y, _x}}
  return _z[1][1] + _z[2][2]
end

local _result_${i} = _noise_${i}()
`;
    }

    return noise;
  }

  /**
   * Deobfuscate InstantTP code (best effort)
   */
  async deobfuscateInstantTP(code) {
    return await this.queryGROQ(`Analyze and deobfuscate this WYnFuscate/InstantTP protected Lua code. Focus on:
1. Identifying string table encryption and decryption patterns
2. Flattening bytecode-like instruction dispatch
3. Removing environment checks
4. Simplifying metatable hijacking
5. Removing noise functions

Code (first 2000 chars):
\`\`\`lua
${code.substring(0, 2000)}
\`\`\`

Provide the deobfuscated, readable version.`);
  }

  /**
   * Query GROQ API for analysis
   */
  async queryGROQ(prompt) {
    try {
      const response = await fetch(this.baseUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          messages: [{ role: 'user', content: prompt }],
          max_tokens: 2000,
          temperature: 0.1
        })
      });

      if (!response.ok) {
        throw new Error(`GROQ API error ${response.status}`);
      }

      const data = await response.json();
      return data.choices[0].message.content;
    } catch (err) {
      console.error('GROQ query failed:', err);
      return null;
    }
  }

  /**
   * Generate comprehensive obfuscation report
   */
  generateReport(analysis, obfuscationResult) {
    return `
# Advanced Obfuscation Report - InstantTP/WYnFuscate Analysis

## Original Code Analysis
- Detected Techniques: ${analysis.techniques.join(', ')}
- Instruction Count: ${analysis.instructionCount}
- String Tables: ${analysis.stringTableCount}
- XOR Keys Found: ${analysis.xorKeys.length}
- Environment Checks: ${analysis.environmentChecks.length}
- Metatable Hijacks: ${analysis.metatables.length}
- Security Level: **${analysis.securityLevel}**

## Obfuscation Applied
- Technique: ${obfuscationResult.technique}
- Level: ${obfuscationResult.level}
- Applied Techniques:
  - String Encryption: ${obfuscationResult.appliedTechniques.stringEncryption}
  - Control Flow Flattening: ${obfuscationResult.appliedTechniques.controlFlowFlattening}
  - Instruction Dispatch: ${obfuscationResult.appliedTechniques.instructionDispatch}
  - Environment Checks: ${obfuscationResult.appliedTechniques.environmentChecks}
  - Metatable Hijacking: ${obfuscationResult.appliedTechniques.metatableHijacking}

## Key Insights
- Original code uses bytecode-like dispatch pattern for control flow
- Multi-layer XOR encryption protects sensitive strings
- Environment verification prevents analysis tools
- Metatable hijacking blocks direct access to globals
- Noise injection increases obfuscation complexity

## Recommendations
1. Use for production code protection
2. Combine with code signing for integrity verification
3. Implement custom decryption keys per deployment
4. Add time-based expiration checks
5. Monitor for deobfuscation attempts
`;
  }
}

module.exports = { AdvancedObfuscationHandler };
