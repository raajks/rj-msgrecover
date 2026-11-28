# Environment Setup & Installation Guide – RJ MsgRecover

## Prerequisites & Installation on Windows 11

### 1. Node.js & npm (Verified)
- Node.js v24.19.0 and npm 11.17.0 are installed.
- Ensure terminal runs PowerShell or CMD with administrator privileges when needed.

### 2. Java JDK 17 (Required for Android Native & React Native)
If Java is not installed, install Eclipse Temurin OpenJDK 17:
- **Download:** https://adoptium.net/temurin/releases/?version=17
- Or run in an elevated PowerShell:
  ```powershell
  winget install EclipseAdoptium.Temurin.17.JDK
  ```
- **Configure Environment Variables:**
  - `JAVA_HOME`: `C:\Program Files\Eclipse Adoptium\jdk-17.x.x-hotspot`
  - Add `%JAVA_HOME%\bin` to `PATH`.

### 3. Android Studio & Android SDK
Required to build APKs, compile Kotlin native modules, and run the Android emulator:
- **Download:** https://developer.android.com/studio
- During installation, select:
  - Android SDK
  - Android SDK Platform
  - Android Virtual Device (AVD)
- **Configure Environment Variables:**
  - `ANDROID_HOME`: `C:\Users\<username>\AppData\Local\Android\Sdk`
  - Add to `PATH`:
    - `%ANDROID_HOME%\platform-tools`
    - `%ANDROID_HOME%\emulator`
    - `%ANDROID_HOME%\cmdline-tools\latest\bin`

### 4. MongoDB Atlas (Cloud Database)
1. Create a free cluster on [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Create a database user with read/write access.
3. Whitelist your IP address (or `0.0.0.0/0` for initial dev/staging).
4. Copy the connection URI into `.env`:
   ```env
   MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/rj_msgrecover?retryWrites=true&w=majority
   ```

### 5. Cloudinary (Media Storage)
1. Register on [Cloudinary](https://cloudinary.com/).
2. Copy `Cloud Name`, `API Key`, and `API Secret` from dashboard to `.env`.
3. Set upload preset to `authenticated` or private storage mode.

---

## Verifying the Monorepo

```powershell
cd c:\xampp\htdocs\Project\rj-msgrecover

# Install all workspace packages
npm install

# Build shared types
npm run build --workspace=packages/shared-types

# Run backend tests
npm run test --workspace=apps/backend

# Start backend dev server
npm run backend:dev
```
