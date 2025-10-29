#!/bin/bash

# Find node (works with NVM, Homebrew, system Node)
if command -v node &> /dev/null; then
    NODE_CMD="node"
elif [ -f "$HOME/.nvm/nvm.sh" ]; then
    export NVM_DIR="$HOME/.nvm"
    [ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"
    NODE_CMD="node"
else
    echo "Error: Node.js not found. Please install Node.js first."
    exit 1
fi

# Get the directory where this script is located
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# Run the actual MCP server
exec "$NODE_CMD" "$SCRIPT_DIR/../dist/index.js" "$@"
