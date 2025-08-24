# Development Setup Guide

## 🚀 Quick Start for New Developers

### Required Setup (Important!)

```bash
# 1. Clone the repository
git clone <repository-url>
cd calendars

# 2. Install dependencies (this automatically sets up Husky hooks)
npm install

# 3. Verify Husky is working
npm run setup
```

### Alternative Setup Methods

If you prefer other package managers or need manual setup:

```bash
# Using yarn
yarn install && npm run setup

# Using pnpm  
pnpm install && npm run setup

# Manual Husky setup (if needed)
npm run setup
```

## 🛡️ Pre-commit Quality Checks

This project uses **Husky** to automatically enforce code quality on every commit.

### What Happens When You Commit:

```bash
git add .
git commit -m "your message"

# 🤖 AUTOMATIC EXECUTION:
# ✅ Prettier formats your code
# ✅ ESLint fixes style issues  
# ✅ TypeScript compilation verified
# ✅ Commit succeeds only if all checks pass
```

### If Your Commit is Blocked:

```bash
# Your commit was blocked? Fix the issues:

# 1. Check what failed
npm run lint     # See linting errors
npm run build    # See TypeScript errors

# 2. Fix issues automatically (when possible)
npm run format   # Fix formatting
npm run lint     # See remaining issues

# 3. Fix remaining issues manually, then try again
git add .
git commit -m "your message"
```

## ⚠️ Important Notes

### ✅ DO:
- Always run `npm install` after cloning
- Commit small, focused changes
- Let the hooks fix formatting automatically
- Fix any TypeScript errors before committing

### ❌ DON'T:
- Skip `npm install` 
- Use `git commit --no-verify` (bypasses quality checks)
- Commit broken TypeScript code
- Push without running the setup

## 🔧 Available Scripts

```bash
npm run dev      # Start development server
npm run build    # Compile TypeScript
npm run start    # Start production server
npm run lint     # Check code style
npm run format   # Format code with Prettier
npm run setup    # Ensure Husky is properly installed
```

## 🆘 Troubleshooting

### "Husky hooks not running"
```bash
# Re-install Husky hooks
npm run setup
```

### "Command not found: husky"
```bash
# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install
```

### "Pre-commit hook blocked my commit"
```bash
# Check what failed
npm run lint
npm run build

# Fix issues and try again
npm run format
git add .
git commit -m "your message"
```

---
**Remember: The automated quality checks are there to help maintain consistent, high-quality code across the team!** 🚀
