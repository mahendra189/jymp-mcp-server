#!/usr/bin/env node
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { globby } from 'globby';
import fs from 'fs-extra';
import path from 'path';
import uglify from 'uglify-js';
import stripComments from 'strip-comments';
// Compression utility
function compressContent(content, ext) {
    try {
        content = stripComments(content);
    }
    catch { }
    if (ext === '.js') {
        const minified = uglify.minify(content, {
            compress: {},
            mangle: false
        });
        if (!minified.error) {
            content = minified.code;
        }
    }
    else if (ext === '.json') {
        try {
            content = JSON.stringify(JSON.parse(content));
        }
        catch { }
    }
    else if (ext === '.html' || ext === '.css') {
        content = content.replace(/\s+/g, ' ').trim();
    }
    content = content.replace(/^\s*[\r\n]/gm, '');
    content = content.replace(/\s+/g, ' ');
    content = content.replace(/[.,;]{2,}/g, '');
    content = content.trim();
    return content;
}
// Load .jympignore patterns
function loadIgnoreList(dirPath) {
    try {
        const ignorePath = path.join(dirPath, '.jympignore');
        const content = fs.readFileSync(ignorePath, 'utf-8');
        return content
            .split('\n')
            .map(line => line.trim())
            .filter(line => line && !line.startsWith('#'));
    }
    catch {
        return [];
    }
}
// Get all files in directory
async function getAllFiles(dirPath) {
    const ignoreList = loadIgnoreList(dirPath);
    const baseIgnores = [
        '!node_modules',
        '!.git',
        '!.DS_Store',
        '!.vscode',
        '!.*'
    ];
    const files = await globby(['**/*.*', ...baseIgnores, ...ignoreList.map(i => `!${i}`)], { cwd: dirPath, absolute: false });
    return files.filter(f => {
        try {
            return fs.statSync(path.join(dirPath, f)).isFile();
        }
        catch {
            return false;
        }
    });
}
// Combine files into single prompt
async function combineFiles(dirPath, files, compressionMode = 'none') {
    let result = '';
    const imageExtensions = [
        '.png', '.jpg', '.jpeg', '.gif', '.svg', '.webp',
        '.bmp', '.tiff', '.ico'
    ];
    const binaryExtensions = [
        ...imageExtensions,
        '.exe', '.dll', '.so', '.bin', '.woff', '.woff2',
        '.ttf', '.eot', '.otf', '.class', '.jar'
    ];
    const MAX_FILE_SIZE = 1024 * 1024 * 2; // 2MB
    for (const file of files) {
        const fullPath = path.join(dirPath, file);
        const ext = path.extname(file).toLowerCase();
        try {
            const stat = await fs.stat(fullPath);
            if (binaryExtensions.includes(ext)) {
                result += `\n// -------- ${file} --------\n[Binary file: ${path.basename(file)}]\n`;
                continue;
            }
            if (stat.size > MAX_FILE_SIZE) {
                result += `\n// -------- ${file} --------\n[Skipped: File too large (${(stat.size / 1024 / 1024).toFixed(2)} MB)]\n`;
                continue;
            }
            let content = '';
            try {
                content = await fs.readFile(fullPath, 'utf-8');
            }
            catch (e) {
                result += `\n// -------- ${file} --------\n[Error reading file: ${e.message}]\n`;
                continue;
            }
            if (compressionMode === 'basic') {
                content = compressContent(content, ext);
            }
            const lineCount = content.split(/\r?\n/).length;
            result += `\n// -------- ${file} (${lineCount} lines) --------\n`;
            result += content + '\n';
        }
        catch (e) {
            result += `\n// -------- ${file} --------\n[Error accessing file: ${e.message}]\n`;
        }
    }
    return result;
}
// Create MCP server
const server = new McpServer({
    name: 'jymp-mcp-server',
    version: '1.0.0'
});
// Tool 1: Get all files in a directory
server.registerTool('get_codebase_files', {
    title: 'Get Codebase Files',
    description: 'List all files in a directory (respecting .jympignore)',
    inputSchema: {
        directory: z.string().describe('Path to the codebase directory')
    },
    outputSchema: {
        files: z.array(z.string()),
        count: z.number()
    }
}, async ({ directory }) => {
    try {
        const files = await getAllFiles(directory);
        const output = { files, count: files.length };
        return {
            content: [{
                    type: 'text',
                    text: JSON.stringify(output, null, 2)
                }],
            structuredContent: output
        };
    }
    catch (err) {
        return {
            content: [{
                    type: 'text',
                    text: `Error: ${err.message}`
                }],
            isError: true
        };
    }
});
// Tool 2: Create codebase prompt from directory
server.registerTool('create_codebase_prompt', {
    title: 'Create Codebase Prompt',
    description: 'Combine all files in a directory into a single LLM prompt',
    inputSchema: {
        directory: z.string().describe('Path to the codebase directory'),
        compression: z.enum(['none', 'basic']).default('none').describe('Compression mode')
    },
    outputSchema: {
        prompt: z.string(),
        fileCount: z.number(),
        characterCount: z.number()
    }
}, async ({ directory, compression = 'none' }) => {
    try {
        const files = await getAllFiles(directory);
        const prompt = await combineFiles(directory, files, compression);
        const output = {
            prompt,
            fileCount: files.length,
            characterCount: prompt.length
        };
        return {
            content: [{
                    type: 'text',
                    text: prompt
                }],
            structuredContent: output
        };
    }
    catch (err) {
        return {
            content: [{
                    type: 'text',
                    text: `Error: ${err.message}`
                }],
            isError: true
        };
    }
});
// Tool 3: Create prompt from specific files
server.registerTool('create_prompt_from_files', {
    title: 'Create Prompt from Specific Files',
    description: 'Combine specific files into a single LLM prompt',
    inputSchema: {
        directory: z.string().describe('Base directory path'),
        files: z.array(z.string()).describe('Array of relative file paths'),
        compression: z.enum(['none', 'basic']).default('none').describe('Compression mode')
    },
    outputSchema: {
        prompt: z.string(),
        fileCount: z.number(),
        characterCount: z.number()
    }
}, async ({ directory, files, compression = 'none' }) => {
    try {
        const prompt = await combineFiles(directory, files, compression);
        const output = {
            prompt,
            fileCount: files.length,
            characterCount: prompt.length
        };
        return {
            content: [{
                    type: 'text',
                    text: prompt
                }],
            structuredContent: output
        };
    }
    catch (err) {
        return {
            content: [{
                    type: 'text',
                    text: `Error: ${err.message}`
                }],
            isError: true
        };
    }
});
// Start server with STDIO transport
async function main() {
    const transport = new StdioServerTransport();
    await server.connect(transport);
    console.error('JYMP MCP Server running on stdio');
}
main().catch(error => {
    console.error('Fatal error:', error);
    process.exit(1);
});
