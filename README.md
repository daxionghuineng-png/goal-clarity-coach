# 目标梳理教练

一个可公开访问的静态网页应用，用来引导用户完成“目标梳理”流程。

## 运行方式

直接打开 `index.html`，或用任意静态服务器托管本目录。

```bash
python3 -m http.server 5173
```

## 发布方式

本应用无后端依赖、无登录依赖、无 API Token 依赖，可以部署到 GitHub Pages、Vercel、Netlify、Cloudflare Pages 等静态托管服务。

当前发布目录包含：

- `index.html`
- `styles.css`
- `app.js`

