# AGENTS.md – Permanent Project Rules for RJ MsgRecover

## 1. Project Identity & Purpose
- **Project Name:** RJ MsgRecover
- **Application Type:** Personal Message & Media Archive / Notification Archive
- **Tagline:** Your Messages. Preserved.
- **Primary Platform:** Android-first (React Native / Expo + Kotlin Native Modules)
- **Backend Stack:** Node.js, Express, TypeScript, Mongoose (MongoDB Atlas), Cloudinary

## 2. Core Operational Constraints & Legal Boundaries
1. **Never claim full deleted-message recovery:** Never claim that the app recovers all deleted WhatsApp messages or accesses WhatsApp's/Telegram's private database.
2. **Strict Notification Scope:** Only capture information legitimately exposed through Android notifications and media files that the application is authorized and technically able to access.
3. **Never bypass security boundaries:** Do not attempt to bypass encryption, Android sandbox restrictions, or private storage of third-party apps. Do not use Accessibility Services, root access, or unofficial internal APIs.
4. **Never equate notification removal with sender deletion:** Android system dismissals, timeouts, or shade clearance must never be falsely flagged as "sender deleted message".

## 3. Engineering & Development Rules
1. **Inspect before modifying:** Always inspect existing code before creating or altering files. Never overwrite working code blindly.
2. **TypeScript Strictness:** Strict types across all modules. No `any` escapes without strong technical justification.
3. **No hardcoded secrets:** Never commit credentials, JWT secrets, MongoDB strings, or Cloudinary API secrets.
4. **No fake or dummy integrations:** Do not generate placeholder logic and label it as production-ready.
5. **Phase-by-Phase progression:** Follow the phased execution strategy. Complete and verify each phase before advancing.
6. **Privacy first:** Never log sensitive message text or authorization keys.
7. **Single Device Authorization:** Strict single-active-device policy enforced cryptographically with public keys.
8. **Automated Testing:** Maintain unit, integration, and security tests. Run linting and typechecks after every phase.
