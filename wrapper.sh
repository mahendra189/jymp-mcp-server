#!/bin/bash

# Find node (works with NVM, Homebrew, system Node)
if [ -f "$HOME/.nvm/nvm.sh" ]; then
    export NVM_DIR="$HOME/.nvm"
    [ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"
fi

# Find the global node_modules path where this package is installed
if command -v npm &> /dev/null; then
    NPM_GLOBAL_ROOT="$(npm root -g)"
    PACKAGE_DIR="$NPM_GLOBAL_ROOT/@mahendra189/jymp-mcp-server"
    
    # Run the actual MCP server
    if [ -f "$PACKAGE_DIR/dist/index.js" ]; then
        exec node "$PACKAGE_DIR/dist/index.js" "$@"
    else
        echo "Error: Cannot find jymp-mcp-server installation at $PACKAGE_DIR"
        exit 1
    fi
else
    echo "Error: npm not found. Please install Node.js and npm first."
    exit 1
fi
