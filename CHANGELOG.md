# Changelog – RJ MsgRecover

All notable changes to the RJ MsgRecover project will be documented in this file.

## [0.1.0] - Phase 1: Foundation (2026-11-28)

### Added
- **Monorepo Architecture:**
  - Initialized modular workspace (`apps/mobile`, `apps/backend`, `packages/shared-types`, `docs/`).
  - Configured root `package.json` with npm workspaces and unified task scripts.
  - Configured root `tsconfig.base.json` with strict TypeScript compilation.
- **Shared Types (`@rj-msgrecover/shared-types`):**
  - Standardized API envelopes (`ApiSuccessResponse`, `ApiPaginatedResponse`, `ApiErrorResponse`).
  - Core domain interfaces for `User`, `Device`, `Message`, `Media`, `SyncLog`, `ConsentLog`.
  - Type-safe enums for `DeletionStatus`, `BackupStatus`, `MediaCategory`, `DeviceAuthorizationStatus`.
- **Backend Service (`@rj-msgrecover/backend`):**
  - Node.js + Express + TypeScript server with Helmet, CORS, and Express Rate Limit.
  - MongoDB Atlas configuration via Mongoose with structured connection event handling.
  - Privacy-preserving logger sanitizing passwords and message bodies.
  - Complete Mongoose schemas matching Section 10 with compound indexes.
  - Health check endpoint `/api/v1/health` and API root route `/api/v1`.
  - Automated Jest unit tests for health and 404 handling.
- **Mobile Application (`@rj-msgrecover/mobile`):**
  - React Native Expo application with Expo Router.
  - Theme system with dark (#101116) and light (#F7F8FC) design tokens.
  - Zustand authentication store and TanStack Query setup.
  - Splash screen with legitimate personal archive disclaimer.
  - Tab navigation with Dashboard, Messages, and Settings.
- **Documentation & Compliance:**
  - `AGENTS.md` establishing permanent development guidelines and legal constraints.
  - `README.md` and `.env.example` templates.
  - Comprehensive documentation: Architecture, Database Schemas, API Documentation, Installation Guide, Privacy Policy, Security Policy, Testing Guide, and Play Store Checklist.
