#!/usr/bin/env node
/**
 * Practical Examples: Advanced Obfuscation Handler Usage
 * Demonstrates all major features with real-world scenarios
 */

const AdvancedObfuscationHandler = require('./advanced_obf_handler');

// ============================================================================
// EXAMPLE 1: Basic Analysis of Existing Obfuscated Code
// ============================================================================
async function example1_AnalyzeCode() {
  console.log('\n=== EXAMPLE 1: Analyze Obfuscated Code ===\n');

  const handler = new AdvancedObfuscationHandler(process.env.GROQ_API_KEY);

  // Simulated obfuscated code snippet
  const obfuscatedCode = `
    local QC="gkY9XaPv;6vNi}4..."
    local QE=65536
    local QS=(86*7284+65*8371-1109289)%QN
    if Mi<=158 then
      if Mi<=124 then
        if Mi==0 then
          -- instruction 0
        end
      end
    end
  `;

  // Analyze the code
  const analysis = await handler.analyzeInstantTP(obfuscatedCode);

  console.log('Detected Techniques:');
  analysis.techniques.forEach(tech => {
    console.log(`  ✓ ${tech}`);
  });

  console.log(`\nSecurity Level: ${analysis.securityLevel}`);
  console.log(`Instruction Count: ${analysis.instructionCount}`);
  console.log(`XOR Keys Found: ${analysis.xorKeys.length}`);
  console.log(`Environment Checks: ${analysis.environmentChecks.length}`);
  console.log(`Metatables: ${analysis.metatables.length}`);
}

// ============================================================================
// EXAMPLE 2: Apply Basic Obfuscation to Simple Code
// ============================================================================
async function example2_BasicObfuscation() {
  console.log('\n=== EXAMPLE 2: Apply Basic Obfuscation ===\n');

  const handler = new AdvancedObfuscationHandler(process.env.GROQ_API_KEY);

  const sourceCode = `
    function add(a, b)
      return a + b
    end

    function multiply(x, y)
      return x * y
    end

    local result = add(5, 10) * multiply(2, 3)
    print(result)
  `;

  console.log('Original Code:');
  console.log(sourceCode);

  const result = handler.obfuscateWithInstantTP(sourceCode, {
    level: 'basic',
    includeEnvironmentChecks: false,
    includeMetatables: false,
    stringTableXorLevels: 1
  });

  console.log('\nObfuscated Code (Basic):');
  console.log(result.code.substring(0, 500) + '...');
  console.log('\nApplied Techniques:');
  result.metadata.techniques.forEach(tech => {
    console.log(`  • ${tech}`);
  });
}

// ============================================================================
// EXAMPLE 3: Apply Advanced Obfuscation with Full Protection
// ============================================================================
async function example3_AdvancedObfuscation() {
  console.log('\n=== EXAMPLE 3: Apply Advanced Obfuscation ===\n');

  const handler = new AdvancedObfuscationHandler(process.env.GROQ_API_KEY);

  const sourceCode = `
    local function fetchUserData(userId)
      local apiKey = "secret-key-12345"
      local endpoint = "https://api.example.com/users"
      
      -- Make API call
      local response = httpClient.get(endpoint .. "/" .. userId, {
        Authorization = "Bearer " .. apiKey
      })
      
      return response.data
    end

    local userData = fetchUserData(12345)
    return userData
  `;

  console.log('Protecting sensitive API code...\n');

  const result = handler.obfuscateWithInstantTP(sourceCode, {
    level: 'advanced',
    includeEnvironmentChecks: true,
    includeMetatables: true,
    includeControlFlowFlatten: true,
    stringTableXorLevels: 2
  });

  console.log('Protection Summary:');
  console.log(`Original Size: ${sourceCode.length} bytes`);
  console.log(`Obfuscated Size: ${result.code.length} bytes`);
  console.log(`Size Increase: ${(((result.code.length - sourceCode.length) / sourceCode.length) * 100).toFixed(2)}%`);
  console.log('\nApplied Techniques:');
  result.metadata.techniques.forEach(tech => {
    console.log(`  ✓ ${tech}`);
  });
}

// ============================================================================
// EXAMPLE 4: Military-Grade Obfuscation for Security-Critical Code
// ============================================================================
async function example4_MilitaryGradeObfuscation() {
  console.log('\n=== EXAMPLE 4: Military-Grade Protection ===\n');

  const handler = new AdvancedObfuscationHandler(process.env.GROQ_API_KEY);

  const sourceCode = `
    local function validateLicense(licenseKey)
      local checksum = calculateChecksum(licenseKey)
      local isValid = verifyChecksum(checksum)
      
      if not isValid then
        return false, "Invalid license"
      end
      
      local expiryDate = getExpiryDate(licenseKey)
      if os.time() > expiryDate then
        return false, "License expired"
      end
      
      return true, "License valid"
    end
  `;

  console.log('Applying Military-Grade Protection...\n');

  const result = handler.obfuscateWithInstantTP(sourceCode, {
    level: 'military',
    includeEnvironmentChecks: true,
    includeMetatables: true,
    includeControlFlowFlatten: true,
    stringTableXorLevels: 3
  });

  // Generate comprehensive report
  const analysis = handler.analyzeInstantTP(result.code);
  const report = handler.generateReport(analysis, result);

  console.log('Protection Report:');
  console.log(JSON.stringify(report, null, 2));
}

// ============================================================================
// EXAMPLE 5: Batch Process Multiple Files
// ============================================================================
async function example5_BatchProcessing() {
  console.log('\n=== EXAMPLE 5: Batch Processing Multiple Files ===\n');

  const handler = new AdvancedObfuscationHandler(process.env.GROQ_API_KEY);

  const filesToProcess = [
    {
      name: 'auth.lua',
      code: 'function authenticate(username, password) ... end'
    },
    {
      name: 'payment.lua',
      code: 'function processPayment(amount, card) ... end'
    },
    {
      name: 'database.lua',
      code: 'function queryDB(sql, params) ... end'
    }
  ];

  const results = [];

  for (const file of filesToProcess) {
    console.log(`Processing: ${file.name}`);

    const obfuscated = handler.obfuscateWithInstantTP(file.code, {
      level: 'advanced',
      includeEnvironmentChecks: true,
      includeMetatables: true
    });

    const analysis = handler.analyzeInstantTP(obfuscated.code);

    results.push({
      filename: file.name,
      originalSize: file.code.length,
      obfuscatedSize: obfuscated.code.length,
      securityLevel: analysis.securityLevel,
      techniques: analysis.techniques.length
    });

    console.log(`  ✓ Protected as ${analysis.securityLevel}`);
  }

  console.log('\nBatch Processing Summary:');
  console.table(results);
}

// ============================================================================
// EXAMPLE 6: Generate Security Report
// ============================================================================
async function example6_SecurityReport() {
  console.log('\n=== EXAMPLE 6: Generate Security Report ===\n');

  const handler = new AdvancedObfuscationHandler(process.env.GROQ_API_KEY);

  const sourceCode = `
    local config = {
      apiKey = "sk_live_123456",
      secretToken = "token_abc_xyz"
    }
    
    function connectToService()
      return service.connect(config.apiKey, config.secretToken)
    end
  `;

  const obfuscated = handler.obfuscateWithInstantTP(sourceCode, {
    level: 'advanced',
    includeEnvironmentChecks: true,
    includeMetatables: true,
    stringTableXorLevels: 3
  });

  const analysis = handler.analyzeInstantTP(obfuscated.code);
  const report = handler.generateReport(analysis, obfuscated);

  console.log('=== SECURITY ASSESSMENT REPORT ===\n');
  console.log(`Generated: ${report.timestamp}`);
  console.log(`Security Level: ${report.securityLevel}`);
  console.log(`\nDetected Techniques (${report.detectedTechniques.length}):`);
  report.detectedTechniques.forEach(tech => {
    console.log(`  • ${tech}`);
  });

  console.log(`\nApplied Obfuscation (${report.appliedObfuscation.techniques.length} techniques):`);
  report.appliedObfuscation.techniques.forEach(tech => {
    if (tech) console.log(`  ✓ ${tech}`);
  });

  console.log('\nDeployment Recommendations:');
  report.recommendations.forEach((rec, idx) => {
    console.log(`  ${idx + 1}. ${rec}`);
  });

  console.log('\nDeployment Characteristics:');
  Object.entries(report.deploymentHints).forEach(([key, value]) => {
    console.log(`  ${key}: ${value}`);
  });
}

// ============================================================================
// EXAMPLE 7: Compare Protection Levels
// ============================================================================
async function example7_CompareProtectionLevels() {
  console.log('\n=== EXAMPLE 7: Compare Protection Levels ===\n');

  const handler = new AdvancedObfuscationHandler(process.env.GROQ_API_KEY);

  const sourceCode = `function encrypt(data, key) return data ^ key end`;

  const levels = ['basic', 'advanced'];
  const comparison = [];

  for (const level of levels) {
    const result = handler.obfuscateWithInstantTP(sourceCode, {
      level: level,
      includeEnvironmentChecks: level !== 'basic',
      includeMetatables: level !== 'basic',
      stringTableXorLevels: level === 'basic' ? 1 : 2
    });

    const analysis = handler.analyzeInstantTP(result.code);

    comparison.push({
      Level: level.toUpperCase(),
      'Original Size': sourceCode.length,
      'Protected Size': result.code.length,
      'Size +%': (((result.code.length - sourceCode.length) / sourceCode.length) * 100).toFixed(1),
      'Security': analysis.securityLevel,
      'Techniques': result.metadata.techniques.length
    });
  }

  console.log('Protection Level Comparison:\n');
  console.table(comparison);
}

// ============================================================================
// MAIN: Run all examples
// ============================================================================
async function main() {
  console.log('╔════════════════════════════════════════════════════════════╗');
  console.log('║  Advanced Obfuscation Handler - Practical Examples         ║');
  console.log('║  InstantTP/WYnFuscate Technique Demonstrations             ║');
  console.log('╚════════════════════════════════════════════════════════════╝');

  try {
    // Run examples that don't require GROQ API
    await example2_BasicObfuscation();
    await example3_AdvancedObfuscation();
    await example4_MilitaryGradeObfuscation();
    await example5_BatchProcessing();
    await example6_SecurityReport();
    await example7_CompareProtectionLevels();

    // Run examples that require GROQ API if available
    if (process.env.GROQ_API_KEY) {
      await example1_AnalyzeCode();
    } else {
      console.log('\nNote: Set GROQ_API_KEY environment variable to run analysis examples');
    }

  } catch (error) {
    console.error('Error running examples:', error.message);
  }
}

// Run if executed directly
if (require.main === module) {
  main();
}

module.exports = {
  example1_AnalyzeCode,
  example2_BasicObfuscation,
  example3_AdvancedObfuscation,
  example4_MilitaryGradeObfuscation,
  example5_BatchProcessing,
  example6_SecurityReport,
  example7_CompareProtectionLevels
};
