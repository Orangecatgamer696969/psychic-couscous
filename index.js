const Discord = require('discord.js');
const crypto = require('crypto');
const fs = require('fs').promises;
const path = require('path');
const express = require('express');
const http = require('http');
const axios = require('axios');

// Import new handlers
const AdvancedObfuscator = require('./obfuscatehandler.js');
const { AIDeobfuscator } = require('./deobfuscatehandler_v3.js');

// ==================== CONFIGURATION ====================
const CONFIG = {
  PREFIX: '!',
  MAX_FILE_SIZE: 10 * 1024 * 1024,
  ALLOWED_EXTENSIONS: ['.js', '.lua', '.ts', '.jsx', '.tsx', '.py', '.txt', '.json', '.html', '.css', '.c', '.cpp', '.go', '.rs', '.java'],
  TEMP_DIR: path.join(__dirname, 'temp'),
  OUTPUT_DIR: path.join(__dirname, 'output'),
  LOGS_DIR: path.join(__dirname, 'logs'),
  BOT_NAME: 'Goosefuscator',
  VERSION: 'v8.1.0',
  PORT: 3000,
  RATE_LIMIT_WINDOW: 60000,
  RATE_LIMIT_MAX: 20,
};

// ==================== ENVIRONMENT VALIDATION ====================
const DISCORD_TOKEN = process.env.DISCORD_TOKEN;
const GROQ_API_KEY = process.env.GROQ_API_KEY;

if (!DISCORD_TOKEN) {
  console.error('[ERROR] DISCORD_TOKEN not found in environment variables!');
  process.exit(1);
}

if (!GROQ_API_KEY) {
  console.warn('[WARNING] GROQ_API_KEY not found - AI features will be limited!');
}

// ==================== DISCORD CLIENT SETUP ====================
const client = new Discord.Client({
  intents: [
    Discord.GatewayIntentBits.Guilds,
    Discord.GatewayIntentBits.GuildMessages,
    Discord.GatewayIntentBits.MessageContent,
  ],
});

// ==================== STATE MANAGEMENT ====================
const state = {
  botStats: {
    uptime: 0,
    obfuscations: 0,
    deobfuscations: 0,
    aiQueries: 0,
    scans: 0,
    beautifications: 0,
    minifications: 0,
    startTime: Date.now(),
    status: 'starting',
    totalUsers: 0,
    commandsRun: 0,
  },
  userRateLimits: new Map(),
  conversations: new Map(),
  userStats: new Map(),
};

// Initialize handlers
const obfuscator = new AdvancedObfuscator({ addWatermark: true });
const deobfuscator = new AIDeobfuscator(GROQ_API_KEY);

// ==================== UTILITIES ====================
class RateLimiter {
  static check(userId) {
    const now = Date.now();
    const userLimit = state.userRateLimits.get(userId) || {
      count: 0,
      resetTime: now + CONFIG.RATE_LIMIT_WINDOW,
    };

    if (now > userLimit.resetTime) {
      state.userRateLimits.set(userId, { count: 1, resetTime: now + CONFIG.RATE_LIMIT_WINDOW });
      return true;
    }

    if (userLimit.count >= CONFIG.RATE_LIMIT_MAX) return false;

    userLimit.count++;
    state.userRateLimits.set(userId, userLimit);
    return true;
  }
}

class UserStatistics {
  static track(userId, action) {
    if (!state.userStats.has(userId)) {
      state.userStats.set(userId, {
        userId,
        actions: {},
        totalActions: 0,
        joinedAt: new Date().toISOString(),
      });
    }

    const stats = state.userStats.get(userId);
    stats.actions[action] = (stats.actions[action] || 0) + 1;
    stats.totalActions++;
  }
}

class Logger {
  static async logObfuscation(userId, username, filename, originalCode, obfuscatedCode, level) {
    const timestamp = new Date().toISOString();
    const hash = crypto.createHash('sha256')
      .update(userId + timestamp)
      .digest('hex')
      .substring(0, 12);

    const logEntry = {
      timestamp,
      userId,
      username,
      filename,
      level,
      originalSize: originalCode.length,
      obfuscatedSize: obfuscatedCode.length,
      sizeIncrease: ((obfuscatedCode.length / originalCode.length - 1) * 100).toFixed(2) + '%',
    };

    const sanitizedFilename = filename.replace(/[^a-zA-Z0-9._-]/g, '_');
    const dateStr = new Date().toISOString().split('T')[0];
    const timeStr = new Date().toTimeString().split(' ')[0].replace(/:/g, '-');

    const originalPath = path.join(CONFIG.LOGS_DIR, `${dateStr}_${timeStr}_${sanitizedFilename}_ORIGINAL.txt`);
    const metadataPath = path.join(CONFIG.LOGS_DIR, `${dateStr}_${timeStr}_${sanitizedFilename}_METADATA.json`);

    await fs.writeFile(originalPath, originalCode);
    await fs.writeFile(metadataPath, JSON.stringify(logEntry, null, 2));

    const masterLogPath = path.join(CONFIG.LOGS_DIR, 'obfuscation_log.txt');
    const logLine = `[${timestamp}] User: ${username} (${userId}) | File: ${filename} | Level: ${level} | Size: ${originalCode.length}->${obfuscatedCode.length} bytes\n`;

    try {
      await fs.appendFile(masterLogPath, logLine);
    } catch {
      await fs.writeFile(masterLogPath, logLine);
    }

    return { originalPath, metadataPath };
  }

  static async getUserLogs(userId) {
    try {
      const masterLogPath = path.join(CONFIG.LOGS_DIR, 'obfuscation_log.txt');
      const content = await fs.readFile(masterLogPath, 'utf-8');
      const lines = content.trim().split('\n');
      return lines.filter(line => line.includes(`(${userId})`));
    } catch {
      return [];
    }
  }
}

// ==================== SECURITY SCANNER ====================
class SecurityScanner {
  static patterns = {
    discordToken: { regex: /[\w-]{24}\.[\w-]{6}\.[\w-]{27,}/g, severity: 'CRITICAL', description: 'Discord token' },
    discordWebhook: { regex: /discord(?:app)?\.com\/api\/webhooks\/\d+\/[\w-]+/gi, severity: 'CRITICAL', description: 'Discord webhook' },
    githubToken: { regex: /gh[pousr]_[a-zA-Z0-9]{36,}/g, severity: 'CRITICAL', description: 'GitHub token' },
    awsKey: { regex: /AKIA[0-9A-Z]{16}/g, severity: 'CRITICAL', description: 'AWS access key' },
    stripeKey: { regex: /[sr]k_(?:live|test)_[0-9a-zA-Z]{24,}/g, severity: 'CRITICAL', description: 'Stripe key' },
    privateKey: { regex: /-----BEGIN (?:RSA |EC )?PRIVATE KEY-----/g, severity: 'CRITICAL', description: 'Private key' },
    jwtToken: { regex: /eyJ[a-zA-Z0-9_-]+\.eyJ[a-zA-Z0-9_-]+/g, severity: 'HIGH', description: 'JWT token' },
    apiKey: { regex: /['"]?api[_-]?key['"]?\s*[:=]\s*['"][^'"]{16,}['"]/gi, severity: 'HIGH', description: 'API key' },
  };

  static vulnerabilities = {
    sqlInjection: { regex: /(?:execute|query)\s*\(\s*["'].*?\+.*?["']\s*\)/gi, severity: 'HIGH', description: 'SQL injection' },
    xss: { regex: /innerHTML\s*=|document\.write\s*\(/gi, severity: 'HIGH', description: 'XSS vulnerability' },
    eval: { regex: /\beval\s*\(/gi, severity: 'HIGH', description: 'Dangerous eval()' },
    commandInjection: { regex: /(?:exec|spawn|system)\s*\(/gi, severity: 'HIGH', description: 'Command injection' },
  };

  static scan(code) {
    const findings = [];

    for (const [name, config] of Object.entries(this.patterns)) {
      const matches = code.match(config.regex);
      if (matches) {
        findings.push({
          severity: config.severity,
          type: name,
          description: config.description,
          count: matches.length,
        });
      }
    }

    for (const [name, config] of Object.entries(this.vulnerabilities)) {
      if (config.regex.test(code)) {
        findings.push({
          severity: config.severity,
          type: name,
          description: config.description,
        });
      }
    }

    return findings.sort((a, b) => {
      const order = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };
      return order[a.severity] - order[b.severity];
    });
  }
}

// ==================== FILE HANDLER ====================
class FileHandler {
  static async validateFile(attachment) {
    if (attachment.size > CONFIG.MAX_FILE_SIZE) {
      throw new Error(`File too large (max ${(CONFIG.MAX_FILE_SIZE / 1024 / 1024).toFixed(1)}MB)`);
    }

    const ext = path.extname(attachment.name).toLowerCase();
    if (!CONFIG.ALLOWED_EXTENSIONS.includes(ext)) {
      throw new Error(`Invalid file extension`);
    }

    return {
      name: attachment.name,
      ext,
      size: attachment.size,
      url: attachment.url,
    };
  }

  static async downloadFile(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error('Failed to download file');
    return await response.text();
  }
}

// ==================== GROQ AI ====================
class GroqAI {
  static async chat(message, conversationHistory = [], systemPrompt = null) {
    try {
      const messages = [];

      if (systemPrompt) {
        messages.push({ role: 'system', content: systemPrompt });
      }

      messages.push(...conversationHistory);
      messages.push({ role: 'user', content: message });

      const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${GROQ_API_KEY}`,
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          messages: messages,
          max_tokens: 2048,
          temperature: 0.7,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Groq API error ${response.status}: ${errorText}`);
      }

      const data = await response.json();
      return {
        content: data.choices[0].message.content,
        model: data.model,
        provider: 'Groq',
      };
    } catch (error) {
      console.error('Groq error:', error);
      throw error;
    }
  }
}

// ==================== COMMAND HANDLERS ====================
async function handleObfuscate(message, args) {
  if (!RateLimiter.check(message.author.id)) {
    return message.reply('[Rate Limit] Please wait before running another command.');
  }

  UserStatistics.track(message.author.id, 'obfuscate');
  state.botStats.obfuscations++;

  const attachment = message.attachments.first();
  if (!attachment) {
    return message.reply('[Error] Please attach a file to obfuscate.');
  }

  try {
    const fileInfo = await FileHandler.validateFile(attachment);
    const code = await FileHandler.downloadFile(fileInfo.url);
    const lang = fileInfo.ext === '.lua' ? 'lua' : 'javascript';
    const level = args[0] || 'medium';

    if (!['weak', 'medium', 'strong', 'max', 'vm'].includes(level)) {
      return message.reply('[Error] Invalid level! Use: weak, medium, strong, max, vm');
    }

    const scanResults = SecurityScanner.scan(code);
    if (scanResults.some(f => f.severity === 'CRITICAL')) {
      const embed = new Discord.EmbedBuilder()
        .setColor('#DC2626')
        .setTitle('Security Warning')
        .setDescription('CRITICAL security issues detected! Remove sensitive data before obfuscating.')
        .addFields(
          scanResults
            .filter(f => f.severity === 'CRITICAL')
            .slice(0, 3)
            .map(w => ({
              name: w.description,
              value: `Found ${w.count || 1} occurrence(s)`,
            }))
        );

      await message.reply({ embeds: [embed] });
    }

    const thinking = await message.reply('[Processing] Obfuscating your code...');

    const result = await obfuscator.obfuscate(code, lang, level, { userId: message.author.id });
    const obfuscated = result.code;

    await Logger.logObfuscation(
      message.author.id,
      message.author.username,
      fileInfo.name,
      code,
      obfuscated,
      level
    );

    const outputPath = path.join(CONFIG.OUTPUT_DIR, `obf_${fileInfo.name}`);
    await fs.writeFile(outputPath, obfuscated);

    const embed = new Discord.EmbedBuilder()
      .setColor('#00FF00')
      .setTitle('Obfuscation Complete')
      .addFields(
        { name: 'Level', value: level.toUpperCase(), inline: true },
        { name: 'Original Size', value: `${code.length} bytes`, inline: true },
        { name: 'New Size', value: `${obfuscated.length} bytes`, inline: true },
        { name: 'Size Change', value: result.metrics.sizeIncrease, inline: true },
        { name: 'Variables Renamed', value: String(result.metrics.variablesRenamed), inline: true },
        { name: 'Processing Time', value: result.metrics.processingTime, inline: true },
        { name: 'Techniques Applied', value: result.techniques.slice(0, 5).join(', ') }
      )
      .setFooter({ text: `${CONFIG.BOT_NAME} ${CONFIG.VERSION}` })
      .setTimestamp();

    await thinking.delete();
    await message.reply({
      embeds: [embed],
      files: [{ attachment: outputPath, name: `obf_${fileInfo.name}` }],
    });
  } catch (err) {
    console.error('Obfuscation error:', err);
    message.reply(`[Error] ${err.message}`);
  }
}

async function handleDeobfuscate(message, args) {
  if (!RateLimiter.check(message.author.id)) {
    return message.reply('[Rate Limit] Please wait before running another command.');
  }

  UserStatistics.track(message.author.id, 'deobfuscate');
  state.botStats.deobfuscations++;

  const attachment = message.attachments.first();
  if (!attachment) {
    return message.reply('[Error] Please attach a file to deobfuscate.');
  }

  try {
    const fileInfo = await FileHandler.validateFile(attachment);
    const code = await FileHandler.downloadFile(fileInfo.url);

    const thinking = await message.reply('[Processing] Deobfuscating your code...');

    const useAI = args.includes('--ai') || args.includes('-a');
    const result = await deobfuscator.deobfuscate(code, useAI);

    const outputPath = path.join(CONFIG.OUTPUT_DIR, `deobf_${fileInfo.name}`);
    await fs.writeFile(outputPath, result.code);

    // Create pipeline summary
    const pipelineSummary = result.pipeline.slice(0, 15).join('\n');
    const additionalInfo = result.pipeline.length > 15 ? `\n... and ${result.pipeline.length - 15} more steps` : '';

    const embed = new Discord.EmbedBuilder()
      .setColor(result.success ? '#00FF00' : '#FFA500')
      .setTitle(result.success ? 'Deobfuscation Complete' : 'Deobfuscation Attempted')
      .setDescription(`Pattern: ${result.pattern} (${result.confidence}% confidence)`)
      .addFields(
        { name: 'Original Size', value: `${result.metrics.originalSize} bytes`, inline: true },
        { name: 'New Size', value: `${result.metrics.newSize} bytes`, inline: true },
        { name: 'Size Reduction', value: result.metrics.reduction, inline: true },
        { name: 'Processing Time', value: result.metrics.processingTime, inline: true },
        { name: 'Techniques Applied', value: String(result.metrics.techniquesApplied), inline: true },
        { name: 'Variables Renamed', value: String(result.metrics.variablesRenamed || 0), inline: true }
      );

    // Add pipeline (shortened if needed)
    if (result.pipeline.length > 0) {
      const pipelineText = pipelineSummary + additionalInfo;
      if (pipelineText.length <= 1024) {
        embed.addFields({ name: 'Deobfuscation Pipeline', value: `\`\`\`\n${pipelineText}\n\`\`\`` });
      } else {
        embed.addFields({ name: 'Deobfuscation Pipeline', value: `\`\`\`\n${pipelineSummary.substring(0, 900)}\n... (truncated)\n\`\`\`` });
      }
    }

    // Add AI analysis if available
    if (result.aiAnalysis) {
      const analysis = result.aiAnalysis.substring(0, 400) + (result.aiAnalysis.length > 400 ? '...' : '');
      embed.addFields({ name: 'AI Encryption Analysis', value: analysis });
    }

    // Add sample rename suggestions
    if (result.renameSuggestions && Object.keys(result.renameSuggestions).length > 0) {
      const samples = Object.entries(result.renameSuggestions).slice(0, 8);
      const renameText = samples.map(([old, newName]) => `${old} -> ${newName}`).join('\n');
      embed.addFields({ name: 'Sample Variable Renames', value: `\`\`\`\n${renameText}\n\`\`\`` });
    }

    embed.addFields({ name: 'AI Assisted', value: result.aiUsed ? 'Yes' : 'No', inline: true });
    embed.setFooter({ text: `${CONFIG.BOT_NAME} ${CONFIG.VERSION}` });
    embed.setTimestamp();

    await thinking.delete();
    await message.reply({
      embeds: [embed],
      files: [{ attachment: outputPath, name: `deobf_${fileInfo.name}` }],
    });
  } catch (err) {
    console.error('Deobfuscation error:', err);
    message.reply(`[Error] ${err.message}`);
  }
}

async function handleScan(message) {
  if (!RateLimiter.check(message.author.id)) {
    return message.reply('[Rate Limit] Please wait before running another command.');
  }

  UserStatistics.track(message.author.id, 'scan');
  state.botStats.scans++;

  const attachment = message.attachments.first();
  if (!attachment) {
    return message.reply('[Error] Please attach a file to scan.');
  }

  try {
    const fileInfo = await FileHandler.validateFile(attachment);
    const code = await FileHandler.downloadFile(fileInfo.url);

    const findings = SecurityScanner.scan(code);

    if (findings.length === 0) {
      const embed = new Discord.EmbedBuilder()
        .setColor('#00FF00')
        .setTitle('Security Scan Results')
        .setDescription('[Clean] No security issues detected.')
        .setFooter({ text: `${CONFIG.BOT_NAME} ${CONFIG.VERSION}` });

      return message.reply({ embeds: [embed] });
    }

    const critical = findings.filter(f => f.severity === 'CRITICAL');
    const high = findings.filter(f => f.severity === 'HIGH');

    const embed = new Discord.EmbedBuilder()
      .setColor(critical.length > 0 ? '#DC2626' : '#FFA500')
      .setTitle('Security Scan Results')
      .setDescription(`Found ${findings.length} potential security issue(s)`)
      .addFields(
        findings.slice(0, 10).map(f => ({
          name: `[${f.severity}] ${f.description}`,
          value: f.count ? `Found ${f.count} occurrence(s)` : 'Detected',
          inline: true,
        }))
      )
      .setFooter({ text: `${CONFIG.BOT_NAME} ${CONFIG.VERSION}` });

    message.reply({ embeds: [embed] });
  } catch (err) {
    console.error('Scan error:', err);
    message.reply(`[Error] ${err.message}`);
  }
}

async function handleBeautify(message) {
  if (!RateLimiter.check(message.author.id)) {
    return message.reply('[Rate Limit] Please wait before running another command.');
  }

  UserStatistics.track(message.author.id, 'beautify');
  state.botStats.beautifications++;

  const attachment = message.attachments.first();
  if (!attachment) {
    return message.reply('[Error] Please attach a file to beautify.');
  }

  try {
    const fileInfo = await FileHandler.validateFile(attachment);
    const code = await FileHandler.downloadFile(fileInfo.url);

    const thinking = await message.reply('[Processing] Beautifying your code...');

    const beautified = deobfuscator.beautify(code);

    const outputPath = path.join(CONFIG.OUTPUT_DIR, `beautified_${fileInfo.name}`);
    await fs.writeFile(outputPath, beautified);

    const embed = new Discord.EmbedBuilder()
      .setColor('#00FF00')
      .setTitle('Beautification Complete')
      .addFields(
        { name: 'Original Size', value: `${code.length} bytes`, inline: true },
        { name: 'Beautified Size', value: `${beautified.length} bytes`, inline: true }
      )
      .setFooter({ text: `${CONFIG.BOT_NAME} ${CONFIG.VERSION}` });

    await thinking.delete();
    await message.reply({
      embeds: [embed],
      files: [{ attachment: outputPath, name: `beautified_${fileInfo.name}` }],
    });
  } catch (err) {
    console.error('Beautify error:', err);
    message.reply(`[Error] ${err.message}`);
  }
}

async function handleMinify(message) {
  if (!RateLimiter.check(message.author.id)) {
    return message.reply('[Rate Limit] Please wait before running another command.');
  }

  UserStatistics.track(message.author.id, 'minify');
  state.botStats.minifications++;

  const attachment = message.attachments.first();
  if (!attachment) {
    return message.reply('[Error] Please attach a file to minify.');
  }

  try {
    const fileInfo = await FileHandler.validateFile(attachment);
    const code = await FileHandler.downloadFile(fileInfo.url);

    const thinking = await message.reply('[Processing] Minifying your code...');

    // Simple minification
    const minified = code
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\/\/.*/g, '')
      .replace(/--.*$/gm, '')
      .replace(/\s+/g, ' ')
      .trim();

    const outputPath = path.join(CONFIG.OUTPUT_DIR, `minified_${fileInfo.name}`);
    await fs.writeFile(outputPath, minified);

    const reduction = ((code.length - minified.length) / code.length * 100).toFixed(1);

    const embed = new Discord.EmbedBuilder()
      .setColor('#00FF00')
      .setTitle('Minification Complete')
      .addFields(
        { name: 'Original Size', value: `${code.length} bytes`, inline: true },
        { name: 'Minified Size', value: `${minified.length} bytes`, inline: true },
        { name: 'Reduction', value: `${reduction}%`, inline: true }
      )
      .setFooter({ text: `${CONFIG.BOT_NAME} ${CONFIG.VERSION}` });

    await thinking.delete();
    await message.reply({
      embeds: [embed],
      files: [{ attachment: outputPath, name: `minified_${fileInfo.name}` }],
    });
  } catch (err) {
    console.error('Minify error:', err);
    message.reply(`[Error] ${err.message}`);
  }
}

async function handleAI(message, query) {
  if (!GROQ_API_KEY) {
    return message.reply('[Error] AI features are not available (GROQ_API_KEY not configured).');
  }

  if (!RateLimiter.check(message.author.id)) {
    return message.reply('[Rate Limit] Please wait before running another command.');
  }

  if (!query) {
    return message.reply('[Error] Please provide a question for the AI.');
  }

  UserStatistics.track(message.author.id, 'ai');
  state.botStats.aiQueries++;

  try {
    const thinking = await message.reply('[AI] Processing your query...');

    const conversationHistory = state.conversations.get(message.author.id) || [];
    const systemPrompt = `You are an expert programming assistant specializing in code obfuscation, deobfuscation, and security analysis. Provide clear, concise, and technical responses.`;

    const response = await GroqAI.chat(query, conversationHistory, systemPrompt);

    conversationHistory.push({ role: 'user', content: query });
    conversationHistory.push({ role: 'assistant', content: response.content });

    if (conversationHistory.length > 10) {
      conversationHistory.splice(0, 2);
    }

    state.conversations.set(message.author.id, conversationHistory);

    const chunks = response.content.match(/[\s\S]{1,1900}/g) || [response.content];

    await thinking.delete();

    for (const chunk of chunks) {
      await message.reply(chunk);
    }
  } catch (err) {
    console.error('AI error:', err);
    message.reply(`[Error] AI query failed: ${err.message}`);
  }
}

async function handleHelp(message) {
  const embed = new Discord.EmbedBuilder()
    .setColor('#7289DA')
    .setTitle(`${CONFIG.BOT_NAME} ${CONFIG.VERSION}`)
    .setDescription('Advanced code obfuscation & AI-powered deobfuscation')
    .addFields(
      {
        name: 'Obfuscation',
        value: '`!obf [weak|medium|strong|max|vm]` - Attach file to obfuscate\n`!deobf [--ai]` - Attach file to deobfuscate',
      },
      {
        name: 'Code Tools',
        value: '`!scan` - Security scan\n`!beautify` - Format code\n`!minify` - Compress code',
      },
      {
        name: 'AI Assistant',
        value: '`!ai <question>` - Chat with AI assistant',
      },
      {
        name: 'Supported Files',
        value: CONFIG.ALLOWED_EXTENSIONS.join(', ')
      }
    )
    .setFooter({ text: 'Powered by Groq Llama 3.3 70B' })
    .setTimestamp();

  message.reply({ embeds: [embed] });
}

// ==================== EXPRESS SERVER ====================
const app = express();
const server = http.createServer(app);

app.use(express.json());

const dashboardHTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${CONFIG.BOT_NAME} ${CONFIG.VERSION}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: #0d1117;
      color: #c9d1d9;
      line-height: 1.6;
      padding: 20px;
    }
    .container { max-width: 1200px; margin: 0 auto; }
    header { margin-bottom: 40px; border-bottom: 1px solid #30363d; padding-bottom: 20px; }
    h1 { font-size: 2.5em; color: #58a6ff; margin-bottom: 10px; }
    h2 { font-size: 1.5em; color: #79c0ff; margin-top: 30px; margin-bottom: 15px; }
    .section {
      background: #161b22;
      border: 1px solid #30363d;
      border-radius: 6px;
      padding: 20px;
      margin-bottom: 30px;
    }
    .stats-container {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 15px;
      margin-bottom: 30px;
    }
    .stat {
      background: #0d1117;
      border: 1px solid #30363d;
      border-radius: 6px;
      padding: 15px;
      text-align: center;
    }
    .stat-value { font-size: 2em; color: #58a6ff; font-weight: bold; margin-bottom: 5px; }
    .stat-label { color: #8b949e; font-size: 0.9em; }
    .status-online { color: #3fb950; }
    .status-offline { color: #f85149; }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <h1>${CONFIG.BOT_NAME} ${CONFIG.VERSION}</h1>
      <p>Advanced Code Obfuscation & AI-Powered Deobfuscation</p>
    </header>
    <div class="section">
      <h2>Bot Statistics</h2>
      <div class="stats-container">
        <div class="stat">
          <div class="stat-value status-online" id="status">ONLINE</div>
          <div class="stat-label">Status</div>
        </div>
        <div class="stat">
          <div class="stat-value" id="uptime">0h</div>
          <div class="stat-label">Uptime</div>
        </div>
        <div class="stat">
          <div class="stat-value" id="obfuscations">0</div>
          <div class="stat-label">Obfuscations</div>
        </div>
        <div class="stat">
          <div class="stat-value" id="deobfuscations">0</div>
          <div class="stat-label">Deobfuscations</div>
        </div>
        <div class="stat">
          <div class="stat-value" id="scans">0</div>
          <div class="stat-label">Security Scans</div>
        </div>
        <div class="stat">
          <div class="stat-value" id="aiQueries">0</div>
          <div class="stat-label">AI Queries</div>
        </div>
      </div>
    </div>
  </div>
  <script>
    async function updateStats() {
      try {
        const res = await fetch('/api/stats');
        const data = await res.json();
        const formatUptime = (ms) => {
          const h = Math.floor(ms / 3600000);
          const m = Math.floor((ms % 3600000) / 60000);
          return h > 0 ? \`\${h}h \${m}m\` : \`\${m}m\`;
        };
        document.getElementById('status').textContent = 'ONLINE';
        document.getElementById('status').className = 'stat-value status-online';
        document.getElementById('uptime').textContent = formatUptime(data.uptime);
        document.getElementById('obfuscations').textContent = data.obfuscations;
        document.getElementById('deobfuscations').textContent = data.deobfuscations;
        document.getElementById('scans').textContent = data.scans;
        document.getElementById('aiQueries').textContent = data.aiQueries;
      } catch (err) {
        document.getElementById('status').textContent = 'OFFLINE';
        document.getElementById('status').className = 'stat-value status-offline';
      }
    }
    updateStats();
    setInterval(updateStats, 5000);
  </script>
</body>
</html>`;

app.get('/', (req, res) => {
  res.setHeader('Content-Type', 'text/html');
  res.send(dashboardHTML);
});

app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'online',
    uptime: Date.now() - state.botStats.startTime,
    timestamp: new Date().toISOString(),
    version: CONFIG.VERSION,
  });
});

app.get('/api/stats', (req, res) => {
  res.json({
    ...state.botStats,
    uptime: Date.now() - state.botStats.startTime,
    botLatency: client.ws.ping || 0,
    connectedGuilds: client.guilds.cache.size,
    connectedUsers: client.users.cache.size,
  });
});

app.get('/ping', (req, res) => {
  res.status(200).send('pong');
});

server.listen(CONFIG.PORT, '0.0.0.0', () => {
  console.log(`[Web] Dashboard: http://localhost:${CONFIG.PORT}`);
  console.log(`[Web] Server running on port ${CONFIG.PORT}`);
});

// ==================== INITIALIZATION ====================
async function initDirs() {
  await fs.mkdir(CONFIG.TEMP_DIR, { recursive: true });
  await fs.mkdir(CONFIG.OUTPUT_DIR, { recursive: true });
  await fs.mkdir(CONFIG.LOGS_DIR, { recursive: true });
}

// ==================== DISCORD EVENTS ====================
client.on('ready', async () => {
  console.log(`\n[Bot] ${client.user.tag} is online!`);
  console.log(`[Bot] ${CONFIG.BOT_NAME} ${CONFIG.VERSION}`);
  console.log(`[AI] Groq Llama 3.3 70B Versatile`);
  console.log(`[Features] Obfuscation, Deobfuscation, Security Scan, Code Tools\n`);

  state.botStats.status = 'online';
  state.botStats.totalUsers = client.users.cache.size;

  await initDirs();
  client.user.setActivity(`${CONFIG.PREFIX}help | Code Obfuscation`, {
    type: 'PLAYING',
  });
});

client.on('messageCreate', async message => {
  if (message.author.bot || !message.content.startsWith(CONFIG.PREFIX)) return;

  const args = message.content.slice(CONFIG.PREFIX.length).trim().split(/ +/);
  const command = args.shift().toLowerCase();

  state.botStats.commandsRun++;

  try {
    switch (command) {
      case 'obf':
      case 'obfuscate':
        await handleObfuscate(message, args);
        break;
      case 'deobf':
      case 'deobfuscate':
        await handleDeobfuscate(message, args);
        break;
      case 'scan':
        await handleScan(message);
        break;
      case 'beautify':
        await handleBeautify(message);
        break;
      case 'minify':
        await handleMinify(message);
        break;
      case 'ai':
        await handleAI(message, args.join(' '));
        break;
      case 'help':
        await handleHelp(message);
        break;
      default:
        message.reply(`[Error] Unknown command! Use \`${CONFIG.PREFIX}help\``);
    }
  } catch (err) {
    console.error('Command error:', err);
    message.reply('[Error] An error occurred while processing your command.');
  }
});

client.on('error', error => console.error('[Client Error]', error));
process.on('unhandledRejection', error => console.error('[Unhandled Rejection]', error));

// ==================== SELF-PING (KEEP ALIVE) ====================
setInterval(async () => {
  const start = Date.now();
  try {
    await axios.get(`http://localhost:${CONFIG.PORT}/ping`);
    console.log(`[Ping] Success - ${Date.now() - start}ms`);
  } catch (err) {
    console.error('[Ping] Failed:', err.message);
  }
}, 4 * 60 * 1000);

console.log(`[Ping] Self-ping active: http://localhost:${CONFIG.PORT}/ping`);

// ==================== BOT LOGIN ====================
client.login(DISCORD_TOKEN).catch(err => {
  console.error('[Login] Failed:', err.message);
  process.exit(1);
});
