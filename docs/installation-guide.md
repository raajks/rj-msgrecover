# Environment Setup & Installation Guide – RJ MsgRecover

---

## 1. Prerequisites on Windows 11

### A. Node.js & npm (Verified)
- Node.js v24.19.0+ and npm 11.17.0+ installed.

### B. Java JDK 17 (Required for Android & Kotlin builds)
- Install Eclipse Temurin OpenJDK 17:
  ```powershell
  winget install EclipseAdoptium.Temurin.17.JDK
  ```
- Set `JAVA_HOME`: `C:\Program Files\Eclipse Adoptium\jdk-17.x.x-hotspot`
- Add `%JAVA_HOME%\bin` to system `PATH`.

### C. Android Studio & Android SDK
- Download Android Studio from [developer.android.com/studio](https://developer.android.com/studio).
- Set `ANDROID_HOME`: `C:\Users\<username>\AppData\Local\Android\Sdk`
- Add to `PATH`:
  - `%ANDROID_HOME%\platform-tools`
  - `%ANDROID_HOME%\emulator`
  - `%ANDROID_HOME%\cmdline-tools\latest\bin`

### D. MongoDB Atlas (Cloud Database)
- Connection URI: `mongodb+srv://<user>:<password>@cluster0.xxxxx.mongodb.net/rj_msgrecover?retryWrites=true&w=majority`
- For local dev: `mongodb://127.0.0.1:27017/rj_msgrecover`

### E. Cloudinary (Private Media Storage)
- Copy credentials to `apps/backend/.env`:
  ```env
  CLOUDINARY_CLOUD_NAME=your_cloud_name
  CLOUDINARY_API_KEY=your_api_key
  CLOUDINARY_API_SECRET=your_api_secret
  ```

---

## 2. Monorepo Setup & Workspace Build

```powershell
# 1. Clone repository
cd c:\xampp\htdocs\Project\rj-msgrecover

# 2. Install monorepo dependencies
npm install

# 3. Build shared types
npm run build --workspace=packages/shared-types

# 4. Run test suites across the monorepo
cd apps/backend; npm test
cd ../mobile; npm test
```

---

## 3. Running Backend Locally

```powershell
cd apps/backend
npm run dev
# Server boots on http://localhost:5000 (Health check: http://localhost:5000/api/v1/health)
```

---

## 4. Running Mobile App Locally

```powershell
cd apps/mobile

# Start Metro Bundler
npm start

# Run on connected Android device or Emulator
npm run android
```

---

## 5. Building Production Android App Bundle (.aab)

### Option A: Using EAS Build (Cloud)
```powershell
cd apps/mobile
npx eas-cli build --platform android --profile production
```

### Option B: Local Gradle Build
```powershell
cd apps/mobile
npx expo prebuild --platform android
cd android
./gradlew bundleRelease
# Output bundle: apps/mobile/android/app/build/outputs/bundle/release/app-release.aab
```

---

## 6. Deploying Backend to Render

1. Connect the GitHub repository to [Render](https://render.com).
2. Create a new **Blueprint** using `render.yaml`.
3. Provide environment variables: `MONGO_URI`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`.
4. Deploy will automatically build and expose the API over TLS 1.3 at `https://<service-name>.onrender.com`.
