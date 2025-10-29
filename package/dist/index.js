#!/usr/bin/env node
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema, } from '@modelcontextprotocol/sdk/types.js';
import { globby } from 'globby';
import fs from 'fs-extra';
import path from 'path';
import { compressContent } from './compress.js';
// From your JYMP code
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
// From your JYMP code
async function getAllFiles(dirPath) {
    const ignoreList = loadIgnoreList(dirPath);
    const baseIgnores = [
        '!node_modules/**',
        '!.git/**',
        '!.DS_Store',
        '!.vscode/**',
        '!.*'
    ];
    const files = await globby(['**/*', ...baseIgnores, ...ignoreList.map(i => `!${i}`)], { cwd: dirPath, absolute: false, onlyFiles: true });
    return files;
}
// From your JYMP code - adapted for async/promises
async function combineFiles(dirPath, files, compressionMode = 'none') {
    let result = '';
    const imageExtensions = [
        '.png', '.jpg', '.jpeg', '.gif', '.svg', '.webp',
        '.bmp', '.tiff', '.ico'
    ];
    const binaryExtensions = [
        ...imageExtensions,
        '.exe', '.dll', '.so', '.bin', '.woff', '.woff2',
        '.ttf', '.eot', '.otf', '.class', '.jar', '.apk',
        '.dmg', '.iso', '.7z', '.rar', '.psd', '.ai',
        '.sketch', '.icns'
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
const server = new Server({
    name: 'jymp-mcp-server',
    version: '1.0.0',
}, {
    capabilities: {
        tools: {},
    },
});
// Register tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
    return {
        tools: [
            {
                name: 'get_codebase_files',
                description: 'List all files in a directory (respecting .jympignore)',
                inputSchema: {
                    type: 'object',
                    properties: {
                        directory: {
                            type: 'string',
                            description: 'Path to the codebase directory',
                        },
                    },
                    required: ['directory'],
                },
            },
            {
                name: 'create_codebase_prompt',
                description: 'Combine all files in a directory into a single LLM prompt using JYMP',
                inputSchema: {
                    type: 'object',
                    properties: {
                        directory: {
                            type: 'string',
                            description: 'Path to the codebase directory',
                        },
                        compression: {
                            type: 'string',
                            enum: ['none', 'basic'],
                            description: 'Compression mode (none or basic)',
                            default: 'none',
                        },
                    },
                    required: ['directory'],
                },
            },
            {
                name: 'create_prompt_from_files',
                description: 'Combine specific files into a single LLM prompt',
                inputSchema: {
                    type: 'object',
                    properties: {
                        directory: {
                            type: 'string',
                            description: 'Base directory path',
                        },
                        files: {
                            type: 'array',
                            items: { type: 'string' },
                            description: 'Array of relative file paths',
                        },
                        compression: {
                            type: 'string',
                            enum: ['none', 'basic'],
                            description: 'Compression mode',
                            default: 'none',
                        },
                    },
                    required: ['directory', 'files'],
                },
            },
        ],
    };
});
server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;
    try {
        if (name === 'get_codebase_files') {
            const { directory } = args;
            const files = await getAllFiles(directory);
            return {
                content: [
                    {
                        type: 'text',
                        text: JSON.stringify({ files, count: files.length }, null, 2),
                    },
                ],
            };
        }
        if (name === 'create_codebase_prompt') {
            const { directory, compression = 'none' } = args;
            const files = await getAllFiles(directory);
            const prompt = await combineFiles(directory, files, compression);
            return {
                content: [
                    {
                        type: 'text',
                        text: prompt,
                    },
                ],
            };
        }
        if (name === 'create_prompt_from_files') {
            const { directory, files, compression = 'none' } = args;
            const prompt = await combineFiles(directory, files, compression);
            return {
                content: [
                    {
                        type: 'text',
                        text: prompt,
                    },
                ],
            };
        }
        throw new Error(`Unknown tool: ${name}`);
    }
    catch (error) {
        return {
            content: [
                {
                    type: 'text',
                    text: `Error: ${error.message}`,
                },
            ],
            isError: true,
        };
    }
});
// Start server
async function main() {
    const transport = new StdioServerTransport();
    await server.connect(transport);
    console.error('JYMP MCP Server running on stdio');
}
main().catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
});
