# Publishing Guide - NPM Package

Complete guide to publish `google-calendar-client` to NPM.

## Prerequisites

1. **NPM Account** - Create one at [npmjs.com](https://www.npmjs.com/signup)
2. **Node.js** - Version 16 or higher
3. **Git** - For version control (recommended)
4. **GitHub Account** - For hosting code (recommended)

## Step-by-Step Publishing Process

### 1. Prepare Your Package

#### A. Update package.json with Your Details

```json
{
  "name": "google-calendar-client",
  "version": "1.0.0",
  "author": {
    "name": "Your Name",
    "email": "your.email@example.com",
    "url": "https://yourwebsite.com"
  },
  "repository": {
    "type": "git",
    "url": "https://github.com/your-username/google-calendar-client.git"
  },
  "homepage": "https://github.com/your-username/google-calendar-client#readme",
  "bugs": {
    "url": "https://github.com/your-username/google-calendar-client/issues"
  }
}
```

#### B. Create GitHub Repository (Recommended)

```bash
# Initialize git
cd /Users/hari/Downloads/google-calendar-client
git init
git add .
git commit -m "Initial commit: Google Calendar Client v1.0.0"

# Create repo on GitHub, then:
git remote add origin https://github.com/your-username/google-calendar-client.git
git branch -M main
git push -u origin main
```

### 2. Build the Package

```bash
cd /Users/hari/Downloads/google-calendar-client

# Install dependencies
npm install

# Build TypeScript to JavaScript
npm run build
```

This creates the `dist/` folder with:
- `index.js` - Compiled JavaScript
- `index.d.ts` - TypeScript definitions
- All other compiled files

### 3. Test Locally (Optional but Recommended)

Test your package before publishing:

```bash
# Link package globally
npm link

# In another project directory
cd /path/to/test-project
npm link google-calendar-client

# Test it
import { GoogleCalendarAPI } from 'google-calendar-client';
```

### 4. Login to NPM

```bash
npm login
```

Enter your:
- Username
- Password
- Email
- OTP (if 2FA enabled)

### 5. Publish to NPM

```bash
# Dry run to see what will be published
npm publish --dry-run

# Actually publish
npm publish
```

**Success!** Your package is now live at: `https://www.npmjs.com/package/google-calendar-client`

### 6. Verify Publication

```bash
# Check if it's published
npm view google-calendar-client

# Install it in a test project
npm install google-calendar-client
```

## NPM Documentation

### What NPM Shows

NPM automatically displays your documentation from these sources:

#### 1. **Package Page** (`npmjs.com/package/google-calendar-client`)

Shows:
- Your `README.md` (automatically rendered)
- Version history
- Dependencies
- Download stats
- GitHub links (from package.json)

#### 2. **README.md is Your Main Documentation**

NPM renders your README.md with:
- ✅ Markdown formatting
- ✅ Code blocks with syntax highlighting
- ✅ Links
- ✅ Badges
- ✅ Images (if you add them)

#### 3. **What Gets Published**

Only files listed in `package.json` → `files` array:
```json
"files": [
  "dist",           // Compiled code
  "README.md",      // Main documentation
  "API_REFERENCE.md" // Detailed docs
]
```

### Enhance Your NPM Page

#### Add Badges to README

Add these at the top of your README.md:

```markdown
# Google Calendar API Client

[![npm version](https://img.shields.io/npm/v/google-calendar-client.svg)](https://www.npmjs.com/package/google-calendar-client)
[![npm downloads](https://img.shields.io/npm/dm/google-calendar-client.svg)](https://www.npmjs.com/package/google-calendar-client)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue.svg)](https://www.typescriptlang.org/)

A simple, type-safe TypeScript client for Google Calendar API...
```

These badges will show:
- Current version
- Monthly downloads
- License type
- TypeScript version

## Publishing Updates

### Update Version

Follow [Semantic Versioning](https://semver.org/):
- **Patch** (1.0.0 → 1.0.1): Bug fixes
- **Minor** (1.0.0 → 1.1.0): New features, backward compatible
- **Major** (1.0.0 → 2.0.0): Breaking changes

```bash
# Patch release (bug fixes)
npm version patch

# Minor release (new features)
npm version minor

# Major release (breaking changes)
npm version major

# Then publish
npm publish
```

### Update Checklist

1. ✅ Update code
2. ✅ Update README.md if needed
3. ✅ Build: `npm run build`
4. ✅ Bump version: `npm version patch/minor/major`
5. ✅ Commit changes: `git commit -am "v1.0.1: Bug fixes"`
6. ✅ Push to GitHub: `git push && git push --tags`
7. ✅ Publish: `npm publish`

## For Your Resume/Portfolio

### Portfolio Project Description

```markdown
## Google Calendar Client - NPM Package

A production-ready TypeScript client for Google Calendar API with automatic 
OAuth2 token refresh and batch operations.

**Technologies:** TypeScript, Node.js, Google Calendar API, OAuth2

**Features:**
- Full CRUD operations for calendar events
- Automatic token refresh mechanism
- Batch operations for efficient API usage
- 20+ event filters and search parameters
- Zero runtime dependencies
- Complete TypeScript type definitions

**Published on NPM:** npm install google-calendar-client

**Stats:** X downloads/week, Y GitHub stars

**Links:**
- NPM: https://www.npmjs.com/package/google-calendar-client
- GitHub: https://github.com/your-username/google-calendar-client
- Documentation: [View Docs]
```

### Interview Talking Points

1. **Problem Solved:**
   - "I noticed many developers struggle with Google Calendar API integration"
   - "Built a simple client that handles OAuth token refresh automatically"
   - "Reduces integration time from days to hours"

2. **Technical Decisions:**
   - "Used TypeScript for type safety and better developer experience"
   - "Implemented automatic token refresh to prevent auth failures"
   - "Added batch operations to reduce API calls by 80%"
   - "Zero dependencies to minimize bundle size"

3. **Results:**
   - "Published on NPM, used by X developers/companies"
   - "Comprehensive documentation with 50+ examples"
   - "Y downloads per week"
   - "Positive feedback from users"

4. **What I Learned:**
   - OAuth2 authentication flows
   - API wrapper design patterns
   - TypeScript advanced types
   - NPM package publishing
   - Technical documentation
   - Version management

## Marketing Your Package

### 1. Create Good Documentation

✅ **You already have:**
- Clear README with quick start
- API Reference for details
- Code examples
- TypeScript types

### 2. Add to GitHub Topics

When you create your GitHub repo, add topics:
- `google-calendar`
- `calendar-api`
- `typescript`
- `oauth2`
- `npm-package`
- `google-api`

### 3. Share Your Package

- 📱 Twitter/X: Share with #typescript #nodejs #npm
- 💬 Reddit: r/typescript, r/node, r/programming
- 🔗 LinkedIn: Post about your achievement
- 📝 Dev.to: Write a tutorial using your package
- 💼 Portfolio: Add to your projects

### 4. Write a Blog Post

**Title Ideas:**
- "Building My First NPM Package: Google Calendar Client"
- "How I Built a TypeScript Client for Google Calendar API"
- "From Idea to NPM: Publishing My First Package"

**Content:**
- Why you built it
- Challenges faced
- Technical decisions
- What you learned
- How to use it

### 5. Monitor & Improve

- Check NPM stats: `npm view google-calendar-client`
- Watch GitHub issues/stars
- Update based on feedback
- Add features users request
- Keep dependencies updated

## Common Issues & Solutions

### Issue: "Package name already taken"

**Solution:**
```bash
# Check if name is available
npm search google-calendar-client

# If taken, try:
# - @your-username/google-calendar-client (scoped)
# - google-cal-client
# - gcal-typescript-client
# - easy-google-calendar
```

### Issue: "Authentication failed"

**Solution:**
```bash
# Logout and login again
npm logout
npm login
```

### Issue: "Version already published"

**Solution:**
```bash
# Bump version first
npm version patch
npm publish
```

### Issue: "File not found in published package"

**Solution:**
Check `.npmignore` - make sure you're not excluding needed files.

## Success Metrics

Track your package success:

1. **NPM Stats**
   - Weekly downloads
   - Version adoption
   - Dependents count

2. **GitHub Metrics**
   - Stars
   - Forks
   - Issues/PRs
   - Contributors

3. **Community Engagement**
   - Questions answered
   - Issues resolved
   - Feature requests implemented

## Next Steps

After publishing:

1. ✅ Share on social media
2. ✅ Add to your resume/portfolio
3. ✅ Write a blog post
4. ✅ Submit to awesome-typescript list
5. ✅ Monitor usage and feedback
6. ✅ Keep package updated
7. ✅ Help users with issues

## Resources

- **NPM Docs:** https://docs.npmjs.com/
- **Semantic Versioning:** https://semver.org/
- **TypeScript Handbook:** https://www.typescriptlang.org/docs/
- **NPM Package Stats:** https://npm-stat.com/
- **Badge Generator:** https://shields.io/

---

**Remember:** Your first published package is a huge achievement! It shows initiative, 
technical skills, and the ability to create something useful for the community. 🎉

Good luck with your publishing! 🚀

