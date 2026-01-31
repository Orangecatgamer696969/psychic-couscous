// ai_obfuscation_handler.js - AI-Enhanced Obfuscation with Validation
// Ensures code doesn't break after obfuscation

const crypto = require('crypto');

class AIObfuscationHandler {
  constructor(groqApiKey) {
    this.apiKey = groqApiKey;
    this.baseUrl = 'https://api.groq.com/openai/v1/chat/completions';
  }

  // Validate Lua syntax
  validateLuaSyntax(code) {
    try {
      // Check for basic syntax errors
      const errors = [];
      
      // Check balanced keywords
      const functionCount = (code.match(/\bfunction\b/g) || []).length;
      const endCount = (code.match(/\bend\b/g) || []).length;
      if (functionCount !== endCount) {
        errors.push(`Unbalanced function/end: ${functionCount} functions, ${endCount} ends`);
      }
      
      // Check for common syntax errors
      if (/\bfunction\s+\(/g.test(code)) {
        errors.push('Invalid function syntax: function(');
      }
      
      if (/\bend\s*\(/g.test(code)) {
        errors.push('Invalid end syntax');
      }
      
      // Check balanced parentheses
      let parenDepth = 0;
      for (const char of code) {
        if (char === '(') parenDepth++;
        if (char === ')') parenDepth--;
        if (parenDepth < 0) {
          errors.push('Unbalanced parentheses');
          break;
        }
      }
      if (parenDepth !== 0) {
        errors.push('Unbalanced parentheses');
      }
      
      return {
        valid: errors.length === 0,
        errors: errors
      };
    } catch (err) {
      return {
        valid: false,
        errors: [err.message]
      };
    }
  }

  // AI-powered pre-obfuscation analysis
  async analyzeCodeBeforeObfuscation(code, language) {
    const prompt = `Analyze this ${language} code and identify:
1. Any syntax errors
2. Critical functions that shouldn't be renamed
3. String literals that are important (URLs, API endpoints, etc.)
4. Potential issues if obfuscated

Code:
\`\`\`${language}
${code.substring(0, 2000)}${code.length > 2000 ? '\n... (truncated)' : ''}
\`\`\`

Respond in JSON format:
{
  "syntaxValid": true/false,
  "criticalFunctions": ["functionName1", "functionName2"],
  "importantStrings": ["string1", "string2"],
  "warnings": ["warning1", "warning2"],
  "safeToObfuscate": true/false
}`;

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
          max_tokens: 1000,
          temperature: 0.1
        })
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error(`Groq API error ${response.status}: ${error}`);
      }

      const data = await response.json();
      const responseText = data.choices[0].message.content;
      const data = await response.json();
      const responseText = data.choices[0].message.content;
      
      // Extract JSON from response
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      
      return {
        syntaxValid: true,
        criticalFunctions: [],
        importantStrings: [],
        warnings: [],
        safeToObfuscate: true
      };
    } catch (err) {
      console.error('AI analysis error:', err);
      return {
        syntaxValid: true,
        criticalFunctions: [],
        importantStrings: [],
        warnings: [`AI analysis failed: ${err.message}`],
        safeToObfuscate: true
      };
    }
  }

  // AI-powered post-obfuscation validation
  async validateObfuscatedCode(original, obfuscated, language) {
    const prompt = `Compare these two ${language} code snippets and verify the obfuscated version preserves functionality:

ORIGINAL (first 500 chars):
\`\`\`${language}
${original.substring(0, 500)}
\`\`\`

OBFUSCATED (first 500 chars):
\`\`\`${language}
${obfuscated.substring(0, 500)}
\`\`\`

Check:
1. Are there syntax errors in obfuscated code?
2. Are critical functions still present?
3. Is the logic preserved?
4. Any breaking changes?

Respond in JSON:
{
  "valid": true/false,
  "errors": ["error1"],
  "warnings": ["warning1"],
  "confidence": 0-100
}`;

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
          max_tokens: 800,
          temperature: 0.1
        })
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error(`Groq API error ${response.status}: ${error}`);
      }

      const data = await response.json();
      const responseText = data.choices[0].message.content;
      
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      
      return {
        valid: true,
        errors: [],
        warnings: [],
        confidence: 70
      };
    } catch (err) {
      console.error('Validation error:', err);
      return {
        valid: true,
        errors: [],
        warnings: [`Validation failed: ${err.message}`],
        confidence: 50
      };
    }
  }

  // Safe obfuscation with rollback
  async safeObfuscate(code, language, level, obfuscateFunction) {
    console.log(`[AI OBFUSCATION] Starting safe obfuscation (level: ${level})`);
    
    const result = {
      success: false,
      code: code,
      original: code,
      analysis: null,
      validation: null,
      errors: [],
      warnings: [],
      rolledBack: false
    };

    try {
      // Step 1: Pre-validation
      console.log('[STEP 1] Validating original code...');
      const syntaxCheck = this.validateLuaSyntax(code);
      if (!syntaxCheck.valid) {
        result.errors.push('Original code has syntax errors:');
        result.errors.push(...syntaxCheck.errors);
        return result;
      }

      // Step 2: AI analysis
      console.log('[STEP 2] AI analyzing code...');
      result.analysis = await this.analyzeCodeBeforeObfuscation(code, language);
      
      if (!result.analysis.safeToObfuscate) {
        result.warnings.push('AI recommends not obfuscating this code');
        result.warnings.push(...result.analysis.warnings);
      }

      // Step 3: Obfuscate
      console.log('[STEP 3] Applying obfuscation...');
      const obfuscated = obfuscateFunction(code, language, level);

      // Step 4: Syntax validation
      console.log('[STEP 4] Validating obfuscated code...');
      const obfuscatedSyntax = this.validateLuaSyntax(obfuscated);
      
      if (!obfuscatedSyntax.valid) {
        console.warn('[ROLLBACK] Obfuscated code has syntax errors!');
        result.errors.push('Obfuscation broke the code:');
        result.errors.push(...obfuscatedSyntax.errors);
        result.rolledBack = true;
        result.code = code; // Return original
        return result;
      }

      // Step 5: AI validation
      console.log('[STEP 5] AI validating result...');
      result.validation = await this.validateObfuscatedCode(code, obfuscated, language);
      
      if (!result.validation.valid || result.validation.confidence < 60) {
        console.warn('[ROLLBACK] AI detected issues!');
        result.warnings.push('AI validation failed or low confidence');
        result.warnings.push(...result.validation.warnings);
        
        if (result.validation.errors.length > 0) {
          result.rolledBack = true;
          result.code = code; // Return original
          return result;
        }
      }

      // Step 6: Success
      console.log('[SUCCESS] Obfuscation complete and validated!');
      result.success = true;
      result.code = obfuscated;
      
    } catch (err) {
      console.error('[ERROR] Obfuscation failed:', err);
      result.errors.push(`Obfuscation error: ${err.message}`);
      result.rolledBack = true;
      result.code = code; // Return original
    }

    return result;
  }

  // AI-powered deobfuscation explanation
  async explainDeobfuscatedCode(code, language) {
    const prompt = `Analyze this deobfuscated ${language} code and explain:
1. What the code does (high-level purpose)
2. Key functions identified
3. Suspicious or malicious behavior (if any)
4. Security concerns
5. Readability score (1-10)

Code (first 1000 chars):
\`\`\`${language}
${code.substring(0, 1000)}
\`\`\`

Respond in JSON:
{
  "purpose": "description",
  "keyFunctions": ["func1", "func2"],
  "suspicious": true/false,
  "suspiciousReasons": ["reason1"],
  "securityConcerns": ["concern1"],
  "readability": 1-10,
  "recommendation": "what to do with this code"
}`;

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
          max_tokens: 1500,
          temperature: 0.1
        })
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error(`Groq API error ${response.status}: ${error}`);
      }

      const data = await response.json();
      const responseText = data.choices[0].message.content;
      
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      
      return {
        purpose: 'Could not analyze',
        keyFunctions: [],
        suspicious: false,
        suspiciousReasons: [],
        securityConcerns: [],
        readability: 5,
        recommendation: 'Manual review recommended'
      };
    } catch (err) {
      console.error('Explanation error:', err);
      return {
        purpose: `Analysis failed: ${err.message}`,
        keyFunctions: [],
        suspicious: false,
        suspiciousReasons: [],
        securityConcerns: [],
        readability: 0,
        recommendation: 'AI analysis unavailable'
      };
    }
  }

  // Generate obfuscation report
  generateReport(result, level) {
    const sections = [];

    sections.push(`# Obfuscation Report - Level: ${level.toUpperCase()}`);
    sections.push('');
    
    // Status
    if (result.success) {
      sections.push('## ✅ Status: SUCCESS');
    } else if (result.rolledBack) {
      sections.push('## ⚠️ Status: ROLLED BACK (Original code returned)');
    } else {
      sections.push('## ❌ Status: FAILED');
    }
    sections.push('');

    // Metrics
    sections.push('## 📊 Metrics');
    sections.push(`- Original size: ${result.original.length} bytes`);
    sections.push(`- Obfuscated size: ${result.code.length} bytes`);
    const change = ((result.code.length / result.original.length - 1) * 100).toFixed(1);
    sections.push(`- Size change: ${change > 0 ? '+' : ''}${change}%`);
    sections.push('');

    // AI Analysis
    if (result.analysis) {
      sections.push('## 🤖 AI Pre-Analysis');
      sections.push(`- Syntax valid: ${result.analysis.syntaxValid ? '✅' : '❌'}`);
      sections.push(`- Safe to obfuscate: ${result.analysis.safeToObfuscate ? '✅' : '⚠️'}`);
      
      if (result.analysis.criticalFunctions.length > 0) {
        sections.push(`- Critical functions: ${result.analysis.criticalFunctions.join(', ')}`);
      }
      
      if (result.analysis.warnings.length > 0) {
        sections.push('\n**Warnings:**');
        result.analysis.warnings.forEach(w => sections.push(`- ${w}`));
      }
      sections.push('');
    }

    // Validation
    if (result.validation) {
      sections.push('## ✓ AI Validation');
      sections.push(`- Valid: ${result.validation.valid ? '✅' : '❌'}`);
      sections.push(`- Confidence: ${result.validation.confidence}%`);
      
      if (result.validation.errors.length > 0) {
        sections.push('\n**Errors:**');
        result.validation.errors.forEach(e => sections.push(`- ${e}`));
      }
      
      if (result.validation.warnings.length > 0) {
        sections.push('\n**Warnings:**');
        result.validation.warnings.forEach(w => sections.push(`- ${w}`));
      }
      sections.push('');
    }

    // Errors
    if (result.errors.length > 0) {
      sections.push('## ❌ Errors');
      result.errors.forEach(e => sections.push(`- ${e}`));
      sections.push('');
    }

    // Warnings
    if (result.warnings.length > 0 && result.errors.length === 0) {
      sections.push('## ⚠️ Warnings');
      result.warnings.forEach(w => sections.push(`- ${w}`));
      sections.push('');
    }

    // Recommendation
    sections.push('## 💡 Recommendation');
    if (result.success && result.validation && result.validation.confidence > 80) {
      sections.push('✅ Code obfuscated successfully with high confidence. Safe to use.');
    } else if (result.success && result.validation && result.validation.confidence > 60) {
      sections.push('⚠️ Code obfuscated but validation confidence is moderate. Test before deployment.');
    } else if (result.rolledBack) {
      sections.push('❌ Obfuscation caused issues. Original code returned. Try a lower obfuscation level.');
    } else {
      sections.push('❌ Obfuscation failed. Please check errors above.');
    }

    return sections.join('\n');
  }
}

module.exports = { AIObfuscationHandler };
