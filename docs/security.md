# Security Architecture & Policies – RJ MsgRecover

## 1. Cryptographic Standards

### Password Hashing
- **Algorithm:** Argon2id
- **Parameters:** Memory 64MB, Iterations 3, Parallelism 1.
- Prevents GPU and ASIC brute-force attacks.

### Authentication & Token Rotation
- **Access Tokens:** Short-lived JWTs (15 minutes expiry) signed using high-entropy secrets.
- **Refresh Tokens:** Long-lived JWTs (7 days) stored securely in Android EncryptedSharedPreferences / Keystore.
- **Revocation:** Tokens are bound to the active authorized device record.

### Local & Cloud Payload Encryption
- **Symmetric Cipher:** AES-256-GCM (Authenticated Encryption with Associated Data).
- **Initialization Vector:** 96-bit cryptographically secure random IV generated per record/file.
- **Authentication Tag:** 128-bit verification tag.
- **Key Derivation:** Hardware-backed Android Keystore key combined with user recovery passphrase via PBKDF2/Argon2.

## 2. Device Authorization Model (Single-Active-Device)
- Each user account may only authorize one active notification capture device.
- Devices register an asymmetric public key during setup.
- Synchronization payloads are signed by the device private key and verified by the backend.
- Attempting to authorize a second device flags or revokes previous access.

## 3. Transport & Network Security
- Strict HTTPS enforcement with TLS 1.3 / 1.2.
- Helmet security headers (CSP, HSTS, X-Content-Type-Options).
- Tiered IP rate limiting preventing brute force on authentication and media endpoints.

## 4. Cloudinary Signed Assets
- Mobile client never receives Cloudinary API secrets.
- All uploads require short-lived, backend-generated cryptographic upload signatures.
- Files are saved as private/authenticated assets accessible only through short-lived backend-generated signed URLs.
