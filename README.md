# WMS Pro（倉儲管理系統）

## 本機開發

```bash
npm install
npm run dev:all
```

- 前端：Vite（本機網址依 console 顯示）
- 後端：`http://localhost:5175`
- 前端預設用 `.env` 的 `VITE_API_BASE_URL=/api` 走 Vite proxy（見 `vite.config.js`）

## 部署（方案 A：Vercel + Render）

### 後端（Render）

1. 到 Render 建立 **Web Service**
2. 連到你的 Git Repo（此專案）
3. 設定：
   - **Build Command**：`npm install`
   - **Start Command**：`npm run start:api`
4. 環境變數（Environment Variables）：
   - **JWT_SECRET**：自行設定一個長字串
   - **FRONTEND_ORIGIN**：你的 Vercel 網址（例如 `https://xxx.vercel.app`）
   - **DATA_PATH**：建議用 Render 的 Persistent Disk 路徑（例如 `/var/data/rbac-data.json`）
5.（建議）在 Render 加一個 **Persistent Disk**，並掛載到 `/var/data`

完成後你會拿到一個後端網址（例如 `https://your-api.onrender.com`）。

### 前端（Vercel）

1. 到 Vercel 建立新專案並連到同一個 Git Repo
2. 設定：
   - **Framework**：Vite
   - **Build Command**：`npm run build`
   - **Output Directory**：`dist`
3. 環境變數：
   - **VITE_API_BASE_URL**：填 Render 後端網址，例如 `https://your-api.onrender.com`

部署後，打開 Vercel 網址即可在任何電腦使用。

## 帳號

- 管理員：`admin / admin1234`
- 倉管：`staff / staff1234`

> 你可以在「權限管理」新增帳號或重設密碼；改完權限需要重新登入才會生效（JWT 會更新權限）。

# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
