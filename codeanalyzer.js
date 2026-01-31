// codeanalyzer.js - Advanced Code Analysis & Metrics Module
// Provides deep insights, security analysis, complexity metrics, and visualization data

const crypto = require('crypto');

class CodeAnalyzer {
  constructor(groqApiKey = null) {
    this.apiKey = groqApiKey;
    this.baseUrl = 'https://api.groq.com/openai/v1/chat/completions';
  }

  // ==================== CODE METRICS ====================
  
  calculateMetrics(code, language = 'javascript') {
    const metrics = {
      basic: this.getBasicMetrics(code),
      complexity: this.calculateComplexity(code, language),
      quality: this.assessQuality(code, language),
      maintainability: this.calculateMaintainability(code),
      security: this.analyzeSecurityRisks(code),
      performance: this.analyzePerformance(code, language)
    };

    metrics.overallScore = this.calculateOverallScore(metrics);
    metrics.recommendations = this.generateRecommendations(metrics);

    return metrics;
  }

  // Basic code metrics
  getBasicMetrics(code) {
    const lines = code.split('\n');
    const nonEmptyLines = lines.filter(l => l.trim().length > 0);
    const comments = this.countComments(code);
    
    return {
      totalLines: lines.length,
      codeLines: nonEmptyLines.length - comments,
      commentLines: comments,
      blankLines: lines.length - nonEmptyLines.length,
      characters: code.length,
      averageLineLength: Math.round(code.length / lines.length),
      longestLine: Math.max(...lines.map(l => l.length)),
      commentRatio: (comments / nonEmptyLines.length * 100).toFixed(1) + '%'
    };
  }

  // Count comments
  countComments(code) {
    const singleLine = (code.match(/\/\/|--(?!\[)/g) || []).length;
    const multiLineStart = (code.match(/\/\*|--\[\[/g) || []).length;
    return singleLine + (multiLineStart * 3); // Estimate multi-line as 3 lines avg
  }

  // Cyclomatic complexity
  calculateComplexity(code, language) {
    let complexity = 1; // Base complexity
    
    const patterns = language === 'lua' ? [
      /\bif\b/g, /\belseif\b/g, /\bwhile\b/g, /\bfor\b/g, /\brepeat\b/g,
      /\band\b/g, /\bor\b/g, /\?\?/g
    ] : [
      /\bif\b/g, /\belse\s+if\b/g, /\bwhile\b/g, /\bfor\b/g, /\bcase\b/g,
      /&&/g, /\|\|/g, /\?/g, /\bcatch\b/g
    ];

    patterns.forEach(pattern => {
      const matches = code.match(pattern);
      if (matches) complexity += matches.length;
    });

    // Function complexity
    const functions = this.extractFunctions(code, language);
    const avgFunctionComplexity = functions.length > 0 
      ? Math.round(complexity / functions.length) 
      : complexity;

    return {
      cyclomatic: complexity,
      functions: functions.length,
      avgPerFunction: avgFunctionComplexity,
      rating: this.getComplexityRating(complexity),
      details: functions.map(f => ({
        name: f.name,
        complexity: this.calculateFunctionComplexity(f.body),
        lines: f.body.split('\n').length
      }))
    };
  }

  // Extract functions from code
  extractFunctions(code, language) {
    const functions = [];
    
    if (language === 'lua') {
      const regex = /(?:local\s+)?function\s+([a-zA-Z_]\w*)\s*\([^)]*\)([\s\S]*?)end/g;
      let match;
      while ((match = regex.exec(code)) !== null) {
        functions.push({ name: match[1], body: match[2] });
      }
    } else {
      const regex = /function\s+([a-zA-Z_$]\w*)\s*\([^)]*\)\s*\{([\s\S]*?)\}/g;
      let match;
      while ((match = regex.exec(code)) !== null) {
        functions.push({ name: match[1], body: match[2] });
      }
      
      // Arrow functions
      const arrowRegex = /(?:const|let|var)\s+([a-zA-Z_$]\w*)\s*=\s*\([^)]*\)\s*=>\s*\{([\s\S]*?)\}/g;
      while ((match = arrowRegex.exec(code)) !== null) {
        functions.push({ name: match[1], body: match[2] });
      }
    }
    
    return functions;
  }

  // Calculate function complexity
  calculateFunctionComplexity(code) {
    let complexity = 1;
    const patterns = [/\bif\b/g, /\belse\b/g, /\bfor\b/g, /\bwhile\b/g, /&&/g, /\|\|/g];
    patterns.forEach(p => {
      const matches = code.match(p);
      if (matches) complexity += matches.length;
    });
    return complexity;
  }

  // Complexity rating
  getComplexityRating(complexity) {
    if (complexity <= 10) return 'Simple';
    if (complexity <= 20) return 'Moderate';
    if (complexity <= 50) return 'Complex';
    return 'Very Complex';
  }

  // Assess code quality
  assessQuality(code, language) {
    const quality = {
      naming: this.assessNaming(code),
      structure: this.assessStructure(code, language),
      duplication: this.detectDuplication(code),
      style: this.assessStyle(code),
      documentation: this.assessDocumentation(code)
    };

    quality.score = Math.round(
      (quality.naming.score + quality.structure.score + 
       quality.duplication.score + quality.style.score + 
       quality.documentation.score) / 5
    );

    return quality;
  }

  // Assess naming conventions
  assessNaming(code) {
    const identifiers = code.match(/[a-zA-Z_$][\w$]*/g) || [];
    const unique = [...new Set(identifiers)];
    
    let meaningful = 0;
    let snake_case = 0;
    let camelCase = 0;
    let PascalCase = 0;
    let unclear = 0;

    unique.forEach(id => {
      if (id.length <= 2) unclear++;
      else if (/^[a-z_]+$/.test(id)) meaningful++;
      
      if (/^[a-z]+(_[a-z]+)+$/.test(id)) snake_case++;
      if (/^[a-z]+[A-Z]/.test(id)) camelCase++;
      if (/^[A-Z][a-z]/.test(id)) PascalCase++;
    });

    const score = Math.round((meaningful / unique.length) * 100);

    return {
      score,
      meaningful,
      unclear,
      conventions: { snake_case, camelCase, PascalCase },
      rating: score > 80 ? 'Excellent' : score > 60 ? 'Good' : score > 40 ? 'Fair' : 'Poor'
    };
  }

  // Assess code structure
  assessStructure(code, language) {
    const functions = this.extractFunctions(code, language);
    const avgFunctionLength = functions.reduce((sum, f) => 
      sum + f.body.split('\n').length, 0) / Math.max(functions.length, 1);
    
    const nesting = this.calculateMaxNesting(code);
    
    let score = 100;
    if (avgFunctionLength > 50) score -= 20;
    if (avgFunctionLength > 100) score -= 20;
    if (nesting > 4) score -= 15;
    if (nesting > 6) score -= 15;
    if (functions.length === 0 && code.length > 200) score -= 30;

    return {
      score: Math.max(0, score),
      functions: functions.length,
      avgFunctionLength: Math.round(avgFunctionLength),
      maxNesting: nesting,
      rating: score > 80 ? 'Excellent' : score > 60 ? 'Good' : score > 40 ? 'Fair' : 'Poor'
    };
  }

  // Calculate max nesting depth
  calculateMaxNesting(code) {
    let maxDepth = 0;
    let currentDepth = 0;
    
    for (let char of code) {
      if (char === '{' || char === '[') {
        currentDepth++;
        maxDepth = Math.max(maxDepth, currentDepth);
      } else if (char === '}' || char === ']') {
        currentDepth--;
      }
    }
    
    return maxDepth;
  }

  // Detect code duplication
  detectDuplication(code) {
    const lines = code.split('\n').map(l => l.trim()).filter(l => l.length > 10);
    const duplicates = new Map();
    
    lines.forEach(line => {
      duplicates.set(line, (duplicates.get(line) || 0) + 1);
    });

    const duplicatedLines = Array.from(duplicates.entries())
      .filter(([_, count]) => count > 1)
      .reduce((sum, [_, count]) => sum + count, 0);

    const duplicationRatio = (duplicatedLines / lines.length) * 100;
    const score = Math.max(0, 100 - duplicationRatio * 2);

    return {
      score: Math.round(score),
      duplicatedLines,
      totalLines: lines.length,
      ratio: duplicationRatio.toFixed(1) + '%',
      rating: score > 80 ? 'Excellent' : score > 60 ? 'Good' : score > 40 ? 'Fair' : 'Poor'
    };
  }

  // Assess coding style
  assessStyle(code) {
    const hasConsistentIndent = /^(  |\t)/m.test(code);
    const hasTrailingSpaces = /\s+$/m.test(code);
    const hasLongLines = code.split('\n').some(l => l.length > 120);
    const hasProperSpacing = /[a-zA-Z0-9]\{|[a-zA-Z0-9]\(/.test(code);

    let score = 100;
    if (!hasConsistentIndent) score -= 20;
    if (hasTrailingSpaces) score -= 10;
    if (hasLongLines) score -= 15;
    if (hasProperSpacing) score -= 10;

    return {
      score: Math.max(0, score),
      consistentIndent: hasConsistentIndent,
      trailingSpaces: !hasTrailingSpaces,
      reasonableLineLength: !hasLongLines,
      properSpacing: !hasProperSpacing,
      rating: score > 80 ? 'Excellent' : score > 60 ? 'Good' : score > 40 ? 'Fair' : 'Poor'
    };
  }

  // Assess documentation
  assessDocumentation(code) {
    const comments = this.countComments(code);
    const functions = this.extractFunctions(code, 'auto');
    const documentedFunctions = functions.filter(f => 
      code.indexOf(f.name) > 0 && 
      code.substring(Math.max(0, code.indexOf(f.name) - 100), code.indexOf(f.name)).includes('//')
    ).length;

    const commentRatio = (comments / code.split('\n').length) * 100;
    let score = Math.min(commentRatio * 5, 100);

    return {
      score: Math.round(score),
      totalComments: comments,
      documentedFunctions,
      totalFunctions: functions.length,
      ratio: commentRatio.toFixed(1) + '%',
      rating: score > 80 ? 'Excellent' : score > 60 ? 'Good' : score > 40 ? 'Fair' : 'Poor'
    };
  }

  // Calculate maintainability index
  calculateMaintainability(code) {
    const halstead = this.calculateHalstead(code);
    const lines = code.split('\n').length;
    const complexity = this.calculateComplexity(code, 'auto').cyclomatic;

    // Maintainability Index formula
    const MI = Math.max(0, (171 - 5.2 * Math.log(halstead.volume) - 
                             0.23 * complexity - 16.2 * Math.log(lines)) * 100 / 171);

    return {
      index: Math.round(MI),
      halstead,
      rating: MI > 85 ? 'High' : MI > 65 ? 'Moderate' : MI > 40 ? 'Low' : 'Very Low',
      recommendation: MI > 65 ? 'Easy to maintain' : 'Consider refactoring'
    };
  }

  // Halstead metrics
  calculateHalstead(code) {
    const operators = code.match(/[\+\-\*\/\%\=\<\>\&\|\!\?\:]/g) || [];
    const operands = code.match(/[a-zA-Z_$][\w$]*/g) || [];
    
    const uniqueOperators = new Set(operators).size;
    const uniqueOperands = new Set(operands).size;
    
    const n1 = uniqueOperators;
    const n2 = uniqueOperands;
    const N1 = operators.length;
    const N2 = operands.length;
    
    const vocabulary = n1 + n2;
    const length = N1 + N2;
    const volume = length * Math.log2(vocabulary || 1);
    const difficulty = (n1 / 2) * (N2 / (n2 || 1));
    const effort = difficulty * volume;

    return {
      vocabulary,
      length,
      volume: Math.round(volume),
      difficulty: Math.round(difficulty),
      effort: Math.round(effort)
    };
  }

  // Analyze security risks
  analyzeSecurityRisks(code) {
    const risks = {
      critical: [],
      high: [],
      medium: [],
      low: []
    };

    const patterns = [
      { pattern: /eval\s*\(/g, level: 'critical', desc: 'Dangerous eval() usage' },
      { pattern: /exec\s*\(/g, level: 'critical', desc: 'Command execution' },
      { pattern: /innerHTML\s*=/g, level: 'high', desc: 'XSS vulnerability' },
      { pattern: /document\.write/g, level: 'high', desc: 'document.write usage' },
      { pattern: /require\s*\(\s*['"]child_process['"]\s*\)/g, level: 'critical', desc: 'Shell command execution' },
      { pattern: /(?:password|token|api[_-]?key)\s*=\s*['"]/gi, level: 'high', desc: 'Hardcoded credentials' },
      { pattern: /Math\.random\s*\(\s*\)/g, level: 'medium', desc: 'Weak random number generation' },
      { pattern: /http:\/\//g, level: 'medium', desc: 'Insecure HTTP usage' },
      { pattern: /setTimeout|setInterval/g, level: 'low', desc: 'Timing functions' }
    ];

    patterns.forEach(({ pattern, level, desc }) => {
      const matches = code.match(pattern);
      if (matches) {
        risks[level].push({ description: desc, count: matches.length });
      }
    });

    const totalRisks = risks.critical.length + risks.high.length + risks.medium.length + risks.low.length;
    const score = Math.max(0, 100 - (risks.critical.length * 30 + risks.high.length * 20 + 
                                      risks.medium.length * 10 + risks.low.length * 5));

    return {
      score: Math.round(score),
      risks,
      totalRisks,
      rating: score > 90 ? 'Secure' : score > 70 ? 'Moderate' : score > 50 ? 'Risky' : 'Vulnerable'
    };
  }

  // Analyze performance
  analyzePerformance(code, language) {
    const issues = [];
    
    // Check for performance anti-patterns
    if (code.match(/for.*for.*for/s)) {
      issues.push({ type: 'Triple nested loop', impact: 'High', suggestion: 'Consider optimization' });
    }
    
    if (code.match(/\+\s*=.*\+/g)) {
      issues.push({ type: 'String concatenation in loop', impact: 'Medium', suggestion: 'Use array join' });
    }
    
    if (code.match(/\.length/g)?.length > 20) {
      issues.push({ type: 'Repeated length access', impact: 'Low', suggestion: 'Cache length values' });
    }

    if (language === 'javascript' && code.match(/var /g)) {
      issues.push({ type: 'var usage', impact: 'Low', suggestion: 'Use const/let' });
    }

    const score = Math.max(0, 100 - issues.length * 15);

    return {
      score: Math.round(score),
      issues,
      rating: score > 85 ? 'Excellent' : score > 65 ? 'Good' : score > 40 ? 'Fair' : 'Poor'
    };
  }

  // Calculate overall score
  calculateOverallScore(metrics) {
    const weights = {
      complexity: 0.2,
      quality: 0.3,
      maintainability: 0.2,
      security: 0.2,
      performance: 0.1
    };

    const score = 
      metrics.complexity.cyclomatic <= 20 ? 80 : 60 * weights.complexity +
      metrics.quality.score * weights.quality +
      metrics.maintainability.index * weights.maintainability +
      metrics.security.score * weights.security +
      metrics.performance.score * weights.performance;

    return {
      score: Math.round(score),
      grade: score > 90 ? 'A' : score > 80 ? 'B' : score > 70 ? 'C' : score > 60 ? 'D' : 'F',
      rating: score > 85 ? 'Excellent' : score > 70 ? 'Good' : score > 55 ? 'Fair' : 'Poor'
    };
  }

  // Generate recommendations
  generateRecommendations(metrics) {
    const recommendations = [];

    if (metrics.complexity.cyclomatic > 20) {
      recommendations.push('Reduce cyclomatic complexity by breaking down complex functions');
    }

    if (metrics.quality.naming.score < 60) {
      recommendations.push('Improve variable naming for better code readability');
    }

    if (metrics.quality.duplication.duplicatedLines > 10) {
      recommendations.push('Extract duplicated code into reusable functions');
    }

    if (metrics.security.risks.critical.length > 0) {
      recommendations.push('CRITICAL: Address security vulnerabilities immediately');
    }

    if (metrics.quality.documentation.score < 40) {
      recommendations.push('Add more comments and documentation');
    }

    if (metrics.maintainability.index < 65) {
      recommendations.push('Refactor to improve maintainability');
    }

    if (metrics.performance.issues.length > 0) {
      recommendations.push('Optimize performance bottlenecks');
    }

    return recommendations;
  }

  // ==================== AI-POWERED ANALYSIS ====================
  
  async explainCode(code, language = 'javascript') {
    if (!this.apiKey) {
      throw new Error('AI explanation requires GROQ_API_KEY');
    }

    const systemPrompt = `You are an expert code explainer. Provide clear, concise explanations of code.

RULES:
1. Explain what the code does in simple terms
2. Identify the main purpose and logic flow
3. Point out any notable patterns or techniques
4. Keep explanation under 200 words
5. Use bullet points for clarity`;

    const prompt = `Explain this ${language} code:

\`\`\`${language}
${code.substring(0, 3000)}
\`\`\`

Provide:
1. Main purpose
2. Key functionality
3. Notable features`;

    try {
      const response = await fetch(this.baseUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: prompt }
          ],
          max_tokens: 1024,
          temperature: 0.3
        })
      });

      const data = await response.json();
      return data.choices[0].message.content;
    } catch (error) {
      throw new Error(`AI explanation failed: ${error.message}`);
    }
  }

  async suggestRefactoring(code, metrics, language = 'javascript') {
    if (!this.apiKey) {
      throw new Error('AI refactoring requires GROQ_API_KEY');
    }

    const systemPrompt = `You are an expert code refactoring advisor.

Analyze code and suggest specific improvements based on:
- High complexity
- Poor naming
- Code duplication
- Security issues
- Performance problems

Provide actionable, specific suggestions.`;

    const issues = [
      metrics.complexity.cyclomatic > 20 ? `High complexity: ${metrics.complexity.cyclomatic}` : null,
      metrics.quality.score < 60 ? `Low quality score: ${metrics.quality.score}` : null,
      metrics.security.totalRisks > 0 ? `${metrics.security.totalRisks} security risks` : null
    ].filter(Boolean);

    const prompt = `Suggest refactoring for this ${language} code:

Issues identified:
${issues.join('\n')}

Code:
\`\`\`${language}
${code.substring(0, 2500)}
\`\`\`

Provide 3-5 specific refactoring suggestions.`;

    try {
      const response = await fetch(this.baseUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: prompt }
          ],
          max_tokens: 1500,
          temperature: 0.2
        })
      });

      const data = await response.json();
      return data.choices[0].message.content;
    } catch (error) {
      throw new Error(`AI refactoring failed: ${error.message}`);
    }
  }

  // ==================== MALWARE & BACKDOOR DETECTION ====================
  
  detectMalware(code) {
    const malwarePatterns = [
      { pattern: /exec\s*\(\s*["']rm\s+-rf/gi, severity: 'CRITICAL', type: 'Destructive command' },
      { pattern: /curl.*\|\s*bash/gi, severity: 'CRITICAL', type: 'Remote code execution' },
      { pattern: /eval\s*\(\s*atob\s*\(/gi, severity: 'CRITICAL', type: 'Obfuscated eval' },
      { pattern: /crypto\.createCipher/gi, severity: 'HIGH', type: 'Encryption (potential ransomware)' },
      { pattern: /process\.env\.HOME/gi, severity: 'MEDIUM', type: 'Home directory access' },
      { pattern: /child_process\.spawn.*sh/gi, severity: 'HIGH', type: 'Shell spawning' },
      { pattern: /\$\(.*\)/g, severity: 'MEDIUM', type: 'Command substitution' },
      { pattern: /base64.*eval/gi, severity: 'HIGH', type: 'Base64 encoded execution' }
    ];

    const backdoorPatterns = [
      { pattern: /nc\s+-l.*-e/gi, severity: 'CRITICAL', type: 'Netcat backdoor' },
      { pattern: /\/bin\/bash.*-i/gi, severity: 'CRITICAL', type: 'Interactive shell' },
      { pattern: /socket\.connect.*\d+\.\d+\.\d+\.\d+/gi, severity: 'HIGH', type: 'Suspicious network connection' },
      { pattern: /setInterval.*http/gi, severity: 'MEDIUM', type: 'Periodic HTTP beacon' },
      { pattern: /btoa\s*\(\s*document\.cookie/gi, severity: 'HIGH', type: 'Cookie theft' }
    ];

    const findings = [];
    
    [...malwarePatterns, ...backdoorPatterns].forEach(({ pattern, severity, type }) => {
      const matches = code.match(pattern);
      if (matches) {
        findings.push({
          severity,
          type,
          count: matches.length,
          samples: matches.slice(0, 2)
        });
      }
    });

    const criticalCount = findings.filter(f => f.severity === 'CRITICAL').length;
    const highCount = findings.filter(f => f.severity === 'HIGH').length;
    
    const threatLevel = criticalCount > 0 ? 'CRITICAL' : 
                        highCount > 2 ? 'HIGH' : 
                        highCount > 0 ? 'MEDIUM' : 
                        findings.length > 0 ? 'LOW' : 'NONE';

    return {
      threatLevel,
      findings,
      totalFindings: findings.length,
      isSafe: findings.length === 0,
      recommendation: threatLevel === 'CRITICAL' ? 'DO NOT RUN - Immediate threat' :
                       threatLevel === 'HIGH' ? 'Review carefully before use' :
                       threatLevel === 'MEDIUM' ? 'Verify patterns are legitimate' :
                       'Appears safe'
    };
  }

  // ==================== CODE COMPARISON ====================
  
  compareCode(code1, code2) {
    const metrics1 = this.calculateMetrics(code1);
    const metrics2 = this.calculateMetrics(code2);

    const differences = {
      lines: {
        before: metrics1.basic.totalLines,
        after: metrics2.basic.totalLines,
        change: metrics2.basic.totalLines - metrics1.basic.totalLines,
        percentChange: ((metrics2.basic.totalLines / metrics1.basic.totalLines - 1) * 100).toFixed(1) + '%'
      },
      complexity: {
        before: metrics1.complexity.cyclomatic,
        after: metrics2.complexity.cyclomatic,
        change: metrics2.complexity.cyclomatic - metrics1.complexity.cyclomatic,
        improved: metrics2.complexity.cyclomatic < metrics1.complexity.cyclomatic
      },
      quality: {
        before: metrics1.quality.score,
        after: metrics2.quality.score,
        change: metrics2.quality.score - metrics1.quality.score,
        improved: metrics2.quality.score > metrics1.quality.score
      },
      security: {
        before: metrics1.security.score,
        after: metrics2.security.score,
        change: metrics2.security.score - metrics1.security.score,
        improved: metrics2.security.score > metrics1.security.score
      },
      maintainability: {
        before: metrics1.maintainability.index,
        after: metrics2.maintainability.index,
        change: metrics2.maintainability.index - metrics1.maintainability.index,
        improved: metrics2.maintainability.index > metrics1.maintainability.index
      }
    };

    const improvements = [];
    const regressions = [];

    Object.entries(differences).forEach(([key, data]) => {
      if (data.improved === true) {
        improvements.push(key);
      } else if (data.improved === false) {
        regressions.push(key);
      }
    });

    return {
      differences,
      improvements,
      regressions,
      overallImprovement: improvements.length > regressions.length,
      summary: `${improvements.length} improvements, ${regressions.length} regressions`
    };
  }

  // ==================== GENERATE HTML REPORT ====================
  
  generateHTMLReport(metrics, code, filename = 'unknown') {
    const timestamp = new Date().toISOString();
    
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Code Analysis Report - ${filename}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: #f5f5f5;
      padding: 20px;
      line-height: 1.6;
    }
    .container { max-width: 1200px; margin: 0 auto; background: white; padding: 30px; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
    h1 { color: #333; margin-bottom: 10px; }
    h2 { color: #555; margin-top: 30px; margin-bottom: 15px; border-bottom: 2px solid #e0e0e0; padding-bottom: 8px; }
    .header { margin-bottom: 30px; }
    .timestamp { color: #888; font-size: 0.9em; }
    .score-card { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px; margin: 20px 0; }
    .score { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; border-radius: 8px; text-align: center; }
    .score-value { font-size: 3em; font-weight: bold; }
    .score-label { font-size: 0.9em; opacity: 0.9; margin-top: 5px; }
    .metric-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 15px; margin: 20px 0; }
    .metric { background: #f9f9f9; padding: 15px; border-radius: 6px; border-left: 4px solid #667eea; }
    .metric-title { font-weight: bold; color: #333; margin-bottom: 8px; }
    .metric-value { color: #666; }
    .grade-A { background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%); }
    .grade-B { background: linear-gradient(135deg, #2193b0 0%, #6dd5ed 100%); }
    .grade-C { background: linear-gradient(135deg, #f2994a 0%, #f2c94c 100%); }
    .grade-D { background: linear-gradient(135deg, #eb3349 0%, #f45c43 100%); }
    .grade-F { background: linear-gradient(135deg, #c31432 0%, #240b36 100%); }
    .recommendations { background: #fff3cd; border: 1px solid #ffc107; padding: 15px; border-radius: 6px; margin: 20px 0; }
    .recommendations h3 { color: #856404; margin-bottom: 10px; }
    .recommendations li { margin: 5px 0; color: #856404; }
    .risk-critical { color: #d32f2f; font-weight: bold; }
    .risk-high { color: #f57c00; font-weight: bold; }
    .risk-medium { color: #fbc02d; font-weight: bold; }
    .risk-low { color: #388e3c; font-weight: bold; }
    table { width: 100%; border-collapse: collapse; margin: 15px 0; }
    th, td { padding: 12px; text-align: left; border-bottom: 1px solid #e0e0e0; }
    th { background: #f5f5f5; font-weight: 600; }
    .footer { margin-top: 40px; text-align: center; color: #888; font-size: 0.9em; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>📊 Code Analysis Report</h1>
      <p class="timestamp">Generated: ${timestamp}</p>
      <p class="timestamp">File: ${filename}</p>
    </div>

    <div class="score-card">
      <div class="score grade-${metrics.overallScore.grade}">
        <div class="score-value">${metrics.overallScore.score}</div>
        <div class="score-label">Overall Score</div>
        <div class="score-label">Grade: ${metrics.overallScore.grade}</div>
      </div>
      <div class="score" style="background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);">
        <div class="score-value">${metrics.complexity.cyclomatic}</div>
        <div class="score-label">Complexity</div>
        <div class="score-label">${metrics.complexity.rating}</div>
      </div>
      <div class="score" style="background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);">
        <div class="score-value">${metrics.quality.score}</div>
        <div class="score-label">Quality Score</div>
      </div>
      <div class="score" style="background: linear-gradient(135deg, #43e97b 0%, #38f9d7 100%);">
        <div class="score-value">${metrics.maintainability.index}</div>
        <div class="score-label">Maintainability</div>
      </div>
    </div>

    ${metrics.recommendations.length > 0 ? `
    <div class="recommendations">
      <h3>⚠️ Recommendations</h3>
      <ul>
        ${metrics.recommendations.map(r => `<li>${r}</li>`).join('')}
      </ul>
    </div>
    ` : ''}

    <h2>📏 Basic Metrics</h2>
    <div class="metric-grid">
      <div class="metric">
        <div class="metric-title">Total Lines</div>
        <div class="metric-value">${metrics.basic.totalLines}</div>
      </div>
      <div class="metric">
        <div class="metric-title">Code Lines</div>
        <div class="metric-value">${metrics.basic.codeLines}</div>
      </div>
      <div class="metric">
        <div class="metric-title">Comment Lines</div>
        <div class="metric-value">${metrics.basic.commentLines}</div>
      </div>
      <div class="metric">
        <div class="metric-title">Comment Ratio</div>
        <div class="metric-value">${metrics.basic.commentRatio}</div>
      </div>
    </div>

    <h2>🔄 Complexity Analysis</h2>
    <div class="metric-grid">
      <div class="metric">
        <div class="metric-title">Cyclomatic Complexity</div>
        <div class="metric-value">${metrics.complexity.cyclomatic} (${metrics.complexity.rating})</div>
      </div>
      <div class="metric">
        <div class="metric-title">Functions</div>
        <div class="metric-value">${metrics.complexity.functions}</div>
      </div>
      <div class="metric">
        <div class="metric-title">Avg per Function</div>
        <div class="metric-value">${metrics.complexity.avgPerFunction}</div>
      </div>
    </div>

    ${metrics.complexity.details.length > 0 ? `
    <h3>Function Complexity Breakdown</h3>
    <table>
      <tr><th>Function</th><th>Complexity</th><th>Lines</th></tr>
      ${metrics.complexity.details.map(f => `
        <tr>
          <td>${f.name}</td>
          <td>${f.complexity}</td>
          <td>${f.lines}</td>
        </tr>
      `).join('')}
    </table>
    ` : ''}

    <h2>🛡️ Security Analysis</h2>
    <div class="metric">
      <div class="metric-title">Security Score: ${metrics.security.score}/100</div>
      <div class="metric-value">${metrics.security.rating}</div>
    </div>
    ${Object.entries(metrics.security.risks).map(([level, risks]) => 
      risks.length > 0 ? `
        <h3 class="risk-${level}">${level.toUpperCase()} Risks (${risks.length})</h3>
        <ul>
          ${risks.map(r => `<li>${r.description} (${r.count}x)</li>`).join('')}
        </ul>
      ` : ''
    ).join('')}

    <h2>⚡ Performance Analysis</h2>
    <div class="metric">
      <div class="metric-title">Performance Score: ${metrics.performance.score}/100</div>
      <div class="metric-value">${metrics.performance.rating}</div>
    </div>
    ${metrics.performance.issues.length > 0 ? `
    <h3>Issues Found</h3>
    <table>
      <tr><th>Type</th><th>Impact</th><th>Suggestion</th></tr>
      ${metrics.performance.issues.map(i => `
        <tr>
          <td>${i.type}</td>
          <td>${i.impact}</td>
          <td>${i.suggestion}</td>
        </tr>
      `).join('')}
    </table>
    ` : '<p>No performance issues detected.</p>'}

    <div class="footer">
      <p>Generated by Goosefuscator Bot v10.0.0</p>
      <p>Advanced Code Analysis Engine</p>
    </div>
  </div>
</body>
</html>`;
  }
}

module.exports = CodeAnalyzer;
