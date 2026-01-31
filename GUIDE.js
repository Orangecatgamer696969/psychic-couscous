#!/usr/bin/env node
/**
 * Complete JavaScript Guide - WYnFuscate Lua Obfuscation Tools
 * 
 * This guide demonstrates all tools and features for:
 * - Obfuscating Lua code
 * - Analyzing obfuscated code
 * - Scanning for errors with GROQ AI
 * - Deobfuscating protected code
 */

const fs = require('fs');
const { Groq } = require('groq-sdk');

// ============================================================================
// EXAMPLE 1: Basic Lua Code Obfuscation
// ============================================================================
console.log(`
╔════════════════════════════════════════════════════════════╗
║  JavaScript WYnFuscate Lua Obfuscation - Complete Guide   ║
╚════════════════════════════════════════════════════════════╝

EXAMPLE 1: Basic Lua Code Obfuscation
═════════════════════════════════════
`);

const simpleObfuscation = `
-- Original Lua Code
local function add(a, b)
  return a + b
end

local result = add(5, 10)
print("Result: " .. result)

-- After Basic Obfuscation:
local QC="abc123def456..."  -- encrypted string table
local QE=65536             -- obfuscated constant
local QN=4294967296        -- max value

local Qe=function(QJ,QD,Qv)
  local QT=((QJ*3+Qv)+QD)%QN
  return QT-QT%1
end

-- Now functions use XOR'd string lookups
local Q1=function(a,b)
  return a+b
end
`;

console.log(simpleObfuscation);

// ============================================================================
// EXAMPLE 2: Using the Obfuscation Handler
// ============================================================================
console.log(`
EXAMPLE 2: Using LuaObfuscationHandler
═══════════════════════════════════════
`);

const exampleLuaCode = `
function greet(name)
  local greeting = "Hello, " .. name
  print(greeting)
  return greeting
end

local secret_key = "sk_12345_secret"
greet("World")
`;

console.log('Input Code:');
console.log(exampleLuaCode);

console.log(`
To use in JavaScript:
const LuaObfuscationHandler = require('./advanced_obf_handler.js');
const handler = new LuaObfuscationHandler(process.env.GROQ_API_KEY);

// Analyze existing code
const analysis = handler.analyzeInstantTP(obfuscatedCode);
console.log(analysis.securityLevel);  // "Military-Grade"

// Apply protection
const result = handler.obfuscateWithInstantTP(exampleLuaCode, {
  level: 'advanced',
  includeEnvironmentChecks: true,
  includeMetatables: true,
  stringTableXorLevels: 2
});

console.log(result.code);  // Protected Lua code
`);

// ============================================================================
// EXAMPLE 3: Code Scanning with Error Detection
// ============================================================================
console.log(`
EXAMPLE 3: Advanced Code Scanning (5+ seconds)
═══════════════════════════════════════════════

Usage:
node lua_code_scanner.js suspicious.lua

Features:
✓ Scans for 5+ seconds minimum
✓ Detects syntax errors
✓ Identifies semantic issues
✓ Uses GROQ AI for analysis
✓ Automatically fixes errors

Output includes:
• Code structure analysis
• XOR pattern detection
• String table extraction
• Error detection with line numbers
• GROQ AI analysis
• Automatic error fixes (if GROQ_API_KEY set)

Example Output:
───────────────────────────────────
📊 Scan Duration: 5.24s
📝 Code Size: 45382 bytes
📖 Lines: 1204

🏗️  Structure:
  • Local Variables: 87
  • Functions: 23
  • Tables: 15
  • Loops: 12
  • Conditionals: 34

🔐 XOR Analysis:
  • XOR Operations: 156
  • Potential Keys: 8
  • Encrypted Strings: 42

⚠️  Errors & Warnings:
  • Critical: 3
  • Warnings: 7
  
✅ AI Fixes Applied: 2
  1. Line 145: Mismatched parentheses
     Before: local x = func(a,b
     After:  local x = func(a,b)
`);

// ============================================================================
// EXAMPLE 4: Deobfuscation Analysis
// ============================================================================
console.log(`
EXAMPLE 4: Lua Code Deobfuscation
═════════════════════════════════

Usage:
node lua_deobfuscator.js protected.lua
node lua_deobfuscator.js protected.lua --json
node lua_deobfuscator.js protected.lua --json --output report.json

Features:
✓ Extract string tables
✓ Recover XOR keys  
✓ Detect circular references
✓ Identify custom functions
✓ Analyze security level
✓ Generate detailed reports

Example Analysis Results:
─────────────────────────
📊 Code Metrics:
  • Size: 192340 bytes
  • Lines: 1

📚 String Tables:
  • Count: 5
  • Total Size: 8945 bytes

🔐 XOR Keys:
  • Found: 3
    - 0x9e3779b9 (from: (101*7284+152*8371-1986272)%QN)
    - 0x517cc1b5 (hardcoded)
    - 0x985fe7d5 (hardcoded)

⚙️  Functions: 12

🛡️  Environment Checks: 6
  • debug.traceback (1x)
  • os.getenv (2x)
  • setmetatable (3x)

🔄 Circular References: 4 tables
  • Cycles detected: 2

🎯 Security Level: Enterprise-Grade
  • Score: 7/10

✨ XOR Decryption Attempts (top 3):
  1. Key: 0x9e3779b9 (Confidence: 87%)
     Result: local function decrypt(str)...
  2. Key: 0x517cc1b5 (Confidence: 62%)
     Result: function api_key_fetch()...
  3. Key: 0x985fe7d5 (Confidence: 45%)
     Result: return encrypted_data...
`);

// ============================================================================
// EXAMPLE 5: Protection Levels Comparison
// ============================================================================
console.log(`
EXAMPLE 5: Protection Levels Comparison
════════════════════════════════════════

Original Code: 500 bytes

1️⃣  BASIC LEVEL
   Size increase: +5-10% (25-50 bytes)
   Speed penalty: -1-3%
   Techniques:
   • Single-pass XOR encryption
   • Basic noise injection (5 functions)
   • No environment checks
   • No metatable protection
   
   Use for: Non-sensitive code

2️⃣  ADVANCED LEVEL (RECOMMENDED)
   Size increase: +18-22% (90-110 bytes)
   Speed penalty: -5-10%
   Techniques:
   • 2-pass XOR encryption with key rotation
   • Bytecode-like instruction dispatch
   • Environment verification
   • Metatable hijacking  
   • Advanced noise injection (15 functions)
   
   Use for: Commercial products, APIs, proprietary logic

3️⃣  MILITARY LEVEL
   Size increase: +25-35% (125-175 bytes)
   Speed penalty: -10-15%
   Techniques:
   • 3-pass XOR with derived keys
   • Complex bytecode VM (200+ instructions)
   • 6+ environment checks
   • Aggressive metatable protection
   • Extreme noise injection (30 functions)
   • Custom decryption polymorphism
   
   Use for: Security-critical applications only

JavaScript Usage:
─────────────────
const handler = new LuaObfuscationHandler(API_KEY);

// Basic
const basic = handler.obfuscateWithInstantTP(code, {
  level: 'basic',
  includeEnvironmentChecks: false,
  includeMetatables: false,
  stringTableXorLevels: 1
});

// Advanced (recommended)
const advanced = handler.obfuscateWithInstantTP(code, {
  level: 'advanced',
  includeEnvironmentChecks: true,
  includeMetatables: true,
  stringTableXorLevels: 2
});

// Military
const military = handler.obfuscateWithInstantTP(code, {
  level: 'military',
  includeEnvironmentChecks: true,
  includeMetatables: true,
  stringTableXorLevels: 3
});
`);

// ============================================================================
// EXAMPLE 6: GROQ AI Integration
// ============================================================================
console.log(`
EXAMPLE 6: GROQ AI Integration
══════════════════════════════

Setup:
1. Get GROQ API key from https://console.groq.com
2. Set environment variable:
   export GROQ_API_KEY="gsk_..."

Features:
✓ Analyze code patterns
✓ Detect security issues
✓ Suggest improvements
✓ Automatically fix errors
✓ Generate recommendations

JavaScript Example:
──────────────────
const { Groq } = require('groq-sdk');

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY
});

const message = await groq.messages.create({
  model: 'mixtral-8x7b-32768',
  max_tokens: 1024,
  messages: [
    {
      role: 'user',
      content: \`Analyze this Lua code for security issues:
\${codeSnippet}\`
    }
  ]
});

console.log(message.content[0].text);

// Output might be:
// "Found 3 security issues:
//  1. Hardcoded API key in line 15
//  2. Missing input validation
//  3. Unsafe string concatenation"
`);

// ============================================================================
// EXAMPLE 7: Complete Workflow
// ============================================================================
console.log(`
EXAMPLE 7: Complete Security Workflow
═════════════════════════════════════

Step 1: Analyze Existing Code
────────────────────────────
node lua_deobfuscator.js suspicious_code.lua --json --output analysis.json

Step 2: Scan for Errors
──────────────────────
node lua_code_scanner.js suspicious_code.lua

Step 3: Protect Your Code
──────────────────────
node -e "
const Handler = require('./advanced_obf_handler.js');
const fs = require('fs');

const code = fs.readFileSync('mycode.lua', 'utf8');
const handler = new Handler(process.env.GROQ_API_KEY);

const result = handler.obfuscateWithInstantTP(code, {
  level: 'advanced'
});

fs.writeFileSync('mycode_protected.lua', result.code);
console.log('Protected!');
"

Step 4: Verify Protection
─────────────────────────
node lua_deobfuscator.js mycode_protected.lua --json

Step 5: Deploy with Confidence
──────────────────────────────
# Code is now protected with:
# • Multi-layer XOR encryption
# • Environment verification
# • Metatable protection
# • Runtime complexity

# Monitor for attacks:
grep -r "debug\." /app/protected/
grep -r "getfenv\|setfenv" /app/protected/
`);

// ============================================================================
// EXAMPLE 8: Troubleshooting
// ============================================================================
console.log(`
EXAMPLE 8: Troubleshooting Common Issues
════════════════════════════════════════

Problem 1: "GROQ API Key not found"
──────────────────────────────────
Solution:
export GROQ_API_KEY="your-key-here"

Verify:
echo $GROQ_API_KEY

Problem 2: "Obfuscated code won't run"
──────────────────────────────────────
Check:
1. Lua version: lua -v (need 5.1+)
2. Test without metatable: set includeMetatables: false
3. Try basic protection: set level: 'basic'
4. Check for syntax errors first

Problem 3: "Scanner timeout"
───────────────────────────
Solution:
node lua_code_scanner.js large_file.lua --no-ai

Problem 4: "Can't recover XOR keys"
──────────────────────────────────
The file might use:
• Different encryption algorithm
• Hardware-based keys
• Time-based key derivation
• Custom obfuscation

Try: node lua_deobfuscator.js --analyze-only

Problem 5: "Performance issues"
──────────────────────────────
Tips:
• Use 'basic' level instead of 'military'
• Cache decrypted strings
• Profile with: time node script.js
• Monitor memory: node --max-old-space-size=4096 script.js
`);

// ============================================================================
// EXAMPLE 9: File Operations
// ============================================================================
console.log(`
EXAMPLE 9: File Operations
════════════════════════════

Read Lua File:
──────────────
const fs = require('fs');
const code = fs.readFileSync('script.lua', 'utf8');

Write Protected Code:
────────────────────
const result = handler.obfuscateWithInstantTP(code, { level: 'advanced' });
fs.writeFileSync('script_protected.lua', result.code);

Load Report:
───────────
const report = JSON.parse(fs.readFileSync('scan_report.json', 'utf8'));
console.log(report.errorsSummary);

Batch Process:
──────────────
const files = fs.readdirSync('./lua_files').filter(f => f.endsWith('.lua'));

for (const file of files) {
  const code = fs.readFileSync(\`./lua_files/\${file}\`, 'utf8');
  const result = handler.obfuscateWithInstantTP(code, { level: 'advanced' });
  fs.writeFileSync(\`./protected/\${file}\`, result.code);
  console.log(\`Protected: \${file}\`);
}
`);

// ============================================================================
// EXAMPLE 10: Advanced Techniques
// ============================================================================
console.log(`
EXAMPLE 10: Advanced Techniques
═════════════════════════════════

Custom XOR Keys:
────────────────
const customKey = (userID * 48271 + 81) % (2**32);
const result = handler.obfuscateWithInstantTP(code, {
  customXORKey: customKey,
  level: 'advanced'
});

Time-Based Expiration:
─────────────────────
const expiration = Math.floor(Date.now() / 1000) + (30 * 24 * 60 * 60);
const result = handler.obfuscateWithInstantTP(code, {
  expirationTime: expiration,
  level: 'advanced'
});

Code Signing:
─────────────
const crypto = require('crypto');
const signature = crypto
  .createHmac('sha256', process.env.SIGNING_KEY)
  .update(result.code)
  .digest('hex');

fs.writeFileSync('script.lua.sig', signature);

Performance Monitoring:
─────────────────────
const start = Date.now();
const result = handler.obfuscateWithInstantTP(code, { level: 'advanced' });
const duration = Date.now() - start;

console.log(\`
Obfuscation Performance:
• Time: \${duration}ms
• Original size: \${code.length} bytes
• Protected size: \${result.code.length} bytes
• Increase: \${(((result.code.length - code.length) / code.length) * 100).toFixed(2)}%
\`);

Layer Multiple Protections:
─────────────────────────
let protected = code;

// Apply once
protected = handler.obfuscateWithInstantTP(protected, { level: 'advanced' }).code;

// Apply again with different settings
protected = handler.obfuscateWithInstantTP(protected, {
  level: 'basic',
  stringTableXorLevels: 3
}).code;

console.log('Double protection applied!');
`);

// ============================================================================
// Summary
// ============================================================================
console.log(`
═══════════════════════════════════════════════════════════════════════════════

SUMMARY - JavaScript Tools Available
════════════════════════════════════════════════════════════════════════════════

1. advanced_obf_handler.js
   • LuaObfuscationHandler class
   • Obfuscate Lua code at multiple levels
   • Analyze existing obfuscation
   • GROQ AI integration

2. lua_code_scanner.js
   • Scans code for 5+ seconds
   • Detects syntax/semantic errors
   • GROQ AI error detection
   • Automatic error fixing
   • Detailed performance reports

3. lua_deobfuscator.js
   • Analyzes obfuscated code
   • Recovers XOR keys
   • Extracts string tables
   • Detects circular references
   • Security assessment
   • JSON report generation

4. This guide (GUIDE.js)
   • Complete examples
   • Best practices
   • Troubleshooting
   • Advanced techniques
   • File operations

═══════════════════════════════════════════════════════════════════════════════

QUICK START COMMANDS
═══════════════════════════════════════════════════════════════════════════════

# Set API key (required for AI features)
export GROQ_API_KEY="your-groq-api-key"

# Scan code for errors (5+ seconds)
node lua_code_scanner.js mycode.lua

# Analyze obfuscated code
node lua_deobfuscator.js protected.lua

# See this guide
node guide.js

# Use in JavaScript
const Handler = require('./advanced_obf_handler.js');
const handler = new Handler(process.env.GROQ_API_KEY);

═══════════════════════════════════════════════════════════════════════════════

All tools are pure JavaScript (Node.js) with Lua 5.1+ support.
No Python dependencies. Production-ready code.

═══════════════════════════════════════════════════════════════════════════════
`);

module.exports = {
  examples: 'Complete guide - see console output'
};
