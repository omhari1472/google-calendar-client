# Quick Setup Guide

Follow these steps to publish your package.

## 1. Update Your Information

Edit `package.json` and replace these fields:

```json
{
  "author": {
    "name": "Your Name",        // ← Your name
    "email": "your@email.com",  // ← Your email
    "url": "https://yoursite.com"  // ← Your website (optional)
  }
}
```

## 2. Create GitHub Repository

Go to: https://github.com/new

**Settings:**
- Repository name: `google-calendar-client`
- Description: `Simple, type-safe TypeScript client for Google Calendar API`
- Public repository
- Don't initialize with README (we already have one)

Click "Create repository"

## 3. Push to GitHub

```bash
cd /Users/hari/Downloads/google-calendar-client

# Initialize git
git init
git add .
git commit -m "Initial commit: Google Calendar Client v1.0.0"

# Add remote (already configured for omhari1472)
git remote add origin https://github.com/omhari1472/google-calendar-client.git

# Push to GitHub
git branch -M main
git push -u origin main
```

## 4. Build the Package

```bash
# Install dependencies
npm install

# Build TypeScript to JavaScript
npm run build
```

This creates the `dist/` folder with compiled code.

## 5. Test Locally (Optional)

```bash
# Test in this folder
npm link

# In another project folder
cd /path/to/test-project
npm link google-calendar-client

# Try importing
node
> const { GoogleCalendarAPI } = require('google-calendar-client');
> console.log(GoogleCalendarAPI);
```

## 6. Publish to NPM

```bash
# Login to NPM (create account at npmjs.com first)
npm login

# Dry run (check what will be published)
npm publish --dry-run

# Publish for real
npm publish
```

**Success!** 🎉

Your package is now at: https://www.npmjs.com/package/google-calendar-client

## 7. Verify

```bash
# Check package info
npm view google-calendar-client

# Test installation
mkdir test-install
cd test-install
npm install google-calendar-client
```

## Quick Commands

```bash
# Build
npm run build

# Publish update (after changes)
npm version patch  # 1.0.0 → 1.0.1
npm publish

# Check stats
npm view google-calendar-client
```

## Troubleshooting

**Package name taken?**
```bash
# Try scoped package
# In package.json: "name": "@omhari1472/google-calendar-client"
npm publish --access public
```

**Authentication failed?**
```bash
npm logout
npm login
```

**Need help?**
- Check PUBLISHING_GUIDE.md for detailed instructions
- Visit: https://docs.npmjs.com/

---

## Your URLs (After Publishing)

- **NPM:** https://www.npmjs.com/package/google-calendar-client
- **GitHub:** https://github.com/omhari1472/google-calendar-client
- **Install:** `npm install google-calendar-client`

Good luck! 🚀

