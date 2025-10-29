# JYMP MCP Server

> 🔗 **MCP server that combines your codebase files into a single prompt for AI assistants**

Turn any directory into an AI-ready codebase prompt. Works with Perplexity, Claude Desktop, and any MCP-compatible client.

[![npm version](https://img.shields.io/npm/v/@mahendra189/jymp-m
[![License: MIT](https://img.shields.

***

## ⚡ Quick Start

### Prerequisites

**You need Node.js installed**. Check if you have it:

```bash
node --version
```

If you see a version number (like `v20.x.x`), you're good! If not, install Node.js:

**On macOS:**
```bash
brew install node
```

Or download from: https://nodejs.org

***

## 🚀 Setup for Perplexity (Mac)

### Step 1: Find Your Node Path

Open Terminal and run:

```bash
which node
```

Copy the output. It will be something like:
- `/opt/homebrew/bin/node` (M1/M2 Mac with Homebrew)
- `/usr/local/bin/node` (Intel Mac with Homebrew)
- `/Users/yourusername/.nvm/versions/node/v20.x.x/bin/node` (using NVM)

### Step 2: Configure Perplexity

1. Open **Perplexity Mac App**
2. Go to **Settings → Connectors**
3. Install **PerplexityXPC helper** (if not already installed)
4. Click **"Add Connector"**
5. On the **Simple** tab, enter:

**Server Name:**
```
JYMP Codebase Tool
```

**Command:**
```
/opt/homebrew/bin/node /opt/homebrew/bin/npx -y @mahendra189/jymp-mcp-server@latest
```

⚠️ **Replace `/opt/homebrew/bin/node` with YOUR node path from Step 1!**

6. Click **Save**
7. Wait for status to show **"Running"** (green)

### Step 3: Enable and Use

1. Go to Perplexity homepage
2. Under **"Sources"** at the bottom, toggle **JYMP** ON
3. Try these prompts:

```
List all files in /Users/yourusername/my-project

Create a codebase prompt for /Users/yourusername/my-project

Combine these files: src/index.ts, src/utils.ts from /Users/yourusername/my-project
```

***

## 🖥️ Setup for Claude Desktop

### macOS Setup

1. Find your node path:
```bash
which node
```

2. Open config file:
```bash
open ~/Library/Application\ Support/Claude/claude_desktop_config.json
```

3. Add this configuration (update the node path):

```json
{
  "mcpServers": {
    "jymp": {
      "command": "/opt/homebrew/bin/node",
      "args": [
        "/opt/homebrew/bin/npx",
        "-y",
        "@mahendra189/jymp-mcp-server@latest"
      ]
    }
  }
}
```

4. **Completely quit and restart Claude Desktop**

5. Look for the **🔨 hammer icon** to verify connection

### Windows Setup

1. Find your node path:
```cmd
where node
```

Usually: `C:\Program Files\nodejs\node.exe`

2. Open config file:
```
%APPDATA%\Claude\claude_desktop_config.json
```

3. Add (use double backslashes):

```json
{
  "mcpServers": {
    "jymp": {
      "command": "C:\\Program Files\\nodejs\\node.exe",
      "args": [
        "C:\\Program Files\\nodejs\\npx.cmd",
        "-y",
        "@mahendra189/jymp-mcp-server@latest"
      ]
    }
  }
}
```

4. Restart Claude Desktop

***

## 📚 Available Tools

### 1. `get_codebase_files`
Lists all files in a directory (respects `.jympignore`)

**Example:**
```
"List all files in /Users/me/my-app"
```

### 2. `create_codebase_prompt`
Combines all files into a single LLM prompt

**Example:**
```
"Create a codebase prompt for /Users/me/my-app with basic compression"
```

**Parameters:**
- `directory`: Path to your project
- `compression`: `none` or `basic` (optional)

### 3. `create_prompt_from_files`
Combines specific files into a prompt

**Example:**
```
"Combine src/index.ts and src/utils.ts from /Users/me/my-app"
```

**Parameters:**
- `directory`: Base directory path
- `files`: Array of file paths
- `compression`: `none` or `basic` (optional)

***

## ⚙️ Configuration

### Exclude Files with .jympignore

Create a `.jympignore` file in your project root:

```
node_modules
.git
dist
build
.env
*.log
.DS_Store
coverage/
```

The server automatically respects these exclusions.

### Compression Modes

**`none`** (default): Full file contents
**`basic`**: Removes comments, blank lines, and compresses whitespace

---

## 🔧 Troubleshooting

### "Command not found: node"

**Problem:** Node.js is not in your PATH

**Solution:**
1. Install Node.js: https://nodejs.org
2. Use full path to node in your config (see setup instructions above)

***

### "Server not running" in Perplexity

**Solutions:**
1. Make sure you're using the **full path** to node (not just `node`)
2. Verify node is installed: `which node`
3. Check you have internet connection (npx downloads on first run)
4. Try removing and re-adding the connector

***

### "Could not connect" in Claude Desktop

**Solutions:**
1. Make sure you **completely quit** Claude Desktop (not just close window)
2. Verify the config file has correct node paths with proper escaping
3. Check Claude's logs in the same directory as config file
4. Try using absolute paths to both node and npx

***

### Permission Errors

**macOS:** Claude may need disk access permissions
1. Go to **System Settings → Privacy & Security → Files and Folders**
2. Grant Claude access to the directories you want to scan

***

### Testing Your Setup

Run this in Terminal to verify node and npx work:

```bash
node --version
npx --version
```

Both should print version numbers.

***

## 🆚 Alternative: Global Install (Optional)

If you prefer, install globally once:

```bash
npm install -g @mahendra189/jymp-mcp-server
```

Then configure with just the command name:

**Perplexity:**
```
Command: jymp-mcp-server
```

**Claude Desktop:**
```json
{
  "mcpServers": {
    "jymp": {
      "command": "jymp-mcp-server"
    }
  }
}
```

***

## 📖 Example Use Cases

### Code Review
```
"Create a codebase prompt for /Users/me/pull-request-branch"
```
Get all changed files in one prompt to review with AI

### Documentation
```
"List all files in /Users/me/project/docs"
```
See your documentation structure

### Debugging
```
"Combine src/bug.ts and tests/bug.test.ts from /Users/me/project"
```
Get relevant code for debugging with AI

### Onboarding
```
"Create a codebase prompt for /Users/me/new-project with basic compression"
```
Get a compressed overview of a new codebase

***

## 🐛 Report Issues

Found a bug? Have a feature request?

GitHub: https://github.com/mahendra189/jymp-mcp-server/issues

***

## 📄 License

MIT © Mahendra Kumar

***

## 🔗 Related Projects

- [JYMP CLI](https://github.com/mahendra189/jymp) - The original JYMP tool with interactive UI
- [MCP Documentation](https://modelcontextprotocol.io) - Learn more about Model Context Protocol

***

**Made with ❤️ by Mahendra Kumar**

[1](https://github.com/modelcontextprotocol/servers/issues/64)
[2](https://github.com/continuedev/continue/issues/4791)